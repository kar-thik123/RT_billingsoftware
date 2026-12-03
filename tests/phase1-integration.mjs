import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const projectRoot = process.cwd();
require(path.join(projectRoot, "node_modules", "dotenv")).config({ path: path.join(projectRoot, ".env") });
const { Pool } = require(path.join(projectRoot, "node_modules", "pg"));

const baseDbUrl = process.env.DATABASE_URL;
if (!baseDbUrl) {
  throw new Error("DATABASE_URL is required to run integration tests");
}

// Route all test DB connections to the isolated `test_phase1` schema so `public` is never touched.
const sep = baseDbUrl.includes("?") ? "&" : "?";
const testDbUrl = `${baseDbUrl}${sep}options=-csearch_path%3Dtest_phase1,public`;

const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function hashToken(raw) {
  return createHash("sha256").update(raw).digest("hex");
}

async function waitForServer(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.status < 500) return;
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

let pool;
let serverProc;
let sessionCookie;
let testCustomerId;
let testProductId;

test.before(async () => {
  pool = new Pool({ connectionString: testDbUrl });
  const schemaCheck = await pool.query("SELECT current_schema() AS s");
  assert.equal(schemaCheck.rows[0].s, "test_phase1", "Must run against isolated test_phase1 schema");

  // Clean any leftover test rows in test_phase1
  await pool.query(`
    TRUNCATE TABLE
      public_access_logs, activity_logs, payment_receipts, payments,
      invoice_items, invoices, quotation_revisions, quotation_item_customizations,
      quotation_items, quotations, document_counters,
      product_pricing_rules, product_ingredients, product_flavours, product_brands,
      product_variants, products, counter_categories, customers,
      user_sessions, users, role_permissions, permissions, roles, business_settings
    CASCADE
  `);

  // Seed minimal fixtures in test_phase1
  const roleRes = await pool.query(
    `INSERT INTO roles (key, name) VALUES ('administrator', 'Administrator') RETURNING id`
  );
  const roleId = roleRes.rows[0].id;

  const userRes = await pool.query(
    `INSERT INTO users (role_id, name, email, password_hash) VALUES ($1, 'Test Admin', 'test@royaltreats.local', 'hash') RETURNING id`,
    [roleId]
  );
  const userId = userRes.rows[0].id;

  const rawSession = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 day')`,
    [userId, hashToken(rawSession)]
  );
  sessionCookie = `royal_treats_session=${rawSession}`;

  const custRes = await pool.query(
    `INSERT INTO customers (name, mobile, email) VALUES ('Integration Customer', '9999999999', 'cust@example.com') RETURNING id`
  );
  testCustomerId = custRes.rows[0].id;

  const catRes = await pool.query(
    `INSERT INTO counter_categories (name, is_active) VALUES ('Desserts', true) RETURNING id`
  );
  const catId = catRes.rows[0].id;

  const prodRes = await pool.query(
    `INSERT INTO products (category_id, name, pricing_mode, base_price, min_quantity, max_quantity, allow_customer_customize, is_available)
     VALUES ($1, 'Royal Kulfi', 'fixed', '500.00', '1.00', '100.00', true, true) RETURNING id`,
    [catId]
  );
  testProductId = prodRes.rows[0].id;

  // Start Next.js production server against test_phase1
  let serverLogs = "";
  serverProc = spawn(
    process.execPath,
    [path.join(projectRoot, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT), "-H", "127.0.0.1"],
    {
      cwd: projectRoot,
      env: { ...process.env, DATABASE_URL: testDbUrl, PORT: String(PORT) },
      stdio: "pipe",
    }
  );
  serverProc.stdout?.on("data", (d) => { serverLogs += d.toString(); });
  serverProc.stderr?.on("data", (d) => { serverLogs += d.toString(); });

  try {
    await waitForServer(BASE_URL);
  } catch (err) {
    throw new Error(`${err instanceof Error ? err.message : String(err)}\nServer logs:\n${serverLogs}`);
  }
});

test.after(async () => {
  if (serverProc && !serverProc.killed) {
    serverProc.kill("SIGTERM");
  }
  if (pool) {
    await pool.end();
  }
});

async function api(pathUrl, options = {}) {
  const res = await fetch(`${BASE_URL}${pathUrl}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
      ...(options.headers || {}),
    },
  });
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return { status: res.status, headers: res.headers, body: await res.json() };
  }
  return { status: res.status, headers: res.headers, buffer: Buffer.from(await res.arrayBuffer()) };
}

function extractToken(publicUrl) {
  return publicUrl.split("/").pop();
}

test("Quotation creation preserves 3-decimal tax rate (12.345%) and PDF route works", async () => {
  const res = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId: testCustomerId,
      taxRate: "12.345",
      additionalCharges: "0",
      discount: "0",
      allowCustomerEdits: true,
      items: [{ productId: testProductId, quantity: "2" }],
    }),
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.quotation.taxRate, "12.345");
  // 2 * 500.00 = 1000.00; 12.345% of 1000.00 = 123.45; total = 1123.45
  assert.equal(res.body.quotation.taxAmount, "123.45");
  assert.equal(res.body.quotation.totalAmount, "1123.45");

  const token = extractToken(res.body.publicUrl);
  const pdf = await api(`/api/quotations/${token}/pdf`);
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get("content-type") || "", /application\/pdf/);
  assert.equal(pdf.buffer.subarray(0, 5).toString("utf8"), "%PDF-");
});

test("Quotation decisions: approve succeeds without duplicate revision, reject succeeds, customize increments revision, stale approve returns 409", async () => {
  // 1. Create quote A for approve
  const qA = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId: testCustomerId,
      taxRate: "0",
      allowCustomerEdits: true,
      items: [{ productId: testProductId, quantity: "2" }],
    }),
  });
  assert.equal(qA.status, 201);
  const tokenA = extractToken(qA.body.publicUrl);

  const approveA = await api(`/api/quotations/${tokenA}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 1 }),
  });
  assert.equal(approveA.status, 200);
  assert.equal(approveA.body.status, "approved");
  assert.equal(approveA.body.revisionNumber, 1);

  const revsA = await pool.query(`SELECT revision_number FROM quotation_revisions WHERE quotation_id = $1`, [qA.body.quotation.id]);
  assert.equal(revsA.rows.length, 1);

  // 2. Create quote B for reject
  const qB = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId: testCustomerId,
      taxRate: "0",
      items: [{ productId: testProductId, quantity: "1" }],
    }),
  });
  const tokenB = extractToken(qB.body.publicUrl);
  const rejectB = await api(`/api/quotations/${tokenB}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "reject", requirements: "Too expensive" }),
  });
  assert.equal(rejectB.status, 200);
  assert.equal(rejectB.body.status, "rejected");

  // 3. Create quote C for customize -> stale approve -> fresh approve -> concurrent approve
  const qC = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId: testCustomerId,
      taxRate: "0",
      allowCustomerEdits: true,
      items: [{ productId: testProductId, quantity: "2" }],
    }),
  });
  const tokenC = extractToken(qC.body.publicUrl);
  const getC = await api(`/api/quotations/${tokenC}`);
  assert.equal(getC.status, 200);
  const itemId = getC.body.items[0].id;

  const custC = await api(`/api/quotations/${tokenC}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "customize", items: [{ id: itemId, quantity: "3" }] }),
  });
  assert.equal(custC.status, 200);
  assert.equal(custC.body.revisionNumber, 2);
  assert.equal(custC.body.totalAmount, "1500.00");

  // Stale approval with expectedRevisionNumber=1 -> 409
  const staleC = await api(`/api/quotations/${tokenC}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 1 }),
  });
  assert.equal(staleC.status, 409);
  assert.equal(staleC.body.code, "STALE_REVISION");

  // Two concurrent approvals on quote C with expectedRevisionNumber=2 -> only 1 succeeds
  const [c1, c2] = await Promise.all([
    api(`/api/quotations/${tokenC}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 2 }) }),
    api(`/api/quotations/${tokenC}/decision`, { method: "POST", body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 2 }) }),
  ]);
  const statuses = [c1.status, c2.status].sort();
  assert.deepEqual(statuses, [200, 400]);

  const revsC = await pool.query(`SELECT revision_number FROM quotation_revisions WHERE quotation_id = $1 ORDER BY revision_number`, [qC.body.quotation.id]);
  assert.deepEqual(revsC.rows.map((r) => r.revision_number), [1, 2]);
});

test("Payment idempotency, header precedence, conflict 409, concurrency, refunds, and PDF routes", async () => {
  // Create & approve 2 quotations -> convert to 2 invoices
  async function createApprovedInvoice(qty) {
    const q = await api("/api/quotations", {
      method: "POST",
      body: JSON.stringify({ customerId: testCustomerId, taxRate: "0", items: [{ productId: testProductId, quantity: String(qty) }] }),
    });
    const qToken = extractToken(q.body.publicUrl);
    const app = await api(`/api/quotations/${qToken}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 1 }),
    });
    assert.equal(app.status, 200);
    const inv = await api("/api/invoices", {
      method: "POST",
      body: JSON.stringify({ quotationId: q.body.quotation.id }),
    });
    assert.equal(inv.status, 201);
    return { invoice: inv.body.invoice, invoiceToken: extractToken(inv.body.publicUrl) };
  }

  const { invoice: inv1, invoiceToken: inv1Token } = await createApprovedInvoice(2); // 1000.00
  const { invoice: inv2 } = await createApprovedInvoice(2); // 1000.00

  // Verify invoice PDF route
  const invPdf = await api(`/api/invoices/${inv1Token}/pdf`);
  assert.equal(invPdf.status, 200);
  assert.match(invPdf.headers.get("content-type") || "", /application\/pdf/);
  assert.equal(invPdf.buffer.subarray(0, 5).toString("utf8"), "%PDF-");

  // 1. Invalid UUID v4 rejected
  const badKey1 = await api("/api/payments", {
    method: "POST",
    body: JSON.stringify({ invoiceId: inv1.id, amount: "100.00", idempotencyKey: "not-a-uuid" }),
  });
  assert.equal(badKey1.status, 400);

  const badKey2 = await api("/api/payments", {
    method: "POST",
    body: JSON.stringify({ invoiceId: inv1.id, amount: "100.00", idempotencyKey: `${randomUUID()}-extra` }),
  });
  assert.equal(badKey2.status, 400);

  // 2. Header Idempotency-Key takes precedence over body idempotencyKey
  const headerUuid = randomUUID();
  const bodyUuid = randomUUID();
  const pay1 = await api("/api/payments", {
    method: "POST",
    headers: { "Idempotency-Key": headerUuid },
    body: JSON.stringify({
      invoiceId: inv1.id,
      amount: "500.00",
      method: "cash",
      paymentDate: "2026-11-27",
      notes: "Advance",
      idempotencyKey: bodyUuid,
    }),
  });
  assert.equal(pay1.status, 201);
  const receiptToken1 = extractToken(pay1.body.receiptUrl);

  // Verify receipt PDF route
  const recPdf = await api(`/api/receipts/${receiptToken1}/pdf`);
  assert.equal(recPdf.status, 200);
  assert.match(recPdf.headers.get("content-type") || "", /application\/pdf/);
  assert.equal(recPdf.buffer.subarray(0, 5).toString("utf8"), "%PDF-");

  // Replay using header key -> 200 deduplicated
  const replay1 = await api("/api/payments", {
    method: "POST",
    headers: { "Idempotency-Key": headerUuid },
    body: JSON.stringify({
      invoiceId: inv1.id,
      amount: "500",
      method: "cash",
      paymentDate: "2026-11-27",
      notes: "Advance",
    }),
  });
  assert.equal(replay1.status, 200);
  assert.equal(replay1.body.deduplicated, true);
  assert.equal(replay1.body.payment.id, pay1.body.payment.id);
  assert.equal(replay1.body.receiptNumber, pay1.body.receiptNumber);

  // Same key + different amount -> 409
  const diffAmt = await api("/api/payments", {
    method: "POST",
    headers: { "Idempotency-Key": headerUuid },
    body: JSON.stringify({ invoiceId: inv1.id, amount: "400.00", method: "cash", paymentDate: "2026-11-27", notes: "Advance" }),
  });
  assert.equal(diffAmt.status, 409);

  // Same key + different notes -> 409
  const diffNotes = await api("/api/payments", {
    method: "POST",
    headers: { "Idempotency-Key": headerUuid },
    body: JSON.stringify({ invoiceId: inv1.id, amount: "500.00", method: "cash", paymentDate: "2026-11-27", notes: "Changed notes" }),
  });
  assert.equal(diffNotes.status, 409);

  // Same key + different invoice -> 409
  const diffInv = await api("/api/payments", {
    method: "POST",
    headers: { "Idempotency-Key": headerUuid },
    body: JSON.stringify({ invoiceId: inv2.id, amount: "500.00", method: "cash", paymentDate: "2026-11-27", notes: "Advance" }),
  });
  assert.equal(diffInv.status, 409);

  // 3. Concurrent identical requests -> exactly 1 payment created (201 + 200 deduplicated)
  const concSameKey = randomUUID();
  const [ci1, ci2] = await Promise.all([
    api("/api/payments", { method: "POST", body: JSON.stringify({ invoiceId: inv1.id, amount: "200.00", method: "upi" === "upi" ? "online" : "cash", paymentDate: "2026-11-27", idempotencyKey: concSameKey }) }),
    api("/api/payments", { method: "POST", body: JSON.stringify({ invoiceId: inv1.id, amount: "200.00", method: "online", paymentDate: "2026-11-27", idempotencyKey: concSameKey }) }),
  ]);
  assert.deepEqual([ci1.status, ci2.status].sort(), [200, 201]);
  const concRows = await pool.query(`SELECT id FROM payments WHERE idempotency_key = $1`, [concSameKey]);
  assert.equal(concRows.rows.length, 1);

  // 4. Concurrent conflicting requests -> 1 succeeds (201), 1 gets 409
  const concDiffKey = randomUUID();
  const [cd1, cd2] = await Promise.all([
    api("/api/payments", { method: "POST", body: JSON.stringify({ invoiceId: inv2.id, amount: "300.00", method: "cash", paymentDate: "2026-11-27", idempotencyKey: concDiffKey }) }),
    api("/api/payments", { method: "POST", body: JSON.stringify({ invoiceId: inv2.id, amount: "400.00", method: "cash", paymentDate: "2026-11-27", idempotencyKey: concDiffKey }) }),
  ]);
  assert.deepEqual([cd1.status, cd2.status].sort(), [201, 409]);

  // 5. Refunds: cross-invoice parent rejected, over-refund rejected, concurrent refunds serialized
  const crossRef = await api("/api/payments", {
    method: "POST",
    body: JSON.stringify({
      invoiceId: inv2.id,
      type: "refund",
      parentPaymentId: pay1.body.payment.id, // belongs to inv1!
      amount: "100.00",
      paymentDate: "2026-11-27",
      idempotencyKey: randomUUID(),
    }),
  });
  assert.equal(crossRef.status, 400);

  // Concurrent refunds against pay1 (500.00): two 300.00 refunds -> only 1 succeeds!
  const [rf1, rf2] = await Promise.all([
    api("/api/payments", {
      method: "POST",
      body: JSON.stringify({ invoiceId: inv1.id, type: "refund", parentPaymentId: pay1.body.payment.id, amount: "300.00", paymentDate: "2026-11-27", idempotencyKey: randomUUID() }),
    }),
    api("/api/payments", {
      method: "POST",
      body: JSON.stringify({ invoiceId: inv1.id, type: "refund", parentPaymentId: pay1.body.payment.id, amount: "300.00", paymentDate: "2026-11-27", idempotencyKey: randomUUID() }),
    }),
  ]);
  assert.deepEqual([rf1.status, rf2.status].sort(), [201, 400]);

  const refSum = await pool.query(`SELECT coalesce(sum(amount), 0) AS total FROM payments WHERE parent_payment_id = $1 AND type = 'refund'`, [pay1.body.payment.id]);
  assert.equal(refSum.rows[0].total, "300.00");
});

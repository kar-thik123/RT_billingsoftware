import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const projectRoot = process.cwd();
require(path.join(projectRoot, "node_modules", "dotenv")).config({ path: path.join(projectRoot, ".env") });
const { Pool } = require(path.join(projectRoot, "node_modules", "pg"));

const baseDbUrl = process.env.DATABASE_URL;
const sep = baseDbUrl.includes("?") ? "&" : "?";
const testDbUrl = `${baseDbUrl}${sep}options=-csearch_path%3Dtest_phase2c,public`;

const PORT = 3095;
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
let customerId;
let eventId;
let counterAId;
let counterBId;
let counterCId;

test.before(async () => {
  pool = new Pool({ connectionString: testDbUrl });
  const schemaCheck = await pool.query("SELECT current_schema() AS s");
  assert.equal(schemaCheck.rows[0].s, "test_phase2c");

  const roleRes = await pool.query(`INSERT INTO roles (key, name) VALUES ('administrator', 'Administrator') RETURNING id`);
  const userRes = await pool.query(
    `INSERT INTO users (role_id, name, email, password_hash) VALUES ($1, 'Test Admin', 'phase2c@royaltreats.local', 'hash') RETURNING id`,
    [roleRes.rows[0].id]
  );
  const rawSession = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 day')`,
    [userRes.rows[0].id, hashToken(rawSession)]
  );
  sessionCookie = `royal_treats_session=${rawSession}`;

  const custRes = await pool.query(`INSERT INTO customers (name, mobile, city) VALUES ('Priya', '9876543210', 'Coimbatore') RETURNING id`);
  customerId = custRes.rows[0].id;

  const evRes = await pool.query(
    `INSERT INTO events (customer_id, title, event_type, event_date, venue_name, city) VALUES ($1, 'Wedding Reception', 'Wedding', '2026-12-20', 'Le Meridien', 'Coimbatore') RETURNING id`,
    [customerId]
  );
  eventId = evRes.rows[0].id;

  const catRes = await pool.query(`INSERT INTO counter_categories (name, is_active) VALUES ('Counters', true) RETURNING id`);
  const catId = catRes.rows[0].id;

  const pA = await pool.query(`INSERT INTO products (category_id, name, pricing_mode, base_price, allow_complimentary, is_available) VALUES ($1, 'Ice Cream Counter', 'fixed_counter', '30000.00', true, true) RETURNING id`, [catId]);
  const pB = await pool.query(`INSERT INTO products (category_id, name, pricing_mode, base_price, allow_complimentary, is_available) VALUES ($1, 'Mocktail Bar', 'fixed_counter', '20000.00', true, true) RETURNING id`, [catId]);
  const pC = await pool.query(`INSERT INTO products (category_id, name, pricing_mode, base_price, allow_complimentary, is_available) VALUES ($1, 'Popcorn Counter', 'fixed_counter', '5000.00', true, true) RETURNING id`, [catId]);
  counterAId = pA.rows[0].id;
  counterBId = pB.rows[0].id;
  counterCId = pC.rows[0].id;

  serverProc = spawn(
    process.execPath,
    [path.join(projectRoot, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT), "-H", "127.0.0.1"],
    { cwd: projectRoot, env: { ...process.env, DATABASE_URL: testDbUrl, PORT: String(PORT) }, stdio: "pipe" }
  );
  await waitForServer(BASE_URL);
});

test.after(async () => {
  if (serverProc && !serverProc.killed) serverProc.kill("SIGTERM");
  if (pool) await pool.end();
});

async function api(pathUrl, options = {}) {
  const res = await fetch(`${BASE_URL}${pathUrl}`, {
    ...options,
    headers: { "Content-Type": "application/json", Cookie: sessionCookie, ...(options.headers || {}) },
  });
  return { status: res.status, body: await res.json() };
}

test("Admin quotation revision (50k -> 40k + complimentary), diff comparison, stale approval guard, reopen, and post-acceptance addendum", async () => {
  // 1. Create ₹50,000 quotation (Rev 1)
  const q1 = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      eventId,
      taxRate: "0",
      items: [
        { productId: counterAId, quantity: "1" }, // 30,000
        { productId: counterBId, quantity: "1" }, // 20,000
      ],
    }),
  });
  assert.equal(q1.status, 201);
  assert.equal(q1.body.quotation.totalAmount, "50000.00");
  const qId = q1.body.quotation.id;
  const qToken = q1.body.publicUrl.split("/").pop();

  // 2. Revise to ₹40,000 (override Counter B to 10,000 + add Counter C as complimentary ₹0)
  const rev2 = await api(`/api/quotations/${qId}/revise`, {
    method: "POST",
    body: JSON.stringify({
      expectedRevisionNumber: 1,
      revisionReason: "Negotiated ₹50,000 down to ₹40,000 with complimentary popcorn",
      items: [
        { productId: counterAId, quantity: "1" }, // 30,000
        { productId: counterBId, quantity: "1", overrideUnitPrice: "10000.00", priceOverrideReason: "Package discount" }, // 10,000
        { productId: counterCId, quantity: "1", isComplimentary: true, complimentaryReason: "Wedding goodwill" }, // 0
      ],
    }),
  });
  assert.equal(rev2.status, 200);
  assert.equal(rev2.body.quotation.revisionNumber, 2);
  assert.equal(rev2.body.quotation.totalAmount, "40000.00");

  // 3. Check revision history & diff
  const revs = await api(`/api/quotations/${qId}/revisions`);
  assert.equal(revs.status, 200);
  assert.equal(revs.body.revisions.length, 2);
  const latestRev = revs.body.revisions[0];
  assert.equal(latestRev.revisionNumber, 2);
  assert.equal(latestRev.diff.totalBefore, "50000.00");
  assert.equal(latestRev.diff.totalAfter, "40000.00");
  assert.equal(latestRev.diff.added.length, 1);
  assert.equal(latestRev.diff.added[0].isComplimentary, true);

  // 4. Stale approval (Rev 1) must fail with 409
  const staleApprove = await api(`/api/quotations/${qToken}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 1 }),
  });
  assert.equal(staleApprove.status, 409);

  // Fresh approval (Rev 2) succeeds
  const approve2 = await api(`/api/quotations/${qToken}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 2 }),
  });
  assert.equal(approve2.status, 200);

  // 5. Direct revise on approved quotation must fail with 409
  const blockedRevise = await api(`/api/quotations/${qId}/revise`, {
    method: "POST",
    body: JSON.stringify({ revisionReason: "Silent edit attempt", items: [{ productId: counterAId, quantity: "1" }] }),
  });
  assert.equal(blockedRevise.status, 409);

  // Explicit reopen -> Rev 3, status sent
  const reopened = await api(`/api/quotations/${qId}/revise`, {
    method: "POST",
    body: JSON.stringify({ action: "reopen", revisionReason: "Customer asked to review again", expectedRevisionNumber: 2 }),
  });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.quotation.revisionNumber, 3);
  assert.equal(reopened.body.quotation.status, "sent");

  // Approve Rev 3 and convert to invoice
  const approve3 = await api(`/api/quotations/${qToken}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 3 }),
  });
  assert.equal(approve3.status, 200);

  const inv = await api("/api/invoices", {
    method: "POST",
    body: JSON.stringify({ quotationId: qId }),
  });
  assert.equal(inv.status, 201);
  assert.equal(inv.body.invoice.totalAmount, "40000.00");

  // 6. Direct revise or reopen on converted quotation must fail with 409
  const blockedConverted = await api(`/api/quotations/${qId}/revise`, {
    method: "POST",
    body: JSON.stringify({ action: "reopen", revisionReason: "After invoice" }),
  });
  assert.equal(blockedConverted.status, 409);

  // Create supplementary change-order quotation linked via parentQuotationId
  const addendum = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      parentQuotationId: qId,
      taxRate: "0",
      items: [{ productId: counterCId, quantity: "1" }], // +5,000
    }),
  });
  assert.equal(addendum.status, 201);
  assert.equal(addendum.body.quotation.parentQuotationId, qId);
  assert.equal(addendum.body.quotation.eventId, eventId);
  assert.equal(addendum.body.quotation.totalAmount, "5000.00");
});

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
const testDbUrl = `${baseDbUrl}${sep}options=-csearch_path%3Dtest_phase2b,public`;

const PORT = 3096;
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
let categoryId;
let customerId;

test.before(async () => {
  pool = new Pool({ connectionString: testDbUrl });
  const schemaCheck = await pool.query("SELECT current_schema() AS s");
  assert.equal(schemaCheck.rows[0].s, "test_phase2b");

  const roleRes = await pool.query(`INSERT INTO roles (key, name) VALUES ('administrator', 'Administrator') RETURNING id`);
  const userRes = await pool.query(
    `INSERT INTO users (role_id, name, email, password_hash) VALUES ($1, 'Test Admin', 'phase2b@royaltreats.local', 'hash') RETURNING id`,
    [roleRes.rows[0].id]
  );
  const rawSession = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 day')`,
    [userRes.rows[0].id, hashToken(rawSession)]
  );
  sessionCookie = `royal_treats_session=${rawSession}`;

  const catRes = await pool.query(`INSERT INTO counter_categories (name, is_active) VALUES ('Live Counters', true) RETURNING id`);
  categoryId = catRes.rows[0].id;

  const custRes = await pool.query(`INSERT INTO customers (name, mobile, city) VALUES ('Karthik', '9876543210', 'Madurai') RETURNING id`);
  customerId = custRes.rows[0].id;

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
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return { status: res.status, headers: res.headers, body: await res.json() };
  return { status: res.status, headers: res.headers, buffer: Buffer.from(await res.arrayBuffer()) };
}

test("Flexible catalog pricing (optional minQty, bulk_package, composition option groups), quotation overrides, and complimentary ₹0 counters", async () => {
  // 1. Bulk package product with NO minQuantity
  const bulkProd = await api("/api/catalog/products", {
    method: "POST",
    body: JSON.stringify({
      categoryId,
      name: "Ice Cream Bulk Pack",
      pricingMode: "bulk_package",
      basePrice: "8500.00",
      unitLabel: "cup",
      minQuantity: null,
      defaultPackageQty: "500",
      overageUnitPrice: "18.00",
      allowComplimentary: true,
    }),
  });
  assert.equal(bulkProd.status, 201);
  assert.equal(bulkProd.body.product.minQuantity, null);

  // 2. Composition product (Fruit Bowl with 4-fruit / 7-fruit + fruit multi-select max 4)
  const bowlProd = await api("/api/catalog/products", {
    method: "POST",
    body: JSON.stringify({
      categoryId,
      name: "Fresh Fruit Bowl",
      pricingMode: "composition",
      basePrice: "100.00",
      unitLabel: "bowl",
      optionGroups: [
        {
          name: "Bowl Size",
          selectionType: "single",
          minSelections: 1,
          maxSelections: 1,
          isRequired: true,
          options: [
            { name: "4-Fruit Bowl", priceDelta: "0.00", isDefault: true },
            { name: "7-Fruit Bowl", priceDelta: "50.00" },
          ],
        },
        {
          name: "Fruits",
          selectionType: "multi",
          minSelections: 1,
          maxSelections: 4,
          isRequired: true,
          options: [
            { name: "Mango", priceDelta: "0" },
            { name: "Pomegranate", priceDelta: "0" },
            { name: "Kiwi", priceDelta: "10" },
          ],
        },
      ],
    }),
  });
  assert.equal(bowlProd.status, 201);

  // 3. Fixed counter product (Popcorn)
  const popcornProd = await api("/api/catalog/products", {
    method: "POST",
    body: JSON.stringify({
      categoryId,
      name: "Popcorn Counter",
      pricingMode: "fixed_counter",
      basePrice: "4500.00",
      unitLabel: "counter",
      allowComplimentary: true,
    }),
  });
  assert.equal(popcornProd.status, 201);

  // Fetch catalog to get option IDs
  const cat = await api("/api/catalog/products");
  const bowlFromCat = cat.body.products.find((p) => p.id === bowlProd.body.product.id);
  const size7Opt = bowlFromCat.optionGroups[0].options.find((o) => o.name === "7-Fruit Bowl");
  const mangoOpt = bowlFromCat.optionGroups[1].options.find((o) => o.name === "Mango");
  const kiwiOpt = bowlFromCat.optionGroups[1].options.find((o) => o.name === "Kiwi");

  // Missing required option group must fail with 400
  const badQuote = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      items: [{ productId: bowlProd.body.product.id, quantity: "10" }],
    }),
  });
  assert.equal(badQuote.status, 400);

  // Create quotation with:
  // - Bulk Pack 600 cups -> 8500 + 100*18 = 10,300.00
  // - Fruit Bowl 100 bowls with overrideUnitPrice=120 + 7-Fruit(+50) + Kiwi(+10) = 180/bowl * 100 = 18,000.00
  // - Popcorn Counter marked COMPLIMENTARY -> 0.00 payable (notional 4500.00)
  // Expected total = 28,300.00
  const qRes = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      taxRate: "0",
      items: [
        { productId: bulkProd.body.product.id, quantity: "600" },
        {
          productId: bowlProd.body.product.id,
          quantity: "100",
          overrideUnitPrice: "120.00",
          priceOverrideReason: "Event negotiated rate",
          selectedOptionIds: [size7Opt.id, mangoOpt.id, kiwiOpt.id],
        },
        {
          productId: popcornProd.body.product.id,
          quantity: "1",
          isComplimentary: true,
          complimentaryReason: "Wedding package goodwill",
        },
      ],
    }),
  });
  assert.equal(qRes.status, 201);
  assert.equal(qRes.body.quotation.totalAmount, "28300.00");

  // Verify catalog basePrice for Fruit Bowl was NOT mutated
  const catAfter = await api("/api/catalog/products");
  const bowlAfter = catAfter.body.products.find((p) => p.id === bowlProd.body.product.id);
  assert.equal(bowlAfter.basePrice, "100.00");

  // Approve & convert to invoice -> verify complimentary & package fields preserved on invoice_items & PDF
  const qToken = qRes.body.publicUrl.split("/").pop();
  const app = await api(`/api/quotations/${qToken}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision: "approve", expectedRevisionNumber: 1 }),
  });
  assert.equal(app.status, 200);

  const inv = await api("/api/invoices", {
    method: "POST",
    body: JSON.stringify({ quotationId: qRes.body.quotation.id }),
  });
  assert.equal(inv.status, 201);
  assert.equal(inv.body.invoice.totalAmount, "28300.00");

  const invToken = inv.body.publicUrl.split("/").pop();
  const invPub = await api(`/api/invoices/${invToken}`);
  assert.equal(invPub.status, 200);
  const compItem = invPub.body.items.find((i) => i.productName === "Popcorn Counter");
  assert.equal(compItem.isComplimentary, true);
  assert.equal(compItem.lineTotal, "0.00");

  const invPdf = await api(`/api/invoices/${invToken}/pdf`);
  assert.equal(invPdf.status, 200);
  assert.equal(invPdf.buffer.subarray(0, 5).toString("utf8"), "%PDF-");
});

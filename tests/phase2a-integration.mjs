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
const testDbUrl = `${baseDbUrl}${sep}options=-csearch_path%3Dtest_phase2a,public`;

const PORT = 3098;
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
let testProductId;

test.before(async () => {
  pool = new Pool({ connectionString: testDbUrl });
  const schemaCheck = await pool.query("SELECT current_schema() AS s");
  assert.equal(schemaCheck.rows[0].s, "test_phase2a", "Must run against isolated test_phase2a schema");

  const roleRes = await pool.query(`INSERT INTO roles (key, name) VALUES ('administrator', 'Administrator') RETURNING id`);
  const userRes = await pool.query(
    `INSERT INTO users (role_id, name, email, password_hash) VALUES ($1, 'Test Admin', 'phase2a@royaltreats.local', 'hash') RETURNING id`,
    [roleRes.rows[0].id]
  );
  const rawSession = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 day')`,
    [userRes.rows[0].id, hashToken(rawSession)]
  );
  sessionCookie = `royal_treats_session=${rawSession}`;

  const catRes = await pool.query(`INSERT INTO counter_categories (name, is_active) VALUES ('Ice Cream', true) RETURNING id`);
  const prodRes = await pool.query(
    `INSERT INTO products (category_id, name, pricing_mode, base_price, min_quantity, max_quantity, allow_customer_customize, is_available)
     VALUES ($1, 'Kulfi Counter', 'fixed', '500.00', '1.00', '100.00', true, true) RETURNING id`,
    [catRes.rows[0].id]
  );
  testProductId = prodRes.rows[0].id;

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

test("Multiple events for one customer, quotation-event linking, and historical snapshot immutability", async () => {
  // 1. Create reusable customer
  const cust = await api("/api/customers", {
    method: "POST",
    body: JSON.stringify({
      name: "Arun Kumar",
      mobile: "9876543210",
      alternateMobile: "9876500000",
      email: "arun@example.com",
      city: "Coimbatore",
      billingAddress: "RS Puram, Coimbatore",
      gstin: "33ABCDE1234F1Z5",
    }),
  });
  assert.equal(cust.status, 201);
  const customerId = cust.body.customer.id;

  // 2. Create two events for the same customer in different years & cities
  const ev1 = await api("/api/events", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      title: "Aarav 1st Birthday",
      eventType: "Birthday",
      eventDate: "2026-12-15",
      startTime: "18:00",
      endTime: "22:00",
      venueName: "Residency Towers",
      city: "Coimbatore",
      guestCount: 250,
    }),
  });
  assert.equal(ev1.status, 201);

  const ev2 = await api("/api/events", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      title: "Family Wedding",
      eventType: "Marriage",
      eventDate: "2027-05-20",
      venueName: "Chidambaram Mahal",
      city: "Karaikudi",
      guestCount: 800,
    }),
  });
  assert.equal(ev2.status, 201);

  // Verify customer profile returns both events
  const profileBefore = await api(`/api/customers/${customerId}`);
  assert.equal(profileBefore.status, 200);
  assert.equal(profileBefore.body.eventHistory.length, 2);

  // 3. Create quotation linked to Event 1
  const qRes = await api("/api/quotations", {
    method: "POST",
    body: JSON.stringify({
      customerId,
      eventId: ev1.body.event.id,
      taxRate: "0",
      items: [{ productId: testProductId, quantity: "2" }],
    }),
  });
  assert.equal(qRes.status, 201);
  const qToken = qRes.body.publicUrl.split("/").pop();
  assert.equal(qRes.body.quotation.eventId, ev1.body.event.id);
  assert.equal(qRes.body.quotation.customerName, "Arun Kumar");
  assert.equal(qRes.body.quotation.eventCity, "Coimbatore");
  assert.equal(qRes.body.quotation.guestCount, 250);

  // Approve & convert to invoice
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
  const invToken = inv.body.publicUrl.split("/").pop();
  assert.equal(inv.body.invoice.eventId, ev1.body.event.id);
  assert.equal(inv.body.invoice.customerName, "Arun Kumar");
  assert.equal(inv.body.invoice.eventCity, "Coimbatore");

  // 4. Mutate BOTH customer master and event master
  const patchCust = await api(`/api/customers/${customerId}`, {
    method: "PATCH",
    body: JSON.stringify({ name: "Arun Kumar Renamed", city: "Chennai" }),
  });
  assert.equal(patchCust.status, 200);

  const patchEv = await api(`/api/events/${ev1.body.event.id}`, {
    method: "PATCH",
    body: JSON.stringify({ venueName: "New Venue Name", city: "Madurai", guestCount: 999 }),
  });
  assert.equal(patchEv.status, 200);

  // 5. Verify historical quotation & invoice public views preserve ORIGINAL snapshots!
  const qPublic = await api(`/api/quotations/${qToken}`);
  assert.equal(qPublic.status, 200);
  assert.equal(qPublic.body.quotation.customerName, "Arun Kumar");
  assert.equal(qPublic.body.quotation.eventVenue, "Residency Towers");
  assert.equal(qPublic.body.quotation.eventCity, "Coimbatore");
  assert.equal(qPublic.body.quotation.guestCount, 250);

  const invPublic = await api(`/api/invoices/${invToken}`);
  assert.equal(invPublic.status, 200);
  assert.equal(invPublic.body.invoice.customerName, "Arun Kumar");
  assert.equal(invPublic.body.invoice.eventVenue, "Residency Towers");
  assert.equal(invPublic.body.invoice.eventCity, "Coimbatore");
  assert.equal(invPublic.body.invoice.guestCount, 250);
});

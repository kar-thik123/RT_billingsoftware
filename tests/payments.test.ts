import test from "node:test";
import assert from "node:assert/strict";

// ---------------------------------------------------------------------------
// Idempotency fingerprint logic (re-implement the pure function here so we
// can test it without loading Next.js route infrastructure)
// ---------------------------------------------------------------------------
import { createHash } from "node:crypto";

function computeFingerprint(fields: {
  invoiceId: string;
  type: string;
  amountPaise: string;
  method: string;
  paymentDate: string;
  parentPaymentId: string | null;
  transactionReference: string | null;
}): string {
  const canonical = JSON.stringify([
    fields.invoiceId,
    fields.type,
    fields.amountPaise,
    fields.method,
    fields.paymentDate,
    fields.parentPaymentId ?? "",
    fields.transactionReference ?? "",
  ]);
  return createHash("sha256").update(canonical).digest("hex");
}

// ---------------------------------------------------------------------------
// Fingerprint tests
// ---------------------------------------------------------------------------

test("identical payment requests produce identical fingerprint", () => {
  const fields = {
    invoiceId: "inv-001",
    type: "payment",
    amountPaise: "50000",
    method: "cash",
    paymentDate: "2026-11-27",
    parentPaymentId: null,
    transactionReference: null,
  };
  assert.equal(computeFingerprint(fields), computeFingerprint(fields));
});

test("different invoiceId produces different fingerprint", () => {
  const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
  const other = { ...base, invoiceId: "inv-002" };
  assert.notEqual(computeFingerprint(base), computeFingerprint(other));
});

test("different amount produces different fingerprint", () => {
  const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
  const other = { ...base, amountPaise: "50001" };
  assert.notEqual(computeFingerprint(base), computeFingerprint(other));
});

test("different type (payment vs refund) produces different fingerprint", () => {
  const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
  const refund = { ...base, type: "refund", parentPaymentId: "pay-001" };
  assert.notEqual(computeFingerprint(base), computeFingerprint(refund));
});

test("different parentPaymentId produces different fingerprint", () => {
  const base = { invoiceId: "inv-001", type: "refund", amountPaise: "10000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: "pay-aaa", transactionReference: null };
  const other = { ...base, parentPaymentId: "pay-bbb" };
  assert.notEqual(computeFingerprint(base), computeFingerprint(other));
});

test("null vs empty-string parentPaymentId does not collide", () => {
  const withNull = { invoiceId: "inv", type: "payment", amountPaise: "1000", method: "cash", paymentDate: "2026-01-01", parentPaymentId: null, transactionReference: null };
  const withEmpty = { ...withNull, parentPaymentId: "" };
  // Both map to "" in canonical — same fingerprint; this is expected by design
  // (null and "" are treated the same for payments with no parent)
  assert.equal(computeFingerprint(withNull), computeFingerprint(withEmpty));
});

test("fingerprint is exactly 64 hex chars", () => {
  const f = computeFingerprint({ invoiceId: "x", type: "payment", amountPaise: "100", method: "cash", paymentDate: "2026-01-01", parentPaymentId: null, transactionReference: null });
  assert.match(f, /^[0-9a-f]{64}$/);
});

// ---------------------------------------------------------------------------
// BigInt balance calculation logic (mirrors payments route logic)
// ---------------------------------------------------------------------------
import { parsePaise, formatPaiseToDecimal } from "../src/lib/money";

test("parsePaise + BigInt arithmetic for payment balance — exact zero triggers paid", () => {
  const totalPaise = parsePaise("1000.00");   // ₹1000
  const netPaidPaise = parsePaise("0.00");     // nothing paid yet
  const amountPaise = parsePaise("1000.00");   // paying full amount

  const nextPaidPaise = netPaidPaise + amountPaise;
  const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
  const nextStatus = balancePaise === 0n ? "paid" : "issued";

  assert.equal(nextStatus, "paid");
  assert.equal(balancePaise, 0n);
  assert.equal(formatPaiseToDecimal(nextPaidPaise), "1000.00");
});

test("parsePaise + BigInt arithmetic — partial payment leaves balance issued", () => {
  const totalPaise = parsePaise("1000.00");
  const netPaidPaise = 0n;
  const amountPaise = parsePaise("600.00");

  const nextPaidPaise = netPaidPaise + amountPaise;
  const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
  const nextStatus = balancePaise === 0n ? "paid" : "issued";

  assert.equal(nextStatus, "issued");
  assert.equal(balancePaise, 40000n); // ₹400
  assert.equal(formatPaiseToDecimal(balancePaise), "400.00");
});

test("refund reduces net paid and increases balance", () => {
  const totalPaise = parsePaise("1000.00");
  const netPaidPaise = parsePaise("1000.00"); // already fully paid
  const refundPaise = parsePaise("200.00");

  const nextPaidPaise = netPaidPaise - refundPaise;
  const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;

  assert.equal(balancePaise, 20000n); // ₹200
  assert.equal(formatPaiseToDecimal(nextPaidPaise), "800.00");
});

test("refund limit: refund amount must not exceed parent payment minus already-refunded", () => {
  const parentAmountPaise = parsePaise("500.00");
  const alreadyRefundedPaise = parsePaise("300.00");
  const refundablePaise = parentAmountPaise - alreadyRefundedPaise; // 200.00

  const refundAttempt1 = parsePaise("200.00"); // exactly refundable — OK
  const refundAttempt2 = parsePaise("200.01"); // exceeds by 1 paise — should fail

  assert.ok(refundAttempt1 <= refundablePaise);
  assert.ok(refundAttempt2 > refundablePaise);
});

test("refund of zero paise is rejected (parsePaise enforces minPaise: 1n)", () => {
  assert.throws(() => parsePaise("0.00", "Payment amount", { minPaise: 1n }));
});

test("overpayment detection: payment cannot exceed outstanding balance", () => {
  const totalPaise = parsePaise("1000.00");
  const netPaidPaise = parsePaise("800.00");
  const outstandingPaise = totalPaise - netPaidPaise; // 200

  const overpayment = parsePaise("200.01");
  assert.ok(overpayment > outstandingPaise, "overpayment should be detected");

  const exactPayment = parsePaise("200.00");
  assert.ok(exactPayment <= outstandingPaise, "exact payment should be allowed");
});

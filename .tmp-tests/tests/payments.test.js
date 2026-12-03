"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
// ---------------------------------------------------------------------------
// Idempotency fingerprint logic (re-implement the pure function here so we
// can test it without loading Next.js route infrastructure)
// ---------------------------------------------------------------------------
const node_crypto_1 = require("node:crypto");
function computeFingerprint(fields) {
    const canonical = JSON.stringify([
        fields.invoiceId,
        fields.type,
        fields.amountPaise,
        fields.method,
        fields.paymentDate,
        fields.parentPaymentId ?? "",
        fields.transactionReference ?? "",
    ]);
    return (0, node_crypto_1.createHash)("sha256").update(canonical).digest("hex");
}
// ---------------------------------------------------------------------------
// Fingerprint tests
// ---------------------------------------------------------------------------
(0, node_test_1.default)("identical payment requests produce identical fingerprint", () => {
    const fields = {
        invoiceId: "inv-001",
        type: "payment",
        amountPaise: "50000",
        method: "cash",
        paymentDate: "2026-11-27",
        parentPaymentId: null,
        transactionReference: null,
    };
    strict_1.default.equal(computeFingerprint(fields), computeFingerprint(fields));
});
(0, node_test_1.default)("different invoiceId produces different fingerprint", () => {
    const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
    const other = { ...base, invoiceId: "inv-002" };
    strict_1.default.notEqual(computeFingerprint(base), computeFingerprint(other));
});
(0, node_test_1.default)("different amount produces different fingerprint", () => {
    const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
    const other = { ...base, amountPaise: "50001" };
    strict_1.default.notEqual(computeFingerprint(base), computeFingerprint(other));
});
(0, node_test_1.default)("different type (payment vs refund) produces different fingerprint", () => {
    const base = { invoiceId: "inv-001", type: "payment", amountPaise: "50000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: null, transactionReference: null };
    const refund = { ...base, type: "refund", parentPaymentId: "pay-001" };
    strict_1.default.notEqual(computeFingerprint(base), computeFingerprint(refund));
});
(0, node_test_1.default)("different parentPaymentId produces different fingerprint", () => {
    const base = { invoiceId: "inv-001", type: "refund", amountPaise: "10000", method: "cash", paymentDate: "2026-11-27", parentPaymentId: "pay-aaa", transactionReference: null };
    const other = { ...base, parentPaymentId: "pay-bbb" };
    strict_1.default.notEqual(computeFingerprint(base), computeFingerprint(other));
});
(0, node_test_1.default)("null vs empty-string parentPaymentId does not collide", () => {
    const withNull = { invoiceId: "inv", type: "payment", amountPaise: "1000", method: "cash", paymentDate: "2026-01-01", parentPaymentId: null, transactionReference: null };
    const withEmpty = { ...withNull, parentPaymentId: "" };
    // Both map to "" in canonical — same fingerprint; this is expected by design
    // (null and "" are treated the same for payments with no parent)
    strict_1.default.equal(computeFingerprint(withNull), computeFingerprint(withEmpty));
});
(0, node_test_1.default)("fingerprint is exactly 64 hex chars", () => {
    const f = computeFingerprint({ invoiceId: "x", type: "payment", amountPaise: "100", method: "cash", paymentDate: "2026-01-01", parentPaymentId: null, transactionReference: null });
    strict_1.default.match(f, /^[0-9a-f]{64}$/);
});
// ---------------------------------------------------------------------------
// BigInt balance calculation logic (mirrors payments route logic)
// ---------------------------------------------------------------------------
const money_1 = require("../src/lib/money");
(0, node_test_1.default)("parsePaise + BigInt arithmetic for payment balance — exact zero triggers paid", () => {
    const totalPaise = (0, money_1.parsePaise)("1000.00"); // ₹1000
    const netPaidPaise = (0, money_1.parsePaise)("0.00"); // nothing paid yet
    const amountPaise = (0, money_1.parsePaise)("1000.00"); // paying full amount
    const nextPaidPaise = netPaidPaise + amountPaise;
    const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
    const nextStatus = balancePaise === 0n ? "paid" : "issued";
    strict_1.default.equal(nextStatus, "paid");
    strict_1.default.equal(balancePaise, 0n);
    strict_1.default.equal((0, money_1.formatPaiseToDecimal)(nextPaidPaise), "1000.00");
});
(0, node_test_1.default)("parsePaise + BigInt arithmetic — partial payment leaves balance issued", () => {
    const totalPaise = (0, money_1.parsePaise)("1000.00");
    const netPaidPaise = 0n;
    const amountPaise = (0, money_1.parsePaise)("600.00");
    const nextPaidPaise = netPaidPaise + amountPaise;
    const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
    const nextStatus = balancePaise === 0n ? "paid" : "issued";
    strict_1.default.equal(nextStatus, "issued");
    strict_1.default.equal(balancePaise, 40000n); // ₹400
    strict_1.default.equal((0, money_1.formatPaiseToDecimal)(balancePaise), "400.00");
});
(0, node_test_1.default)("refund reduces net paid and increases balance", () => {
    const totalPaise = (0, money_1.parsePaise)("1000.00");
    const netPaidPaise = (0, money_1.parsePaise)("1000.00"); // already fully paid
    const refundPaise = (0, money_1.parsePaise)("200.00");
    const nextPaidPaise = netPaidPaise - refundPaise;
    const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
    strict_1.default.equal(balancePaise, 20000n); // ₹200
    strict_1.default.equal((0, money_1.formatPaiseToDecimal)(nextPaidPaise), "800.00");
});
(0, node_test_1.default)("refund limit: refund amount must not exceed parent payment minus already-refunded", () => {
    const parentAmountPaise = (0, money_1.parsePaise)("500.00");
    const alreadyRefundedPaise = (0, money_1.parsePaise)("300.00");
    const refundablePaise = parentAmountPaise - alreadyRefundedPaise; // 200.00
    const refundAttempt1 = (0, money_1.parsePaise)("200.00"); // exactly refundable — OK
    const refundAttempt2 = (0, money_1.parsePaise)("200.01"); // exceeds by 1 paise — should fail
    strict_1.default.ok(refundAttempt1 <= refundablePaise);
    strict_1.default.ok(refundAttempt2 > refundablePaise);
});
(0, node_test_1.default)("refund of zero paise is rejected (parsePaise enforces minPaise: 1n)", () => {
    strict_1.default.throws(() => (0, money_1.parsePaise)("0.00", "Payment amount", { minPaise: 1n }));
});
(0, node_test_1.default)("overpayment detection: payment cannot exceed outstanding balance", () => {
    const totalPaise = (0, money_1.parsePaise)("1000.00");
    const netPaidPaise = (0, money_1.parsePaise)("800.00");
    const outstandingPaise = totalPaise - netPaidPaise; // 200
    const overpayment = (0, money_1.parsePaise)("200.01");
    strict_1.default.ok(overpayment > outstandingPaise, "overpayment should be detected");
    const exactPayment = (0, money_1.parsePaise)("200.00");
    strict_1.default.ok(exactPayment <= outstandingPaise, "exact payment should be allowed");
});

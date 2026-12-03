import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_NUMERIC_12_2_PAISE,
  calculateLineTotalPaise,
  calculateTaxPaise,
  divRoundHalfUp,
  formatInrFromPaise,
  formatPaiseToDecimal,
  formatTaxRateMilliPercent,
  parsePaise,
  parseQuantityHundredths,
  parseTaxRateMilliPercent,
  toSafeRupeeNumber,
} from "../src/lib/money";
import { formatCurrency } from "../src/lib/format";

test("parsePaise normalizes equivalent values to identical BigInt paise", () => {
  assert.equal(parsePaise(1000), 100000n);
  assert.equal(parsePaise(1000.0), 100000n);
  assert.equal(parsePaise("1000.00"), 100000n);
  assert.equal(parsePaise("1000.5"), 100050n);
  assert.equal(formatPaiseToDecimal(parsePaise(1000)), "1000.00");
  assert.equal(formatPaiseToDecimal(parsePaise("0.05")), "0.05");
});

test("parsePaise rejects invalid, scientific notation, excess precision, negative, and out-of-range inputs", () => {
  for (const bad of [NaN, Infinity, -Infinity, "1e5", "1E-2", 1e-7, "10.123", "abc", "", null, undefined]) {
    assert.throws(() => parsePaise(bad, "Amount"));
  }
  assert.throws(() => parsePaise("-1.00", "Amount"));
  assert.throws(() => parsePaise("10000000000.00", "Amount")); // > NUMERIC(12,2)
  assert.equal(parsePaise("9999999999.99", "Amount"), MAX_NUMERIC_12_2_PAISE);
});

test("half-up division and quantity multiplication", () => {
  assert.equal(divRoundHalfUp(5n, 2n), 3n);
  assert.equal(divRoundHalfUp(4n, 2n), 2n);
  assert.equal(divRoundHalfUp(-5n, 2n), -3n);
  // 2.50 servings * 333.33 = 833.325 -> rounds half-up to 833.33 (83333n)
  const qty = parseQuantityHundredths("2.50");
  const price = parsePaise("333.33");
  assert.equal(calculateLineTotalPaise(qty, price), 83333n);
});

test("tax calculation uses exact integer milli-percent and half-up rounding", () => {
  const taxable = parsePaise("333.33");
  const rate = parseTaxRateMilliPercent("18.000");
  // 33333 * 18000 / 100000 = 5999.94 -> 6000n (60.00)
  assert.equal(calculateTaxPaise(taxable, rate), 6000n);

  // 100.05 * 5% = 5.0025 -> 500n (5.00)
  assert.equal(calculateTaxPaise(parsePaise("100.05"), parseTaxRateMilliPercent("5")), 500n);
  // 100.10 * 5% = 5.005 -> 501n (5.01 half-up)
  assert.equal(calculateTaxPaise(parsePaise("100.10"), parseTaxRateMilliPercent("5")), 501n);
});

test("toSafeRupeeNumber and formatInrFromPaise handle paise and safe bounds", () => {
  assert.equal(toSafeRupeeNumber(123456n), 1234.56);
  assert.equal(toSafeRupeeNumber(MAX_NUMERIC_12_2_PAISE), 9999999999.99);
  assert.throws(() => toSafeRupeeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n));
  assert.equal(formatInrFromPaise(100000n), "₹1,000");
  assert.equal(formatInrFromPaise(100050n), "₹1,000.50");
  assert.equal(formatInrFromPaise(100000n, { prefix: "INR", alwaysShowPaise: true }), "INR 1,000.00");
});

test("three-decimal tax rate is preserved without float rounding", () => {
  const rate = parseTaxRateMilliPercent("12.345");
  assert.equal(rate, 12345n);
  assert.equal(formatTaxRateMilliPercent(rate), "12.345");
  // 1000.00 * 12.345% = 123.45
  assert.equal(calculateTaxPaise(parsePaise("1000.00"), rate), 12345n);
});

test("formatCurrency does not silently return ₹0 for invalid non-empty inputs", () => {
  assert.equal(formatCurrency(null), "₹0");
  assert.equal(formatCurrency(undefined), "₹0");
  assert.equal(formatCurrency(""), "₹0");
  assert.equal(formatCurrency("100.10"), "₹100.10");
  assert.equal(formatCurrency("not-a-number"), "—");
  assert.equal(formatCurrency("100.123"), "—");
});

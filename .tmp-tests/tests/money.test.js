"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const money_1 = require("../src/lib/money");
const format_1 = require("../src/lib/format");
(0, node_test_1.default)("parsePaise normalizes equivalent values to identical BigInt paise", () => {
    strict_1.default.equal((0, money_1.parsePaise)(1000), 100000n);
    strict_1.default.equal((0, money_1.parsePaise)(1000.0), 100000n);
    strict_1.default.equal((0, money_1.parsePaise)("1000.00"), 100000n);
    strict_1.default.equal((0, money_1.parsePaise)("1000.5"), 100050n);
    strict_1.default.equal((0, money_1.formatPaiseToDecimal)((0, money_1.parsePaise)(1000)), "1000.00");
    strict_1.default.equal((0, money_1.formatPaiseToDecimal)((0, money_1.parsePaise)("0.05")), "0.05");
});
(0, node_test_1.default)("parsePaise rejects invalid, scientific notation, excess precision, negative, and out-of-range inputs", () => {
    for (const bad of [NaN, Infinity, -Infinity, "1e5", "1E-2", 1e-7, "10.123", "abc", "", null, undefined]) {
        strict_1.default.throws(() => (0, money_1.parsePaise)(bad, "Amount"));
    }
    strict_1.default.throws(() => (0, money_1.parsePaise)("-1.00", "Amount"));
    strict_1.default.throws(() => (0, money_1.parsePaise)("10000000000.00", "Amount")); // > NUMERIC(12,2)
    strict_1.default.equal((0, money_1.parsePaise)("9999999999.99", "Amount"), money_1.MAX_NUMERIC_12_2_PAISE);
});
(0, node_test_1.default)("half-up division and quantity multiplication", () => {
    strict_1.default.equal((0, money_1.divRoundHalfUp)(5n, 2n), 3n);
    strict_1.default.equal((0, money_1.divRoundHalfUp)(4n, 2n), 2n);
    strict_1.default.equal((0, money_1.divRoundHalfUp)(-5n, 2n), -3n);
    // 2.50 servings * 333.33 = 833.325 -> rounds half-up to 833.33 (83333n)
    const qty = (0, money_1.parseQuantityHundredths)("2.50");
    const price = (0, money_1.parsePaise)("333.33");
    strict_1.default.equal((0, money_1.calculateLineTotalPaise)(qty, price), 83333n);
});
(0, node_test_1.default)("tax calculation uses exact integer milli-percent and half-up rounding", () => {
    const taxable = (0, money_1.parsePaise)("333.33");
    const rate = (0, money_1.parseTaxRateMilliPercent)("18.000");
    // 33333 * 18000 / 100000 = 5999.94 -> 6000n (60.00)
    strict_1.default.equal((0, money_1.calculateTaxPaise)(taxable, rate), 6000n);
    // 100.05 * 5% = 5.0025 -> 500n (5.00)
    strict_1.default.equal((0, money_1.calculateTaxPaise)((0, money_1.parsePaise)("100.05"), (0, money_1.parseTaxRateMilliPercent)("5")), 500n);
    // 100.10 * 5% = 5.005 -> 501n (5.01 half-up)
    strict_1.default.equal((0, money_1.calculateTaxPaise)((0, money_1.parsePaise)("100.10"), (0, money_1.parseTaxRateMilliPercent)("5")), 501n);
});
(0, node_test_1.default)("toSafeRupeeNumber and formatInrFromPaise handle paise and safe bounds", () => {
    strict_1.default.equal((0, money_1.toSafeRupeeNumber)(123456n), 1234.56);
    strict_1.default.equal((0, money_1.toSafeRupeeNumber)(money_1.MAX_NUMERIC_12_2_PAISE), 9999999999.99);
    strict_1.default.throws(() => (0, money_1.toSafeRupeeNumber)(BigInt(Number.MAX_SAFE_INTEGER) + 1n));
    strict_1.default.equal((0, money_1.formatInrFromPaise)(100000n), "₹1,000");
    strict_1.default.equal((0, money_1.formatInrFromPaise)(100050n), "₹1,000.50");
    strict_1.default.equal((0, money_1.formatInrFromPaise)(100000n, { prefix: "INR", alwaysShowPaise: true }), "INR 1,000.00");
});
(0, node_test_1.default)("three-decimal tax rate is preserved without float rounding", () => {
    const rate = (0, money_1.parseTaxRateMilliPercent)("12.345");
    strict_1.default.equal(rate, 12345n);
    strict_1.default.equal((0, money_1.formatTaxRateMilliPercent)(rate), "12.345");
    // 1000.00 * 12.345% = 123.45
    strict_1.default.equal((0, money_1.calculateTaxPaise)((0, money_1.parsePaise)("1000.00"), rate), 12345n);
});
(0, node_test_1.default)("formatCurrency does not silently return ₹0 for invalid non-empty inputs", () => {
    strict_1.default.equal((0, format_1.formatCurrency)(null), "₹0");
    strict_1.default.equal((0, format_1.formatCurrency)(undefined), "₹0");
    strict_1.default.equal((0, format_1.formatCurrency)(""), "₹0");
    strict_1.default.equal((0, format_1.formatCurrency)("100.10"), "₹100.10");
    strict_1.default.equal((0, format_1.formatCurrency)("not-a-number"), "—");
    strict_1.default.equal((0, format_1.formatCurrency)("100.123"), "—");
});

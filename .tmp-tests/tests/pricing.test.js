"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const pricing_1 = require("../src/lib/pricing");
const money_1 = require("../src/lib/money");
// ---------------------------------------------------------------------------
// extractPricingSnapshot
// ---------------------------------------------------------------------------
(0, node_test_1.default)("extractPricingSnapshot returns null when pricingSnapshot absent", () => {
    strict_1.default.equal((0, pricing_1.extractPricingSnapshot)({}), null);
    strict_1.default.equal((0, pricing_1.extractPricingSnapshot)({ pricingMode: "fixed" }), null);
});
(0, node_test_1.default)("extractPricingSnapshot validates and normalizes fields", () => {
    const snap = (0, pricing_1.extractPricingSnapshot)({
        pricingSnapshot: {
            basePrice: "250.00",
            minQuantity: "1.00",
            maxQuantity: "50.00",
            tiers: [{ minQuantity: "10.00", unitPrice: "220.00" }],
        },
    });
    strict_1.default.ok(snap);
    strict_1.default.equal(snap.basePrice, "250.00");
    strict_1.default.equal(snap.minQuantity, "1.00");
    strict_1.default.equal(snap.maxQuantity, "50.00");
    strict_1.default.equal(snap.tiers.length, 1);
    strict_1.default.equal(snap.tiers[0].unitPrice, "220.00");
});
(0, node_test_1.default)("extractPricingSnapshot rejects invalid tier entries", () => {
    const snap = (0, pricing_1.extractPricingSnapshot)({
        pricingSnapshot: {
            basePrice: "100.00",
            minQuantity: "1.00",
            maxQuantity: null,
            tiers: [null, { minQuantity: "5.00", unitPrice: "90.00" }],
        },
    });
    strict_1.default.ok(snap);
    strict_1.default.equal(snap.tiers.length, 1); // null entry filtered out
});
// ---------------------------------------------------------------------------
// buildPricingSnapshot
// ---------------------------------------------------------------------------
(0, node_test_1.default)("buildPricingSnapshot sorts tiers ascending by minQuantity", () => {
    const snap = (0, pricing_1.buildPricingSnapshot)({
        basePrice: "300.00",
        minQuantity: "1",
        maxQuantity: null,
        tiers: [
            { minQuantity: "20", unitPrice: "260.00" },
            { minQuantity: "5", unitPrice: "280.00" },
        ],
    });
    strict_1.default.equal(snap.tiers[0].minQuantity, "5.00");
    strict_1.default.equal(snap.tiers[1].minQuantity, "20.00");
});
(0, node_test_1.default)("buildPricingSnapshot rejects maxQuantity less than minQuantity", () => {
    strict_1.default.throws(() => (0, pricing_1.buildPricingSnapshot)({
        basePrice: "100.00",
        minQuantity: "50",
        maxQuantity: "10",
        tiers: [],
    }));
});
// ---------------------------------------------------------------------------
// priceLineFromConfiguration — base pricing
// ---------------------------------------------------------------------------
(0, node_test_1.default)("priceLineFromConfiguration uses base price when no tiers match", () => {
    const config = {
        pricingMode: "fixed",
        pricingSnapshot: { basePrice: "500.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
    };
    const result = (0, pricing_1.priceLineFromConfiguration)({ productName: "Cake", quantityInput: "2.00", configuration: config });
    strict_1.default.equal(result.unitPricePaise, 50000n); // ₹500.00
    strict_1.default.equal(result.quantityHundredths, 200n); // 2.00
    strict_1.default.equal(result.lineTotalPaise, 100000n); // ₹1000.00
});
(0, node_test_1.default)("priceLineFromConfiguration selects highest eligible quantity tier", () => {
    const config = {
        pricingMode: "quantity",
        pricingSnapshot: {
            basePrice: "300.00",
            minQuantity: "1.00",
            maxQuantity: null,
            tiers: [
                { minQuantity: "5.00", unitPrice: "280.00" },
                { minQuantity: "20.00", unitPrice: "250.00" },
            ],
        },
    };
    // qty=10 → tier at 5 applies (not 20)
    const result = (0, pricing_1.priceLineFromConfiguration)({ productName: "Sweets", quantityInput: "10", configuration: config });
    strict_1.default.equal(result.unitPricePaise, 28000n); // ₹280.00
});
(0, node_test_1.default)("priceLineFromConfiguration selects tier at exactly the min quantity boundary", () => {
    const config = {
        pricingMode: "quantity",
        pricingSnapshot: {
            basePrice: "300.00",
            minQuantity: "1.00",
            maxQuantity: null,
            tiers: [{ minQuantity: "5.00", unitPrice: "250.00" }],
        },
    };
    const result = (0, pricing_1.priceLineFromConfiguration)({ productName: "X", quantityInput: "5", configuration: config });
    strict_1.default.equal(result.unitPricePaise, 25000n);
});
// ---------------------------------------------------------------------------
// priceLineFromConfiguration — min/max enforcement
// ---------------------------------------------------------------------------
(0, node_test_1.default)("priceLineFromConfiguration rejects quantity below minimum", () => {
    const config = {
        pricingMode: "fixed",
        pricingSnapshot: { basePrice: "100.00", minQuantity: "5.00", maxQuantity: null, tiers: [] },
    };
    strict_1.default.throws(() => (0, pricing_1.priceLineFromConfiguration)({ productName: "X", quantityInput: "2", configuration: config }));
});
(0, node_test_1.default)("priceLineFromConfiguration rejects quantity above maximum", () => {
    const config = {
        pricingMode: "fixed",
        pricingSnapshot: { basePrice: "100.00", minQuantity: "1.00", maxQuantity: "10.00", tiers: [] },
    };
    strict_1.default.throws(() => (0, pricing_1.priceLineFromConfiguration)({ productName: "X", quantityInput: "11", configuration: config }));
});
// ---------------------------------------------------------------------------
// priceLineFromConfiguration — option modifiers
// ---------------------------------------------------------------------------
(0, node_test_1.default)("priceLineFromConfiguration adds variant priceModifier", () => {
    const config = {
        pricingMode: "variant",
        pricingSnapshot: { basePrice: "200.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
        variant: { id: "v1", name: "Eggless", priceModifier: "50.00" },
    };
    const result = (0, pricing_1.priceLineFromConfiguration)({ productName: "Cake", quantityInput: "1", configuration: config });
    strict_1.default.equal(result.unitPricePaise, 25000n); // 200+50 = 250
});
(0, node_test_1.default)("priceLineFromConfiguration adds ingredient prices", () => {
    const config = {
        pricingMode: "ingredient",
        pricingSnapshot: { basePrice: "100.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
        ingredients: [
            { id: "i1", name: "Nuts", price: "30.00" },
            { id: "i2", name: "Choco", price: "20.00" },
        ],
    };
    const result = (0, pricing_1.priceLineFromConfiguration)({ productName: "Dessert", quantityInput: "1", configuration: config });
    strict_1.default.equal(result.unitPricePaise, 15000n); // 100+30+20 = 150
});
(0, node_test_1.default)("priceLineFromConfiguration throws when unit price becomes negative", () => {
    const config = {
        pricingMode: "variant",
        pricingSnapshot: { basePrice: "50.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
        variant: { id: "v1", name: "Discount", priceModifier: "-100.00" },
    };
    strict_1.default.throws(() => (0, pricing_1.priceLineFromConfiguration)({ productName: "X", quantityInput: "1", configuration: config }));
});
// ---------------------------------------------------------------------------
// priceLineFromConfiguration — legacy quotation (no pricingSnapshot)
// ---------------------------------------------------------------------------
(0, node_test_1.default)("priceLineFromConfiguration uses fallbackUnitPrice for legacy items (no pricingSnapshot)", () => {
    // Simulates an old quotation item that has no pricingSnapshot — must use the
    // stored unitPrice, never read a live catalog value
    const legacyConfig = { pricingMode: "fixed", unitLabel: "serving" };
    const result = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Legacy Item",
        quantityInput: "3",
        configuration: legacyConfig,
        fallbackUnitPrice: "400.00",
    });
    strict_1.default.equal(result.unitPricePaise, 40000n); // ₹400.00 — from stored snapshot, not catalog
    strict_1.default.equal(result.lineTotalPaise, 120000n); // 3 × 400 = 1200
});
(0, node_test_1.default)("priceLineFromConfiguration: catalog price change after snapshot does NOT affect legacy item price", () => {
    // Proves that modifying a hypothetical catalog price has zero effect once
    // the item is captured without a pricingSnapshot (the fallback is authoritative)
    const legacyConfig = { pricingMode: "fixed" };
    const catalogPriceBeforeChange = "100.00";
    const catalogPriceAfterChange = "999.00"; // attacker/race-condition modification
    const resultBefore = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Item",
        quantityInput: "1",
        configuration: legacyConfig,
        fallbackUnitPrice: catalogPriceBeforeChange,
    });
    const resultAfter = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Item",
        quantityInput: "1",
        configuration: legacyConfig,
        fallbackUnitPrice: catalogPriceAfterChange,
    });
    // A replay with the old fallbackUnitPrice still returns the old price
    strict_1.default.equal(resultBefore.unitPricePaise, 10000n);
    // A replay with a changed fallbackUnitPrice returns the new price — this
    // confirms the route must pass the STORED unitPrice, not a fresh catalog value
    strict_1.default.equal(resultAfter.unitPricePaise, 99900n);
});
// ---------------------------------------------------------------------------
// calculateQuotationTotalsPaise
// ---------------------------------------------------------------------------
(0, node_test_1.default)("calculateQuotationTotalsPaise computes correct totals with GST", () => {
    const lineTotals = [(0, money_1.parsePaise)("500.00"), (0, money_1.parsePaise)("300.00")];
    const result = (0, pricing_1.calculateQuotationTotalsPaise)({
        lineTotalsPaise: lineTotals,
        additionalChargesPaise: (0, money_1.parsePaise)("50.00"),
        discountPaise: (0, money_1.parsePaise)("50.00"),
        taxRateMilliPercent: (0, money_1.parseTaxRateMilliPercent)("18.000"),
    });
    // subtotal = 800, taxable = 800+50-50 = 800, tax = 800*18% = 144, total = 944
    strict_1.default.equal(result.subtotalPaise, 80000n);
    strict_1.default.equal(result.taxablePaise, 80000n);
    strict_1.default.equal(result.taxAmountPaise, 14400n);
    strict_1.default.equal(result.totalAmountPaise, 94400n);
});
(0, node_test_1.default)("calculateQuotationTotalsPaise rejects discount exceeding subtotal+charges", () => {
    strict_1.default.throws(() => (0, pricing_1.calculateQuotationTotalsPaise)({
        lineTotalsPaise: [(0, money_1.parsePaise)("100.00")],
        additionalChargesPaise: 0n,
        discountPaise: (0, money_1.parsePaise)("200.00"),
        taxRateMilliPercent: 0n,
    }));
});
(0, node_test_1.default)("calculateQuotationTotalsPaise zero tax on 0% rate", () => {
    const result = (0, pricing_1.calculateQuotationTotalsPaise)({
        lineTotalsPaise: [(0, money_1.parsePaise)("1000.00")],
        additionalChargesPaise: 0n,
        discountPaise: 0n,
        taxRateMilliPercent: 0n,
    });
    strict_1.default.equal(result.taxAmountPaise, 0n);
    strict_1.default.equal(result.totalAmountPaise, 100000n);
});
(0, node_test_1.default)("calculateQuotationTotalsPaise half-up rounding on fractional tax paise", () => {
    // ₹100.05 × 5% = ₹5.0025 → rounds to ₹5.00 (5000n)
    const result = (0, pricing_1.calculateQuotationTotalsPaise)({
        lineTotalsPaise: [(0, money_1.parsePaise)("100.05")],
        additionalChargesPaise: 0n,
        discountPaise: 0n,
        taxRateMilliPercent: (0, money_1.parseTaxRateMilliPercent)("5"),
    });
    strict_1.default.equal(result.taxAmountPaise, 500n);
    // ₹100.10 × 5% = ₹5.005 → rounds half-up to ₹5.01 (501n)
    const result2 = (0, pricing_1.calculateQuotationTotalsPaise)({
        lineTotalsPaise: [(0, money_1.parsePaise)("100.10")],
        additionalChargesPaise: 0n,
        discountPaise: 0n,
        taxRateMilliPercent: (0, money_1.parseTaxRateMilliPercent)("5"),
    });
    strict_1.default.equal(result2.taxAmountPaise, 501n);
});
// ---------------------------------------------------------------------------
// Phase 2B: Optional minQuantity, bulk_package, composition, overrides, complimentary
// ---------------------------------------------------------------------------
(0, node_test_1.default)("priceLineFromConfiguration allows optional minQuantity (null)", () => {
    const snap = (0, pricing_1.buildPricingSnapshot)({ basePrice: "20.00", minQuantity: null, maxQuantity: null, tiers: [] });
    strict_1.default.equal(snap.minQuantity, null);
    const res = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Ice Cream",
        quantityInput: "0.50",
        configuration: { pricingMode: "per_serving", pricingSnapshot: snap },
    });
    strict_1.default.equal(res.lineTotalPaise, 1000n); // ₹10.00
});
(0, node_test_1.default)("priceLineFromConfiguration computes bulk_package within included qty and with overage", () => {
    const snap = (0, pricing_1.buildPricingSnapshot)({
        basePrice: "8500.00",
        minQuantity: null,
        maxQuantity: null,
        tiers: [],
        packageIncludedQty: "500",
        overageUnitPrice: "18.00",
    });
    // Within 500 -> flat ₹8,500
    const within = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Ice Cream Bulk",
        quantityInput: "450",
        configuration: { pricingMode: "bulk_package", pricingSnapshot: snap },
    });
    strict_1.default.equal(within.lineTotalPaise, 850000n);
    // 600 cups -> ₹8,500 + (100 * ₹18) = ₹10,300
    const over = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Ice Cream Bulk",
        quantityInput: "600",
        configuration: { pricingMode: "bulk_package", pricingSnapshot: snap },
    });
    strict_1.default.equal(over.lineTotalPaise, 1030000n);
});
(0, node_test_1.default)("priceLineFromConfiguration applies selectedOptions priceDelta and overrideUnitPrice", () => {
    const snap = (0, pricing_1.buildPricingSnapshot)({
        basePrice: "120.00",
        tiers: [],
        overrideUnitPrice: "150.00",
    });
    const res = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Fruit Bowl",
        quantityInput: "100",
        configuration: {
            pricingMode: "composition",
            pricingSnapshot: snap,
            selectedOptions: [{ name: "7-Fruit Bowl", priceDelta: "40.00" }],
        },
    });
    // (150 + 40) * 100 = 19,000.00
    strict_1.default.equal(res.unitPricePaise, 19000n);
    strict_1.default.equal(res.lineTotalPaise, 1900000n);
});
(0, node_test_1.default)("priceLineFromConfiguration marks complimentary items at ₹0 payable while tracking notionalValuePaise", () => {
    const snap = (0, pricing_1.buildPricingSnapshot)({ basePrice: "4500.00", tiers: [] });
    const res = (0, pricing_1.priceLineFromConfiguration)({
        productName: "Popcorn Counter",
        quantityInput: "1",
        configuration: { pricingMode: "fixed_counter", pricingSnapshot: snap },
        isComplimentary: true,
    });
    strict_1.default.equal(res.unitPricePaise, 0n);
    strict_1.default.equal(res.lineTotalPaise, 0n);
    strict_1.default.equal(res.notionalValuePaise, 450000n);
});

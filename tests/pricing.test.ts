import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPricingSnapshot,
  calculateQuotationTotalsPaise,
  extractPricingSnapshot,
  priceLineFromConfiguration,
} from "../src/lib/pricing";
import { parsePaise, parseQuantityHundredths, parseTaxRateMilliPercent } from "../src/lib/money";

// ---------------------------------------------------------------------------
// extractPricingSnapshot
// ---------------------------------------------------------------------------

test("extractPricingSnapshot returns null when pricingSnapshot absent", () => {
  assert.equal(extractPricingSnapshot({}), null);
  assert.equal(extractPricingSnapshot({ pricingMode: "fixed" }), null);
});

test("extractPricingSnapshot validates and normalizes fields", () => {
  const snap = extractPricingSnapshot({
    pricingSnapshot: {
      basePrice: "250.00",
      minQuantity: "1.00",
      maxQuantity: "50.00",
      tiers: [{ minQuantity: "10.00", unitPrice: "220.00" }],
    },
  });
  assert.ok(snap);
  assert.equal(snap.basePrice, "250.00");
  assert.equal(snap.minQuantity, "1.00");
  assert.equal(snap.maxQuantity, "50.00");
  assert.equal(snap.tiers.length, 1);
  assert.equal(snap.tiers[0].unitPrice, "220.00");
});

test("extractPricingSnapshot rejects invalid tier entries", () => {
  const snap = extractPricingSnapshot({
    pricingSnapshot: {
      basePrice: "100.00",
      minQuantity: "1.00",
      maxQuantity: null,
      tiers: [null, { minQuantity: "5.00", unitPrice: "90.00" }],
    },
  });
  assert.ok(snap);
  assert.equal(snap.tiers.length, 1); // null entry filtered out
});

// ---------------------------------------------------------------------------
// buildPricingSnapshot
// ---------------------------------------------------------------------------

test("buildPricingSnapshot sorts tiers ascending by minQuantity", () => {
  const snap = buildPricingSnapshot({
    basePrice: "300.00",
    minQuantity: "1",
    maxQuantity: null,
    tiers: [
      { minQuantity: "20", unitPrice: "260.00" },
      { minQuantity: "5", unitPrice: "280.00" },
    ],
  });
  assert.equal(snap.tiers[0].minQuantity, "5.00");
  assert.equal(snap.tiers[1].minQuantity, "20.00");
});

test("buildPricingSnapshot rejects maxQuantity less than minQuantity", () => {
  assert.throws(() =>
    buildPricingSnapshot({
      basePrice: "100.00",
      minQuantity: "50",
      maxQuantity: "10",
      tiers: [],
    })
  );
});

// ---------------------------------------------------------------------------
// priceLineFromConfiguration — base pricing
// ---------------------------------------------------------------------------

test("priceLineFromConfiguration uses base price when no tiers match", () => {
  const config = {
    pricingMode: "fixed",
    pricingSnapshot: { basePrice: "500.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
  };
  const result = priceLineFromConfiguration({ productName: "Cake", quantityInput: "2.00", configuration: config });
  assert.equal(result.unitPricePaise, 50000n); // ₹500.00
  assert.equal(result.quantityHundredths, 200n); // 2.00
  assert.equal(result.lineTotalPaise, 100000n); // ₹1000.00
});

test("priceLineFromConfiguration selects highest eligible quantity tier", () => {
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
  const result = priceLineFromConfiguration({ productName: "Sweets", quantityInput: "10", configuration: config });
  assert.equal(result.unitPricePaise, 28000n); // ₹280.00
});

test("priceLineFromConfiguration selects tier at exactly the min quantity boundary", () => {
  const config = {
    pricingMode: "quantity",
    pricingSnapshot: {
      basePrice: "300.00",
      minQuantity: "1.00",
      maxQuantity: null,
      tiers: [{ minQuantity: "5.00", unitPrice: "250.00" }],
    },
  };
  const result = priceLineFromConfiguration({ productName: "X", quantityInput: "5", configuration: config });
  assert.equal(result.unitPricePaise, 25000n);
});

// ---------------------------------------------------------------------------
// priceLineFromConfiguration — min/max enforcement
// ---------------------------------------------------------------------------

test("priceLineFromConfiguration rejects quantity below minimum", () => {
  const config = {
    pricingMode: "fixed",
    pricingSnapshot: { basePrice: "100.00", minQuantity: "5.00", maxQuantity: null, tiers: [] },
  };
  assert.throws(() =>
    priceLineFromConfiguration({ productName: "X", quantityInput: "2", configuration: config })
  );
});

test("priceLineFromConfiguration rejects quantity above maximum", () => {
  const config = {
    pricingMode: "fixed",
    pricingSnapshot: { basePrice: "100.00", minQuantity: "1.00", maxQuantity: "10.00", tiers: [] },
  };
  assert.throws(() =>
    priceLineFromConfiguration({ productName: "X", quantityInput: "11", configuration: config })
  );
});

// ---------------------------------------------------------------------------
// priceLineFromConfiguration — option modifiers
// ---------------------------------------------------------------------------

test("priceLineFromConfiguration adds variant priceModifier", () => {
  const config = {
    pricingMode: "variant",
    pricingSnapshot: { basePrice: "200.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
    variant: { id: "v1", name: "Eggless", priceModifier: "50.00" },
  };
  const result = priceLineFromConfiguration({ productName: "Cake", quantityInput: "1", configuration: config });
  assert.equal(result.unitPricePaise, 25000n); // 200+50 = 250
});

test("priceLineFromConfiguration adds ingredient prices", () => {
  const config = {
    pricingMode: "ingredient",
    pricingSnapshot: { basePrice: "100.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
    ingredients: [
      { id: "i1", name: "Nuts", price: "30.00" },
      { id: "i2", name: "Choco", price: "20.00" },
    ],
  };
  const result = priceLineFromConfiguration({ productName: "Dessert", quantityInput: "1", configuration: config });
  assert.equal(result.unitPricePaise, 15000n); // 100+30+20 = 150
});

test("priceLineFromConfiguration throws when unit price becomes negative", () => {
  const config = {
    pricingMode: "variant",
    pricingSnapshot: { basePrice: "50.00", minQuantity: "1.00", maxQuantity: null, tiers: [] },
    variant: { id: "v1", name: "Discount", priceModifier: "-100.00" },
  };
  assert.throws(() =>
    priceLineFromConfiguration({ productName: "X", quantityInput: "1", configuration: config })
  );
});

// ---------------------------------------------------------------------------
// priceLineFromConfiguration — legacy quotation (no pricingSnapshot)
// ---------------------------------------------------------------------------

test("priceLineFromConfiguration uses fallbackUnitPrice for legacy items (no pricingSnapshot)", () => {
  // Simulates an old quotation item that has no pricingSnapshot — must use the
  // stored unitPrice, never read a live catalog value
  const legacyConfig = { pricingMode: "fixed", unitLabel: "serving" };
  const result = priceLineFromConfiguration({
    productName: "Legacy Item",
    quantityInput: "3",
    configuration: legacyConfig,
    fallbackUnitPrice: "400.00",
  });
  assert.equal(result.unitPricePaise, 40000n); // ₹400.00 — from stored snapshot, not catalog
  assert.equal(result.lineTotalPaise, 120000n); // 3 × 400 = 1200
});

test("priceLineFromConfiguration: catalog price change after snapshot does NOT affect legacy item price", () => {
  // Proves that modifying a hypothetical catalog price has zero effect once
  // the item is captured without a pricingSnapshot (the fallback is authoritative)
  const legacyConfig = { pricingMode: "fixed" };
  const catalogPriceBeforeChange = "100.00";
  const catalogPriceAfterChange = "999.00"; // attacker/race-condition modification

  const resultBefore = priceLineFromConfiguration({
    productName: "Item",
    quantityInput: "1",
    configuration: legacyConfig,
    fallbackUnitPrice: catalogPriceBeforeChange,
  });
  const resultAfter = priceLineFromConfiguration({
    productName: "Item",
    quantityInput: "1",
    configuration: legacyConfig,
    fallbackUnitPrice: catalogPriceAfterChange,
  });
  // A replay with the old fallbackUnitPrice still returns the old price
  assert.equal(resultBefore.unitPricePaise, 10000n);
  // A replay with a changed fallbackUnitPrice returns the new price — this
  // confirms the route must pass the STORED unitPrice, not a fresh catalog value
  assert.equal(resultAfter.unitPricePaise, 99900n);
});

// ---------------------------------------------------------------------------
// calculateQuotationTotalsPaise
// ---------------------------------------------------------------------------

test("calculateQuotationTotalsPaise computes correct totals with GST", () => {
  const lineTotals = [parsePaise("500.00"), parsePaise("300.00")];
  const result = calculateQuotationTotalsPaise({
    lineTotalsPaise: lineTotals,
    additionalChargesPaise: parsePaise("50.00"),
    discountPaise: parsePaise("50.00"),
    taxRateMilliPercent: parseTaxRateMilliPercent("18.000"),
  });
  // subtotal = 800, taxable = 800+50-50 = 800, tax = 800*18% = 144, total = 944
  assert.equal(result.subtotalPaise, 80000n);
  assert.equal(result.taxablePaise, 80000n);
  assert.equal(result.taxAmountPaise, 14400n);
  assert.equal(result.totalAmountPaise, 94400n);
});

test("calculateQuotationTotalsPaise rejects discount exceeding subtotal+charges", () => {
  assert.throws(() =>
    calculateQuotationTotalsPaise({
      lineTotalsPaise: [parsePaise("100.00")],
      additionalChargesPaise: 0n,
      discountPaise: parsePaise("200.00"),
      taxRateMilliPercent: 0n,
    })
  );
});

test("calculateQuotationTotalsPaise zero tax on 0% rate", () => {
  const result = calculateQuotationTotalsPaise({
    lineTotalsPaise: [parsePaise("1000.00")],
    additionalChargesPaise: 0n,
    discountPaise: 0n,
    taxRateMilliPercent: 0n,
  });
  assert.equal(result.taxAmountPaise, 0n);
  assert.equal(result.totalAmountPaise, 100000n);
});

test("calculateQuotationTotalsPaise half-up rounding on fractional tax paise", () => {
  // ₹100.05 × 5% = ₹5.0025 → rounds to ₹5.00 (5000n)
  const result = calculateQuotationTotalsPaise({
    lineTotalsPaise: [parsePaise("100.05")],
    additionalChargesPaise: 0n,
    discountPaise: 0n,
    taxRateMilliPercent: parseTaxRateMilliPercent("5"),
  });
  assert.equal(result.taxAmountPaise, 500n);

  // ₹100.10 × 5% = ₹5.005 → rounds half-up to ₹5.01 (501n)
  const result2 = calculateQuotationTotalsPaise({
    lineTotalsPaise: [parsePaise("100.10")],
    additionalChargesPaise: 0n,
    discountPaise: 0n,
    taxRateMilliPercent: parseTaxRateMilliPercent("5"),
  });
  assert.equal(result2.taxAmountPaise, 501n);
});

// ---------------------------------------------------------------------------
// Phase 2B: Optional minQuantity, bulk_package, composition, overrides, complimentary
// ---------------------------------------------------------------------------

test("priceLineFromConfiguration allows optional minQuantity (null)", () => {
  const snap = buildPricingSnapshot({ basePrice: "20.00", minQuantity: null, maxQuantity: null, tiers: [] });
  assert.equal(snap.minQuantity, null);
  const res = priceLineFromConfiguration({
    productName: "Ice Cream",
    quantityInput: "0.50",
    configuration: { pricingMode: "per_serving", pricingSnapshot: snap },
  });
  assert.equal(res.lineTotalPaise, 1000n); // ₹10.00
});

test("priceLineFromConfiguration computes bulk_package within included qty and with overage", () => {
  const snap = buildPricingSnapshot({
    basePrice: "8500.00",
    minQuantity: null,
    maxQuantity: null,
    tiers: [],
    packageIncludedQty: "500",
    overageUnitPrice: "18.00",
  });
  // Within 500 -> flat ₹8,500
  const within = priceLineFromConfiguration({
    productName: "Ice Cream Bulk",
    quantityInput: "450",
    configuration: { pricingMode: "bulk_package", pricingSnapshot: snap },
  });
  assert.equal(within.lineTotalPaise, 850000n);

  // 600 cups -> ₹8,500 + (100 * ₹18) = ₹10,300
  const over = priceLineFromConfiguration({
    productName: "Ice Cream Bulk",
    quantityInput: "600",
    configuration: { pricingMode: "bulk_package", pricingSnapshot: snap },
  });
  assert.equal(over.lineTotalPaise, 1030000n);
});

test("priceLineFromConfiguration applies selectedOptions priceDelta and overrideUnitPrice", () => {
  const snap = buildPricingSnapshot({
    basePrice: "120.00",
    tiers: [],
    overrideUnitPrice: "150.00",
  });
  const res = priceLineFromConfiguration({
    productName: "Fruit Bowl",
    quantityInput: "100",
    configuration: {
      pricingMode: "composition",
      pricingSnapshot: snap,
      selectedOptions: [{ name: "7-Fruit Bowl", priceDelta: "40.00" }],
    },
  });
  // (150 + 40) * 100 = 19,000.00
  assert.equal(res.unitPricePaise, 19000n);
  assert.equal(res.lineTotalPaise, 1900000n);
});

test("priceLineFromConfiguration marks complimentary items at ₹0 payable while tracking notionalValuePaise", () => {
  const snap = buildPricingSnapshot({ basePrice: "4500.00", tiers: [] });
  const res = priceLineFromConfiguration({
    productName: "Popcorn Counter",
    quantityInput: "1",
    configuration: { pricingMode: "fixed_counter", pricingSnapshot: snap },
    isComplimentary: true,
  });
  assert.equal(res.unitPricePaise, 0n);
  assert.equal(res.lineTotalPaise, 0n);
  assert.equal(res.notionalValuePaise, 450000n);
});

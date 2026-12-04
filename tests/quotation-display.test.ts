import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCustomerItemTitle,
  hasExplicitPriceOverride,
  sanitizeCustomerProductName,
  sanitizeItemDescriptionForFlavour,
} from "../src/lib/quotation-display";

test("hasExplicitPriceOverride detects overrideUnitPrice in pricingSnapshot", () => {
  assert.equal(hasExplicitPriceOverride({ pricingSnapshot: { basePrice: "700.00", overrideUnitPrice: "650.00" } }), true);
  assert.equal(hasExplicitPriceOverride({ pricingSnapshot: { basePrice: "700.00", overrideUnitPrice: null } }), false);
  assert.equal(hasExplicitPriceOverride({}, "Negotiated bulk rate"), true);
});

test("sanitizeCustomerProductName strips catalogue price tag only when overridden", () => {
  const overridden = { pricingSnapshot: { basePrice: "700.00", overrideUnitPrice: "650.00" } };
  const catalog = { pricingSnapshot: { basePrice: "700.00", overrideUnitPrice: null } };

  assert.equal(sanitizeCustomerProductName("Dairy Day — Popular (₹700)", overridden), "Dairy Day — Popular");
  assert.equal(sanitizeCustomerProductName("Dairy Day — Royal Dry Fruit (₹1,040)", overridden), "Dairy Day — Royal Dry Fruit");
  assert.equal(sanitizeCustomerProductName("Dairy Day — Popular (₹700)", catalog), "Dairy Day — Popular (₹700)");
});

test("sanitizeItemDescriptionForFlavour removes unselected flavour lists while preserving useful descriptions", () => {
  assert.equal(
    sanitizeItemDescriptionForFlavour({
      description: "Butterscotch, Mango, Tutti Frutti, Vanilla Choco Chips",
      selectedFlavourName: "Butterscotch",
      allProductFlavourNames: ["Butterscotch", "Mango", "Tutti Frutti", "Vanilla Choco Chips"],
    }),
    null,
  );

  assert.equal(
    sanitizeItemDescriptionForFlavour({
      description: "Fresh Fruit Juice — Watermelon, Pineapple, Muskmelon, Grapes",
      selectedFlavourName: "Watermelon",
      allProductFlavourNames: ["Watermelon", "Pineapple", "Muskmelon", "Grapes"],
    }),
    "Fresh Fruit Juice",
  );

  assert.equal(
    sanitizeItemDescriptionForFlavour({
      description: "5 Local Fruits",
      selectedFlavourName: "Standard",
      allProductFlavourNames: [],
    }),
    "5 Local Fruits",
  );
});

test("formatCustomerItemTitle appends selected flavour and hides overridden catalogue tag", () => {
  const cfg = {
    pricingSnapshot: { basePrice: "700.00", overrideUnitPrice: "650.00" },
    flavour: { id: "1", name: "Butterscotch" },
  };
  assert.equal(formatCustomerItemTitle("Dairy Day — Popular (₹700)", cfg), "Dairy Day — Popular — Butterscotch");
});

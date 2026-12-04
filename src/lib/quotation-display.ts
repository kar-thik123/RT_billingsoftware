function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asName(value: unknown): string | null {
  const rec = asRecord(value);
  return rec && typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : null;
}

/**
 * Returns true when an explicit rate override was applied on the quotation item
 * (via pricingSnapshot.overrideUnitPrice or priceOverrideReason).
 */
export function hasExplicitPriceOverride(
  configuration: unknown,
  priceOverrideReason?: string | null,
): boolean {
  if (typeof priceOverrideReason === "string" && priceOverrideReason.trim().length > 0) {
    return true;
  }
  const cfg = asRecord(configuration);
  const snapshot = asRecord(cfg?.pricingSnapshot);
  if (!snapshot) return false;
  return snapshot.overrideUnitPrice !== undefined && snapshot.overrideUnitPrice !== null && String(snapshot.overrideUnitPrice).trim() !== "";
}

/**
 * Strips trailing catalogue price tags such as " (₹700)" or " (₹1,040)"
 * from a product name when an explicit custom rate override is active,
 * ensuring customers never see the reference catalogue price.
 */
export function sanitizeCustomerProductName(
  productName: string,
  configuration: unknown,
  priceOverrideReason?: string | null,
): string {
  const trimmed = productName.trim();
  if (!hasExplicitPriceOverride(configuration, priceOverrideReason)) {
    return trimmed;
  }
  return trimmed.replace(/\s*\(\s*₹\s*[\d,]+(?:\.\d+)?\s*\)\s*$/u, "").trim();
}

/**
 * Removes generic multi-flavour lists from productDescription when a specific
 * flavour has been selected, while preserving meaningful non-flavour descriptions.
 */
export function sanitizeItemDescriptionForFlavour(params: {
  description?: string | null;
  selectedFlavourName?: string | null;
  allProductFlavourNames?: string[];
}): string | null {
  const desc = typeof params.description === "string" ? params.description.trim() : "";
  if (!desc) return null;
  const selected = typeof params.selectedFlavourName === "string" ? params.selectedFlavourName.trim() : "";
  if (!selected) return desc;

  const allFlavours = (params.allProductFlavourNames ?? [])
    .map((f) => f.trim())
    .filter(Boolean);
  const unselected = allFlavours.filter((f) => f.toLowerCase() !== selected.toLowerCase());
  const descLower = desc.toLowerCase();
  const containsUnselected = unselected.some((f) => descLower.includes(f.toLowerCase()));

  if (!containsUnselected) {
    return desc;
  }

  // If formatted like "Fresh Fruit Juice — Watermelon, Pineapple, ...", keep only the prefix.
  const dashSplit = desc.split(/\s+—\s+/);
  if (dashSplit.length > 1) {
    const prefix = dashSplit[0].trim();
    const prefixLower = prefix.toLowerCase();
    const prefixHasUnselected = unselected.some((f) => prefixLower.includes(f.toLowerCase()));
    if (prefix && !prefixHasUnselected) {
      return prefix;
    }
  }

  return null;
}

export function getSelectedTraits(configuration: unknown): {
  brand: string | null;
  variant: string | null;
  flavour: string | null;
} {
  const cfg = asRecord(configuration);
  return {
    brand: asName(cfg?.brand),
    variant: asName(cfg?.variant),
    flavour: asName(cfg?.flavour),
  };
}

/**
 * Formats a customer-safe item title with selected brand/variant/flavour
 * (e.g. "Dairy Day — Popular · Butterscotch") and strips catalogue price tags
 * when a custom override is active.
 */
export function formatCustomerItemTitle(
  productName: string,
  configuration: unknown,
  priceOverrideReason?: string | null,
): string {
  const cleanName = sanitizeCustomerProductName(productName, configuration, priceOverrideReason);
  const { brand, variant, flavour } = getSelectedTraits(configuration);
  const suffixParts = [brand, variant, flavour].filter((v): v is string => Boolean(v));
  const cleanLower = cleanName.toLowerCase();
  const uniqueSuffix = suffixParts.filter((part) => !cleanLower.includes(part.toLowerCase()));
  return uniqueSuffix.length > 0 ? `${cleanName} — ${uniqueSuffix.join(" · ")}` : cleanName;
}

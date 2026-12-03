import {
  MAX_NUMERIC_12_2_PAISE,
  MAX_QUANTITY_HUNDREDTHS,
  calculateLineTotalPaise,
  calculateTaxPaise,
  formatPaiseToDecimal,
  formatQuantityHundredths,
  parsePaise,
  parseQuantityHundredths,
} from "@/lib/money";

export type QuantityTierSnapshot = {
  minQuantity: string;
  unitPrice: string;
};

export type PricingSnapshot = {
  basePrice: string;
  minQuantity: string | null;
  maxQuantity: string | null;
  tiers: QuantityTierSnapshot[];
  packageIncludedQty?: string | null;
  overageUnitPrice?: string | null;
  overrideUnitPrice?: string | null;
};

export type OptionModifier = {
  id?: unknown;
  name?: unknown;
  priceModifier?: unknown;
  price?: unknown;
  priceDelta?: unknown;
};

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function extractPricingSnapshot(configuration: Record<string, unknown>): PricingSnapshot | null {
  const raw = configuration.pricingSnapshot;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.basePrice !== "string" && typeof obj.basePrice !== "number") return null;
  const tiers: QuantityTierSnapshot[] = Array.isArray(obj.tiers)
    ? obj.tiers.flatMap((t) => {
        if (!t || typeof t !== "object" || Array.isArray(t)) return [];
        const entry = t as Record<string, unknown>;
        if (entry.minQuantity === undefined || entry.unitPrice === undefined) return [];
        return [{
          minQuantity: formatQuantityHundredths(parseQuantityHundredths(entry.minQuantity, "Tier minimum quantity")),
          unitPrice: formatPaiseToDecimal(parsePaise(entry.unitPrice, "Tier unit price")),
        }];
      })
    : [];

  return {
    basePrice: formatPaiseToDecimal(parsePaise(obj.basePrice, "Base price")),
    minQuantity: obj.minQuantity != null && String(obj.minQuantity).trim() !== ""
      ? formatQuantityHundredths(parseQuantityHundredths(obj.minQuantity, "Minimum quantity"))
      : null,
    maxQuantity: obj.maxQuantity != null && String(obj.maxQuantity).trim() !== ""
      ? formatQuantityHundredths(parseQuantityHundredths(obj.maxQuantity, "Maximum quantity"))
      : null,
    tiers,
    packageIncludedQty: obj.packageIncludedQty != null && String(obj.packageIncludedQty).trim() !== ""
      ? formatQuantityHundredths(parseQuantityHundredths(obj.packageIncludedQty, "Package included quantity"))
      : null,
    overageUnitPrice: obj.overageUnitPrice != null && String(obj.overageUnitPrice).trim() !== ""
      ? formatPaiseToDecimal(parsePaise(obj.overageUnitPrice, "Overage unit price"))
      : null,
    overrideUnitPrice: obj.overrideUnitPrice != null && String(obj.overrideUnitPrice).trim() !== ""
      ? formatPaiseToDecimal(parsePaise(obj.overrideUnitPrice, "Override unit price"))
      : null,
  };
}

export function buildPricingSnapshot(params: {
  basePrice: unknown;
  minQuantity?: unknown;
  maxQuantity?: unknown;
  tiers: Array<{ minQuantity?: unknown; unitPrice?: unknown }>;
  packageIncludedQty?: unknown;
  overageUnitPrice?: unknown;
  overrideUnitPrice?: unknown;
}): PricingSnapshot {
  const hasMin = params.minQuantity != null && String(params.minQuantity).trim() !== "";
  const minQty = hasMin ? parseQuantityHundredths(params.minQuantity, "Minimum quantity") : null;
  const hasMax = params.maxQuantity != null && String(params.maxQuantity).trim() !== "";
  const maxQty = hasMax
    ? parseQuantityHundredths(params.maxQuantity, "Maximum quantity", { minHundredths: minQty ?? 1n })
    : null;
  const hasPkgQty = params.packageIncludedQty != null && String(params.packageIncludedQty).trim() !== "";
  const pkgQty = hasPkgQty ? parseQuantityHundredths(params.packageIncludedQty, "Package included quantity") : null;
  const hasOverage = params.overageUnitPrice != null && String(params.overageUnitPrice).trim() !== "";
  const overagePaise = hasOverage ? parsePaise(params.overageUnitPrice, "Overage unit price") : null;
  const hasOverride = params.overrideUnitPrice != null && String(params.overrideUnitPrice).trim() !== "";
  const overridePaise = hasOverride ? parsePaise(params.overrideUnitPrice, "Override unit price") : null;

  const normalizedTiers = params.tiers
    .map((tier) => ({
      minHundredths: parseQuantityHundredths(tier.minQuantity, "Tier minimum quantity"),
      unitPricePaise: parsePaise(tier.unitPrice, "Tier unit price"),
    }))
    .sort((a, b) => (a.minHundredths < b.minHundredths ? -1 : a.minHundredths > b.minHundredths ? 1 : 0))
    .map((tier) => ({
      minQuantity: formatQuantityHundredths(tier.minHundredths),
      unitPrice: formatPaiseToDecimal(tier.unitPricePaise),
    }));

  return {
    basePrice: formatPaiseToDecimal(parsePaise(params.basePrice, "Base price")),
    minQuantity: minQty !== null ? formatQuantityHundredths(minQty) : null,
    maxQuantity: maxQty !== null ? formatQuantityHundredths(maxQty) : null,
    tiers: normalizedTiers,
    ...(pkgQty !== null ? { packageIncludedQty: formatQuantityHundredths(pkgQty) } : {}),
    ...(overagePaise !== null ? { overageUnitPrice: formatPaiseToDecimal(overagePaise) } : {}),
    ...(overridePaise !== null ? { overrideUnitPrice: formatPaiseToDecimal(overridePaise) } : {}),
  };
}

export function priceLineFromConfiguration(params: {
  productName: string;
  quantityInput: unknown;
  configuration: Record<string, unknown>;
  fallbackUnitPrice?: unknown;
  isComplimentary?: boolean;
}): {
  quantityHundredths: bigint;
  unitPricePaise: bigint;
  lineTotalPaise: bigint;
  notionalValuePaise: bigint;
  updatedConfiguration: Record<string, unknown>;
} {
  const { productName, quantityInput, configuration, fallbackUnitPrice } = params;
  const isComplimentary = params.isComplimentary ?? configuration.isComplimentary === true;
  const snapshot = extractPricingSnapshot(configuration);

  const minHundredths = snapshot?.minQuantity
    ? parseQuantityHundredths(snapshot.minQuantity, `Minimum quantity for ${productName}`)
    : 1n;
  const maxHundredths = snapshot?.maxQuantity
    ? parseQuantityHundredths(snapshot.maxQuantity, `Maximum quantity for ${productName}`)
    : MAX_QUANTITY_HUNDREDTHS;

  const quantityHundredths = parseQuantityHundredths(quantityInput, `Quantity for ${productName}`, {
    minHundredths,
    maxHundredths,
  });

  if (!snapshot) {
    // Legacy quotation item without pricingSnapshot: preserve snapshotted unitPrice, never read mutable catalog.
    const unitPricePaise = parsePaise(fallbackUnitPrice, `Unit price for ${productName}`);
    const rawLineTotal = calculateLineTotalPaise(quantityHundredths, unitPricePaise);
    return {
      quantityHundredths,
      unitPricePaise: isComplimentary ? 0n : unitPricePaise,
      lineTotalPaise: isComplimentary ? 0n : rawLineTotal,
      notionalValuePaise: rawLineTotal,
      updatedConfiguration: configuration,
    };
  }

  const pricingMode = typeof configuration.pricingMode === "string" ? configuration.pricingMode : "fixed";
  let unitPricePaise = snapshot.overrideUnitPrice != null
    ? parsePaise(snapshot.overrideUnitPrice, `Override unit price for ${productName}`)
    : parsePaise(snapshot.basePrice, `Base price for ${productName}`);

  const nextConfiguration: Record<string, unknown> = { ...configuration };

  if (
    snapshot.overrideUnitPrice == null &&
    (pricingMode === "quantity" || pricingMode === "tier_quantity") &&
    snapshot.tiers.length > 0
  ) {
    const eligible = snapshot.tiers
      .map((t) => ({
        minHundredths: parseQuantityHundredths(t.minQuantity, "Tier minimum quantity"),
        unitPricePaise: parsePaise(t.unitPrice, `Tier price for ${productName}`),
        raw: t,
      }))
      .filter((t) => t.minHundredths <= quantityHundredths)
      .sort((a, b) => (a.minHundredths < b.minHundredths ? -1 : a.minHundredths > b.minHundredths ? 1 : 0));

    const selectedTier = eligible.at(-1);
    if (selectedTier) {
      unitPricePaise = selectedTier.unitPricePaise;
      nextConfiguration.quantityTier = {
        minQuantity: selectedTier.raw.minQuantity,
        unitPrice: selectedTier.raw.unitPrice,
      };
    } else {
      delete nextConfiguration.quantityTier;
    }
  }

  for (const key of ["variant", "brand", "flavour"] as const) {
    const opt = asObject(configuration[key]);
    if (opt.priceModifier !== undefined && opt.priceModifier !== null) {
      unitPricePaise += parsePaise(opt.priceModifier, `${key} modifier for ${productName}`, {
        minPaise: -MAX_NUMERIC_12_2_PAISE,
      });
    }
  }

  if (Array.isArray(configuration.ingredients)) {
    for (const rawIng of configuration.ingredients) {
      const ing = asObject(rawIng);
      if (ing.price !== undefined && ing.price !== null) {
        unitPricePaise += parsePaise(ing.price, `Ingredient price for ${productName}`);
      }
    }
  }

  if (Array.isArray(configuration.selectedOptions)) {
    for (const rawOpt of configuration.selectedOptions) {
      const opt = asObject(rawOpt);
      if (opt.priceDelta !== undefined && opt.priceDelta !== null) {
        unitPricePaise += parsePaise(opt.priceDelta, `Option price for ${productName}`, {
          minPaise: -MAX_NUMERIC_12_2_PAISE,
        });
      }
    }
  }

  if (unitPricePaise < 0n) {
    throw new Error(`The configured unit price for ${productName} cannot be negative`);
  }

  let notionalValuePaise: bigint;
  if (pricingMode === "bulk_package") {
    const includedHundredths = snapshot.packageIncludedQty
      ? parseQuantityHundredths(snapshot.packageIncludedQty, `Package included quantity for ${productName}`)
      : quantityHundredths;
    const overagePaise = snapshot.overageUnitPrice
      ? parsePaise(snapshot.overageUnitPrice, `Overage unit price for ${productName}`)
      : 0n;
    const extraHundredths = quantityHundredths > includedHundredths ? quantityHundredths - includedHundredths : 0n;
    notionalValuePaise = unitPricePaise + (extraHundredths > 0n ? calculateLineTotalPaise(extraHundredths, overagePaise) : 0n);
  } else {
    notionalValuePaise = calculateLineTotalPaise(quantityHundredths, unitPricePaise);
  }

  if (isComplimentary) {
    nextConfiguration.isComplimentary = true;
    nextConfiguration.notionalValue = formatPaiseToDecimal(notionalValuePaise);
  }

  return {
    quantityHundredths,
    unitPricePaise: isComplimentary ? 0n : unitPricePaise,
    lineTotalPaise: isComplimentary ? 0n : notionalValuePaise,
    notionalValuePaise,
    updatedConfiguration: nextConfiguration,
  };
}

export function calculateQuotationTotalsPaise(params: {
  lineTotalsPaise: bigint[];
  transportChargePaise?: bigint;
  additionalChargesPaise: bigint;
  discountPaise: bigint;
  taxRateMilliPercent: bigint;
}): {
  subtotalPaise: bigint;
  transportChargePaise: bigint;
  taxablePaise: bigint;
  taxAmountPaise: bigint;
  totalAmountPaise: bigint;
} {
  const subtotalPaise = params.lineTotalsPaise.reduce((sum, val) => sum + val, 0n);
  const transportChargePaise = params.transportChargePaise ?? 0n;
  if (params.discountPaise > subtotalPaise + transportChargePaise + params.additionalChargesPaise) {
    throw new Error("Discount cannot exceed the quotation subtotal and charges");
  }
  const taxablePaise = subtotalPaise + transportChargePaise + params.additionalChargesPaise - params.discountPaise;
  const taxAmountPaise = calculateTaxPaise(taxablePaise, params.taxRateMilliPercent);
  const totalAmountPaise = taxablePaise + taxAmountPaise;
  return { subtotalPaise, transportChargePaise, taxablePaise, taxAmountPaise, totalAmountPaise };
}

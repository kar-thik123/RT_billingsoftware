(()=>{"use strict";(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/lib/pricing.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildPricingSnapshot",
    ()=>buildPricingSnapshot,
    "calculateQuotationTotalsPaise",
    ()=>calculateQuotationTotalsPaise,
    "extractPricingSnapshot",
    ()=>extractPricingSnapshot,
    "priceLineFromConfiguration",
    ()=>priceLineFromConfiguration
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/money.ts [app-client] (ecmascript)");
;
function asObject(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function extractPricingSnapshot(configuration) {
    const raw = configuration.pricingSnapshot;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const obj = raw;
    if (typeof obj.basePrice !== "string" && typeof obj.basePrice !== "number") return null;
    const tiers = Array.isArray(obj.tiers) ? obj.tiers.flatMap((t)=>{
        if (!t || typeof t !== "object" || Array.isArray(t)) return [];
        const entry = t;
        if (entry.minQuantity === undefined || entry.unitPrice === undefined) return [];
        return [
            {
                minQuantity: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(entry.minQuantity, "Tier minimum quantity")),
                unitPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(entry.unitPrice, "Tier unit price"))
            }
        ];
    }) : [];
    return {
        basePrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(obj.basePrice, "Base price")),
        minQuantity: obj.minQuantity != null && String(obj.minQuantity).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(obj.minQuantity, "Minimum quantity")) : null,
        maxQuantity: obj.maxQuantity != null && String(obj.maxQuantity).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(obj.maxQuantity, "Maximum quantity")) : null,
        tiers,
        packageIncludedQty: obj.packageIncludedQty != null && String(obj.packageIncludedQty).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(obj.packageIncludedQty, "Package included quantity")) : null,
        overageUnitPrice: obj.overageUnitPrice != null && String(obj.overageUnitPrice).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(obj.overageUnitPrice, "Overage unit price")) : null,
        overrideUnitPrice: obj.overrideUnitPrice != null && String(obj.overrideUnitPrice).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(obj.overrideUnitPrice, "Override unit price")) : null
    };
}
function buildPricingSnapshot(params) {
    const hasMin = params.minQuantity != null && String(params.minQuantity).trim() !== "";
    const minQty = hasMin ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(params.minQuantity, "Minimum quantity") : null;
    const hasMax = params.maxQuantity != null && String(params.maxQuantity).trim() !== "";
    const maxQty = hasMax ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(params.maxQuantity, "Maximum quantity", {
        minHundredths: minQty ?? 1n
    }) : null;
    const hasPkgQty = params.packageIncludedQty != null && String(params.packageIncludedQty).trim() !== "";
    const pkgQty = hasPkgQty ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(params.packageIncludedQty, "Package included quantity") : null;
    const hasOverage = params.overageUnitPrice != null && String(params.overageUnitPrice).trim() !== "";
    const overagePaise = hasOverage ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(params.overageUnitPrice, "Overage unit price") : null;
    const hasOverride = params.overrideUnitPrice != null && String(params.overrideUnitPrice).trim() !== "";
    const overridePaise = hasOverride ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(params.overrideUnitPrice, "Override unit price") : null;
    const normalizedTiers = params.tiers.map((tier)=>({
            minHundredths: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(tier.minQuantity, "Tier minimum quantity"),
            unitPricePaise: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(tier.unitPrice, "Tier unit price")
        })).sort((a, b)=>a.minHundredths < b.minHundredths ? -1 : a.minHundredths > b.minHundredths ? 1 : 0).map((tier)=>({
            minQuantity: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])(tier.minHundredths),
            unitPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(tier.unitPricePaise)
        }));
    return {
        basePrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(params.basePrice, "Base price")),
        minQuantity: minQty !== null ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])(minQty) : null,
        maxQuantity: maxQty !== null ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])(maxQty) : null,
        tiers: normalizedTiers,
        ...pkgQty !== null ? {
            packageIncludedQty: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatQuantityHundredths"])(pkgQty)
        } : {},
        ...overagePaise !== null ? {
            overageUnitPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(overagePaise)
        } : {},
        ...overridePaise !== null ? {
            overrideUnitPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(overridePaise)
        } : {}
    };
}
function priceLineFromConfiguration(params) {
    const { productName, quantityInput, configuration, fallbackUnitPrice } = params;
    const isComplimentary = params.isComplimentary ?? configuration.isComplimentary === true;
    const snapshot = extractPricingSnapshot(configuration);
    const minHundredths = snapshot?.minQuantity ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(snapshot.minQuantity, `Minimum quantity for ${productName}`) : 1n;
    const maxHundredths = snapshot?.maxQuantity ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(snapshot.maxQuantity, `Maximum quantity for ${productName}`) : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_QUANTITY_HUNDREDTHS"];
    const quantityHundredths = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(quantityInput, `Quantity for ${productName}`, {
        minHundredths,
        maxHundredths
    });
    if (!snapshot) {
        // Legacy quotation item without pricingSnapshot: preserve snapshotted unitPrice, never read mutable catalog.
        const unitPricePaise = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(fallbackUnitPrice, `Unit price for ${productName}`);
        const rawLineTotal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLineTotalPaise"])(quantityHundredths, unitPricePaise);
        return {
            quantityHundredths,
            unitPricePaise: isComplimentary ? 0n : unitPricePaise,
            lineTotalPaise: isComplimentary ? 0n : rawLineTotal,
            notionalValuePaise: rawLineTotal,
            updatedConfiguration: configuration
        };
    }
    const pricingMode = typeof configuration.pricingMode === "string" ? configuration.pricingMode : "fixed";
    let unitPricePaise = snapshot.overrideUnitPrice != null ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(snapshot.overrideUnitPrice, `Override unit price for ${productName}`) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(snapshot.basePrice, `Base price for ${productName}`);
    const nextConfiguration = {
        ...configuration
    };
    if (snapshot.overrideUnitPrice == null && (pricingMode === "quantity" || pricingMode === "tier_quantity") && snapshot.tiers.length > 0) {
        const eligible = snapshot.tiers.map((t)=>({
                minHundredths: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(t.minQuantity, "Tier minimum quantity"),
                unitPricePaise: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(t.unitPrice, `Tier price for ${productName}`),
                raw: t
            })).filter((t)=>t.minHundredths <= quantityHundredths).sort((a, b)=>a.minHundredths < b.minHundredths ? -1 : a.minHundredths > b.minHundredths ? 1 : 0);
        const selectedTier = eligible.at(-1);
        if (selectedTier) {
            unitPricePaise = selectedTier.unitPricePaise;
            nextConfiguration.quantityTier = {
                minQuantity: selectedTier.raw.minQuantity,
                unitPrice: selectedTier.raw.unitPrice
            };
        } else {
            delete nextConfiguration.quantityTier;
        }
    }
    for (const key of [
        "variant",
        "brand",
        "flavour"
    ]){
        const opt = asObject(configuration[key]);
        if (opt.priceModifier !== undefined && opt.priceModifier !== null) {
            unitPricePaise += (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(opt.priceModifier, `${key} modifier for ${productName}`, {
                minPaise: -__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_NUMERIC_12_2_PAISE"]
            });
        }
    }
    if (Array.isArray(configuration.ingredients)) {
        for (const rawIng of configuration.ingredients){
            const ing = asObject(rawIng);
            if (ing.price !== undefined && ing.price !== null) {
                unitPricePaise += (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(ing.price, `Ingredient price for ${productName}`);
            }
        }
    }
    if (Array.isArray(configuration.selectedOptions)) {
        for (const rawOpt of configuration.selectedOptions){
            const opt = asObject(rawOpt);
            if (opt.priceDelta !== undefined && opt.priceDelta !== null) {
                unitPricePaise += (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(opt.priceDelta, `Option price for ${productName}`, {
                    minPaise: -__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_NUMERIC_12_2_PAISE"]
                });
            }
        }
    }
    if (unitPricePaise < 0n) {
        throw new Error(`The configured unit price for ${productName} cannot be negative`);
    }
    let notionalValuePaise;
    if (pricingMode === "bulk_package") {
        const includedHundredths = snapshot.packageIncludedQty ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseQuantityHundredths"])(snapshot.packageIncludedQty, `Package included quantity for ${productName}`) : quantityHundredths;
        const overagePaise = snapshot.overageUnitPrice ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(snapshot.overageUnitPrice, `Overage unit price for ${productName}`) : 0n;
        const extraHundredths = quantityHundredths > includedHundredths ? quantityHundredths - includedHundredths : 0n;
        notionalValuePaise = unitPricePaise + (extraHundredths > 0n ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLineTotalPaise"])(extraHundredths, overagePaise) : 0n);
    } else {
        notionalValuePaise = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateLineTotalPaise"])(quantityHundredths, unitPricePaise);
    }
    if (isComplimentary) {
        nextConfiguration.isComplimentary = true;
        nextConfiguration.notionalValue = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(notionalValuePaise);
    }
    return {
        quantityHundredths,
        unitPricePaise: isComplimentary ? 0n : unitPricePaise,
        lineTotalPaise: isComplimentary ? 0n : notionalValuePaise,
        notionalValuePaise,
        updatedConfiguration: nextConfiguration
    };
}
function calculateQuotationTotalsPaise(params) {
    const subtotalPaise = params.lineTotalsPaise.reduce((sum, val)=>sum + val, 0n);
    const transportChargePaise = params.transportChargePaise ?? 0n;
    if (params.discountPaise > subtotalPaise + transportChargePaise + params.additionalChargesPaise) {
        throw new Error("Discount cannot exceed the quotation subtotal and charges");
    }
    const taxablePaise = subtotalPaise + transportChargePaise + params.additionalChargesPaise - params.discountPaise;
    const taxAmountPaise = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["calculateTaxPaise"])(taxablePaise, params.taxRateMilliPercent);
    const totalAmountPaise = taxablePaise + taxAmountPaise;
    return {
        subtotalPaise,
        transportChargePaise,
        taxablePaise,
        taxAmountPaise,
        totalAmountPaise
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/transport.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TRANSPORT_CATEGORY_LABELS",
    ()=>TRANSPORT_CATEGORY_LABELS,
    "TRANSPORT_EXPENSE_FIELDS",
    ()=>TRANSPORT_EXPENSE_FIELDS,
    "normalizeTransportPayload",
    ()=>normalizeTransportPayload,
    "suggestTransportCategory",
    ()=>suggestTransportCategory
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/money.ts [app-client] (ecmascript)");
;
const TRANSPORT_CATEGORY_LABELS = {
    local: "Local (Coimbatore)",
    outside_coimbatore: "Outside Coimbatore",
    outstation: "Outstation / Long Distance"
};
const TRANSPORT_EXPENSE_FIELDS = [
    {
        key: "vehicle",
        label: "Vehicle / Tempo / Van"
    },
    {
        key: "fuel",
        label: "Fuel"
    },
    {
        key: "toll",
        label: "Toll & Parking"
    },
    {
        key: "driverAllowance",
        label: "Driver Bata / Allowance"
    },
    {
        key: "loadingUnloading",
        label: "Loading & Unloading"
    },
    {
        key: "accommodation",
        label: "Accommodation / Stay"
    },
    {
        key: "other",
        label: "Other Transport Expense"
    }
];
function suggestTransportCategory(params) {
    const opCity = (params.operatingCity || "Coimbatore").trim().toLowerCase();
    const opState = (params.operatingState || "Tamil Nadu").trim().toLowerCase();
    const city = (params.eventCity || "").trim().toLowerCase();
    const district = (params.eventDistrict || "").trim().toLowerCase();
    const state = (params.eventState || "").trim().toLowerCase();
    if (state && opState && state !== opState) {
        return "outstation";
    }
    if (!city && !district) {
        return "local";
    }
    if (city === opCity || !city && district === opCity) {
        return "local";
    }
    if (district && district === opCity) {
        return "outside_coimbatore";
    }
    return "outside_coimbatore";
}
function normalizeTransportPayload(raw, fallbackLocation) {
    const rawCat = typeof raw.transportCategory === "string" ? raw.transportCategory.trim() : "";
    const transportCategory = rawCat === "local" || rawCat === "outside_coimbatore" || rawCat === "outstation" ? rawCat : suggestTransportCategory(fallbackLocation ?? {});
    const transportIncluded = raw.transportIncluded !== undefined ? Boolean(raw.transportIncluded) : transportCategory !== "local";
    const rawExpenses = raw.transportExpenses && typeof raw.transportExpenses === "object" && !Array.isArray(raw.transportExpenses) ? raw.transportExpenses : {};
    const transportExpenses = {};
    let expenseSumPaise = 0n;
    for (const field of TRANSPORT_EXPENSE_FIELDS){
        const val = rawExpenses[field.key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
            const paise = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(val, `Transport ${field.label}`);
            if (paise > 0n) {
                transportExpenses[field.key] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(paise);
                expenseSumPaise += paise;
            }
        }
    }
    let transportChargePaise = 0n;
    if (raw.transportCharge !== undefined && raw.transportCharge !== null && String(raw.transportCharge).trim() !== "") {
        transportChargePaise = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(raw.transportCharge, "Transport charge");
    } else if (transportIncluded && expenseSumPaise > 0n) {
        transportChargePaise = expenseSumPaise;
    }
    if (!transportIncluded && transportChargePaise === 0n && transportCategory === "local") {
        transportChargePaise = 0n;
    }
    const transportInternalCost = raw.transportInternalCost !== undefined && raw.transportInternalCost !== null && String(raw.transportInternalCost).trim() !== "" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parsePaise"])(raw.transportInternalCost, "Transport internal cost")) : expenseSumPaise > 0n ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(expenseSumPaise) : null;
    let transportDistanceKm = null;
    if (raw.transportDistanceKm !== undefined && raw.transportDistanceKm !== null && String(raw.transportDistanceKm).trim() !== "") {
        const km = Number(raw.transportDistanceKm);
        if (!Number.isInteger(km) || km < 0 || km > 50000) {
            throw new Error("Transport distance (km) must be a valid whole number");
        }
        transportDistanceKm = km;
    }
    const transportDescription = typeof raw.transportDescription === "string" && raw.transportDescription.trim() ? raw.transportDescription.trim() : null;
    return {
        transportCategory,
        transportIncluded: transportIncluded || transportChargePaise > 0n,
        transportCharge: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatPaiseToDecimal"])(transportChargePaise),
        transportChargePaise,
        transportInternalCost,
        transportDistanceKm,
        transportDescription,
        transportExpenses
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);})()

//# sourceMappingURL=src_lib_0hn8o9sxwsiin._.js.map
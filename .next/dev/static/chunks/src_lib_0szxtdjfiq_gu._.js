(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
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
"[project]/src/lib/tamil-calendar/converter.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "addDaysIso",
    ()=>addDaysIso,
    "getTamilMonthLength",
    ()=>getTamilMonthLength,
    "getTamilYearIndex",
    ()=>getTamilYearIndex,
    "gregorianToTamil",
    ()=>gregorianToTamil,
    "tamilToGregorian",
    ()=>tamilToGregorian
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/dataset.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/types.ts [app-client] (ecmascript)");
;
;
function parseIsoUtc(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        throw new Error(`Invalid ISO date: ${iso}`);
    }
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
        throw new Error(`Non-existent calendar date: ${iso}`);
    }
    return dt;
}
function diffDaysIso(fromIso, toIso) {
    const a = parseIsoUtc(fromIso).getTime();
    const b = parseIsoUtc(toIso).getTime();
    return Math.round((b - a) / 86_400_000);
}
function addDaysIso(iso, delta) {
    const dt = parseIsoUtc(iso);
    dt.setUTCDate(dt.getUTCDate() + delta);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}
function getTamilYearIndex(solarYearStart) {
    // 1987-04-14 was Prabhava (index 0)
    return ((solarYearStart - 1987) % 60 + 60) % 60;
}
function getTamilMonthLength(solarYearStart, monthIndex) {
    const starts = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][solarYearStart];
    if (!starts) throw new Error(`Tamil calendar coverage unavailable for year ${solarYearStart}`);
    const startIso = starts[monthIndex];
    const nextStartIso = monthIndex < 11 ? starts[monthIndex + 1] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][solarYearStart + 1]?.[0];
    if (!nextStartIso) return 30;
    return diffDaysIso(startIso, nextStartIso);
}
function gregorianToTamil(isoDate) {
    const dt = parseIsoUtc(isoDate);
    const gYear = dt.getUTCFullYear();
    if (gYear < 1950 || gYear > 2051) {
        throw new Error(`Date ${isoDate} is outside supported Tamil calendar range (1950-2050)`);
    }
    // Determine which Tamil solar year (starting Chithirai in April) contains isoDate
    let solarYearStart = gYear;
    const chithiraiStart = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][gYear]?.[0];
    if (!chithiraiStart || isoDate < chithiraiStart) {
        solarYearStart = gYear - 1;
    }
    const starts = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][solarYearStart];
    if (!starts) {
        throw new Error(`Date ${isoDate} is outside supported Tamil calendar range (1950-2050)`);
    }
    let monthIndex = 0;
    for(let i = 11; i >= 0; i -= 1){
        if (isoDate >= starts[i]) {
            monthIndex = i;
            break;
        }
    }
    const monthStartIso = starts[monthIndex];
    const day = diffDaysIso(monthStartIso, isoDate) + 1;
    const monthLength = getTamilMonthLength(solarYearStart, monthIndex);
    const tamilYearIndex = getTamilYearIndex(solarYearStart);
    const yearMeta = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_60_YEARS"][tamilYearIndex];
    const monthMeta = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_MONTHS"][monthIndex];
    const weekdayIndex = dt.getUTCDay();
    const weekdayMeta = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_WEEKDAYS"][weekdayIndex];
    return {
        gregorianDate: isoDate,
        solarYearStart,
        tamilYearIndex,
        tamilYearEn: yearMeta.en,
        tamilYearTa: yearMeta.ta,
        monthIndex,
        monthEn: monthMeta.en,
        monthTa: monthMeta.ta,
        day,
        monthLength,
        weekdayIndex,
        weekdayEn: weekdayMeta.en,
        weekdayTa: weekdayMeta.ta,
        formattedEn: `${monthMeta.en} ${day}, ${yearMeta.en} (${weekdayMeta.en})`,
        formattedTa: `${yearMeta.ta} ${monthMeta.ta} ${day} (${weekdayMeta.ta})`,
        isBoundaryNear: day === 1 || day === monthLength
    };
}
function tamilToGregorian(params) {
    const { monthIndex, day } = params;
    if (monthIndex < 0 || monthIndex > 11) {
        throw new Error("Tamil month index must be between 0 (Chithirai) and 11 (Panguni)");
    }
    if (!Number.isInteger(day) || day < 1 || day > 32) {
        throw new Error(`Invalid Tamil day: ${day}`);
    }
    const refIso = params.referenceGregorianDate && /^\d{4}-\d{2}-\d{2}$/.test(params.referenceGregorianDate) ? params.referenceGregorianDate : new Date().toISOString().slice(0, 10);
    const refYear = Number(refIso.slice(0, 4));
    let chosenSolarYear = null;
    let yearAssumed = false;
    const candidateYears = [];
    if (params.solarYearStart !== undefined) {
        chosenSolarYear = params.solarYearStart;
    } else if (params.tamilYearIndex !== undefined) {
        for(let y = 1950; y <= 2050; y += 1){
            if (getTamilYearIndex(y) === params.tamilYearIndex) {
                candidateYears.push(y);
            }
        }
        if (candidateYears.length === 0) {
            throw new Error("No matching Tamil solar year found in 1950-2050 range");
        }
        chosenSolarYear = candidateYears.reduce((best, curr)=>Math.abs(curr - refYear) < Math.abs(best - refYear) ? curr : best);
    } else {
        // Year omitted: pick the upcoming occurrence >= refIso (or closest in current/next solar year)
        yearAssumed = true;
        for (const y of [
            refYear - 1,
            refYear,
            refYear + 1
        ]){
            const starts = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][y];
            if (!starts) continue;
            const len = getTamilMonthLength(y, monthIndex);
            if (day <= len) {
                const candidateIso = addDaysIso(starts[monthIndex], day - 1);
                candidateYears.push(y);
                if (candidateIso >= refIso && chosenSolarYear === null) {
                    chosenSolarYear = y;
                }
            }
        }
        if (chosenSolarYear === null && candidateYears.length > 0) {
            chosenSolarYear = candidateYears[candidateYears.length - 1];
        }
    }
    if (chosenSolarYear === null || !__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][chosenSolarYear]) {
        throw new Error("Tamil year is outside supported 1950-2050 calendar range");
    }
    const monthLen = getTamilMonthLength(chosenSolarYear, monthIndex);
    if (day > monthLen) {
        const mName = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_MONTHS"][monthIndex].en;
        throw new Error(`${mName} in solar year ${chosenSolarYear} only has ${monthLen} days (got day ${day})`);
    }
    const gregorianDate = addDaysIso(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$dataset$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THIRUKANITHA_MONTH_STARTS"][chosenSolarYear][monthIndex], day - 1);
    const tamilDate = gregorianToTamil(gregorianDate);
    return {
        gregorianDate,
        tamilDate,
        yearAssumed,
        candidateYears
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/tamil-calendar/dataset.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Auto-generated Thirukanitha (Drik Ganita / Lahiri Ayanamsa / Tamil Nadu Sunset Rule) month start dates (1950-2050).
// Each entry maps Tamil solar year (starting Chithirai in Gregorian year `y`) to 12 ISO YYYY-MM-DD start dates [Chithirai..Panguni].
__turbopack_context__.s([
    "THIRUKANITHA_MONTH_STARTS",
    ()=>THIRUKANITHA_MONTH_STARTS
]);
const THIRUKANITHA_MONTH_STARTS = {
    "1950": [
        "1950-04-14",
        "1950-05-15",
        "1950-06-15",
        "1950-07-16",
        "1950-08-17",
        "1950-09-17",
        "1950-10-17",
        "1950-11-16",
        "1950-12-16",
        "1951-01-14",
        "1951-02-13",
        "1951-03-15"
    ],
    "1951": [
        "1951-04-14",
        "1951-05-15",
        "1951-06-15",
        "1951-07-16",
        "1951-08-17",
        "1951-09-17",
        "1951-10-17",
        "1951-11-16",
        "1951-12-16",
        "1952-01-14",
        "1952-02-13",
        "1952-03-14"
    ],
    "1952": [
        "1952-04-13",
        "1952-05-14",
        "1952-06-14",
        "1952-07-16",
        "1952-08-16",
        "1952-09-16",
        "1952-10-17",
        "1952-11-16",
        "1952-12-15",
        "1953-01-14",
        "1953-02-12",
        "1953-03-14"
    ],
    "1953": [
        "1953-04-13",
        "1953-05-14",
        "1953-06-15",
        "1953-07-16",
        "1953-08-16",
        "1953-09-16",
        "1953-10-17",
        "1953-11-16",
        "1953-12-15",
        "1954-01-14",
        "1954-02-12",
        "1954-03-14"
    ],
    "1954": [
        "1954-04-14",
        "1954-05-15",
        "1954-06-15",
        "1954-07-16",
        "1954-08-17",
        "1954-09-17",
        "1954-10-17",
        "1954-11-16",
        "1954-12-16",
        "1955-01-14",
        "1955-02-13",
        "1955-03-15"
    ],
    "1955": [
        "1955-04-14",
        "1955-05-15",
        "1955-06-15",
        "1955-07-17",
        "1955-08-17",
        "1955-09-17",
        "1955-10-17",
        "1955-11-16",
        "1955-12-16",
        "1956-01-14",
        "1956-02-13",
        "1956-03-14"
    ],
    "1956": [
        "1956-04-13",
        "1956-05-14",
        "1956-06-14",
        "1956-07-16",
        "1956-08-16",
        "1956-09-16",
        "1956-10-17",
        "1956-11-16",
        "1956-12-15",
        "1957-01-14",
        "1957-02-12",
        "1957-03-14"
    ],
    "1957": [
        "1957-04-13",
        "1957-05-14",
        "1957-06-15",
        "1957-07-16",
        "1957-08-16",
        "1957-09-16",
        "1957-10-17",
        "1957-11-16",
        "1957-12-15",
        "1958-01-14",
        "1958-02-12",
        "1958-03-14"
    ],
    "1958": [
        "1958-04-14",
        "1958-05-15",
        "1958-06-15",
        "1958-07-16",
        "1958-08-17",
        "1958-09-17",
        "1958-10-17",
        "1958-11-16",
        "1958-12-16",
        "1959-01-14",
        "1959-02-13",
        "1959-03-15"
    ],
    "1959": [
        "1959-04-14",
        "1959-05-15",
        "1959-06-15",
        "1959-07-17",
        "1959-08-17",
        "1959-09-17",
        "1959-10-17",
        "1959-11-16",
        "1959-12-16",
        "1960-01-14",
        "1960-02-13",
        "1960-03-14"
    ],
    "1960": [
        "1960-04-13",
        "1960-05-14",
        "1960-06-14",
        "1960-07-16",
        "1960-08-16",
        "1960-09-16",
        "1960-10-17",
        "1960-11-16",
        "1960-12-15",
        "1961-01-14",
        "1961-02-12",
        "1961-03-14"
    ],
    "1961": [
        "1961-04-13",
        "1961-05-14",
        "1961-06-15",
        "1961-07-16",
        "1961-08-16",
        "1961-09-16",
        "1961-10-17",
        "1961-11-16",
        "1961-12-16",
        "1962-01-14",
        "1962-02-12",
        "1962-03-14"
    ],
    "1962": [
        "1962-04-14",
        "1962-05-15",
        "1962-06-15",
        "1962-07-16",
        "1962-08-17",
        "1962-09-17",
        "1962-10-17",
        "1962-11-16",
        "1962-12-16",
        "1963-01-14",
        "1963-02-13",
        "1963-03-15"
    ],
    "1963": [
        "1963-04-14",
        "1963-05-15",
        "1963-06-15",
        "1963-07-17",
        "1963-08-17",
        "1963-09-17",
        "1963-10-17",
        "1963-11-16",
        "1963-12-16",
        "1964-01-14",
        "1964-02-13",
        "1964-03-14"
    ],
    "1964": [
        "1964-04-13",
        "1964-05-14",
        "1964-06-14",
        "1964-07-16",
        "1964-08-16",
        "1964-09-16",
        "1964-10-17",
        "1964-11-16",
        "1964-12-15",
        "1965-01-14",
        "1965-02-12",
        "1965-03-14"
    ],
    "1965": [
        "1965-04-13",
        "1965-05-14",
        "1965-06-15",
        "1965-07-16",
        "1965-08-16",
        "1965-09-16",
        "1965-10-17",
        "1965-11-16",
        "1965-12-16",
        "1966-01-14",
        "1966-02-13",
        "1966-03-14"
    ],
    "1966": [
        "1966-04-14",
        "1966-05-15",
        "1966-06-15",
        "1966-07-16",
        "1966-08-17",
        "1966-09-17",
        "1966-10-17",
        "1966-11-16",
        "1966-12-16",
        "1967-01-14",
        "1967-02-13",
        "1967-03-15"
    ],
    "1967": [
        "1967-04-14",
        "1967-05-15",
        "1967-06-15",
        "1967-07-17",
        "1967-08-17",
        "1967-09-17",
        "1967-10-17",
        "1967-11-16",
        "1967-12-16",
        "1968-01-15",
        "1968-02-13",
        "1968-03-14"
    ],
    "1968": [
        "1968-04-13",
        "1968-05-14",
        "1968-06-14",
        "1968-07-16",
        "1968-08-16",
        "1968-09-16",
        "1968-10-17",
        "1968-11-16",
        "1968-12-15",
        "1969-01-14",
        "1969-02-12",
        "1969-03-14"
    ],
    "1969": [
        "1969-04-14",
        "1969-05-14",
        "1969-06-15",
        "1969-07-16",
        "1969-08-16",
        "1969-09-16",
        "1969-10-17",
        "1969-11-16",
        "1969-12-16",
        "1970-01-14",
        "1970-02-13",
        "1970-03-14"
    ],
    "1970": [
        "1970-04-14",
        "1970-05-15",
        "1970-06-15",
        "1970-07-16",
        "1970-08-17",
        "1970-09-17",
        "1970-10-17",
        "1970-11-16",
        "1970-12-16",
        "1971-01-14",
        "1971-02-13",
        "1971-03-15"
    ],
    "1971": [
        "1971-04-14",
        "1971-05-15",
        "1971-06-15",
        "1971-07-17",
        "1971-08-17",
        "1971-09-17",
        "1971-10-17",
        "1971-11-16",
        "1971-12-16",
        "1972-01-15",
        "1972-02-13",
        "1972-03-14"
    ],
    "1972": [
        "1972-04-13",
        "1972-05-14",
        "1972-06-14",
        "1972-07-16",
        "1972-08-16",
        "1972-09-16",
        "1972-10-17",
        "1972-11-16",
        "1972-12-15",
        "1973-01-14",
        "1973-02-12",
        "1973-03-14"
    ],
    "1973": [
        "1973-04-14",
        "1973-05-14",
        "1973-06-15",
        "1973-07-16",
        "1973-08-16",
        "1973-09-16",
        "1973-10-17",
        "1973-11-16",
        "1973-12-16",
        "1974-01-14",
        "1974-02-13",
        "1974-03-14"
    ],
    "1974": [
        "1974-04-14",
        "1974-05-15",
        "1974-06-15",
        "1974-07-16",
        "1974-08-17",
        "1974-09-17",
        "1974-10-17",
        "1974-11-16",
        "1974-12-16",
        "1975-01-14",
        "1975-02-13",
        "1975-03-15"
    ],
    "1975": [
        "1975-04-14",
        "1975-05-15",
        "1975-06-15",
        "1975-07-17",
        "1975-08-17",
        "1975-09-17",
        "1975-10-18",
        "1975-11-17",
        "1975-12-16",
        "1976-01-15",
        "1976-02-13",
        "1976-03-14"
    ],
    "1976": [
        "1976-04-13",
        "1976-05-14",
        "1976-06-14",
        "1976-07-16",
        "1976-08-16",
        "1976-09-16",
        "1976-10-17",
        "1976-11-16",
        "1976-12-15",
        "1977-01-14",
        "1977-02-12",
        "1977-03-14"
    ],
    "1977": [
        "1977-04-14",
        "1977-05-14",
        "1977-06-15",
        "1977-07-16",
        "1977-08-17",
        "1977-09-17",
        "1977-10-17",
        "1977-11-16",
        "1977-12-16",
        "1978-01-14",
        "1978-02-13",
        "1978-03-14"
    ],
    "1978": [
        "1978-04-14",
        "1978-05-15",
        "1978-06-15",
        "1978-07-16",
        "1978-08-17",
        "1978-09-17",
        "1978-10-17",
        "1978-11-16",
        "1978-12-16",
        "1979-01-14",
        "1979-02-13",
        "1979-03-15"
    ],
    "1979": [
        "1979-04-14",
        "1979-05-15",
        "1979-06-15",
        "1979-07-17",
        "1979-08-17",
        "1979-09-17",
        "1979-10-18",
        "1979-11-17",
        "1979-12-16",
        "1980-01-15",
        "1980-02-13",
        "1980-03-14"
    ],
    "1980": [
        "1980-04-13",
        "1980-05-14",
        "1980-06-14",
        "1980-07-16",
        "1980-08-16",
        "1980-09-16",
        "1980-10-17",
        "1980-11-16",
        "1980-12-15",
        "1981-01-14",
        "1981-02-12",
        "1981-03-14"
    ],
    "1981": [
        "1981-04-14",
        "1981-05-14",
        "1981-06-15",
        "1981-07-16",
        "1981-08-17",
        "1981-09-17",
        "1981-10-17",
        "1981-11-16",
        "1981-12-16",
        "1982-01-14",
        "1982-02-13",
        "1982-03-14"
    ],
    "1982": [
        "1982-04-14",
        "1982-05-15",
        "1982-06-15",
        "1982-07-16",
        "1982-08-17",
        "1982-09-17",
        "1982-10-17",
        "1982-11-16",
        "1982-12-16",
        "1983-01-14",
        "1983-02-13",
        "1983-03-15"
    ],
    "1983": [
        "1983-04-14",
        "1983-05-15",
        "1983-06-15",
        "1983-07-17",
        "1983-08-17",
        "1983-09-17",
        "1983-10-18",
        "1983-11-17",
        "1983-12-16",
        "1984-01-15",
        "1984-02-13",
        "1984-03-14"
    ],
    "1984": [
        "1984-04-13",
        "1984-05-14",
        "1984-06-14",
        "1984-07-16",
        "1984-08-16",
        "1984-09-16",
        "1984-10-17",
        "1984-11-16",
        "1984-12-15",
        "1985-01-14",
        "1985-02-12",
        "1985-03-14"
    ],
    "1985": [
        "1985-04-14",
        "1985-05-14",
        "1985-06-15",
        "1985-07-16",
        "1985-08-17",
        "1985-09-17",
        "1985-10-17",
        "1985-11-16",
        "1985-12-16",
        "1986-01-14",
        "1986-02-13",
        "1986-03-15"
    ],
    "1986": [
        "1986-04-14",
        "1986-05-15",
        "1986-06-15",
        "1986-07-16",
        "1986-08-17",
        "1986-09-17",
        "1986-10-17",
        "1986-11-16",
        "1986-12-16",
        "1987-01-14",
        "1987-02-13",
        "1987-03-15"
    ],
    "1987": [
        "1987-04-14",
        "1987-05-15",
        "1987-06-15",
        "1987-07-17",
        "1987-08-17",
        "1987-09-17",
        "1987-10-18",
        "1987-11-17",
        "1987-12-16",
        "1988-01-15",
        "1988-02-13",
        "1988-03-14"
    ],
    "1988": [
        "1988-04-13",
        "1988-05-14",
        "1988-06-15",
        "1988-07-16",
        "1988-08-16",
        "1988-09-16",
        "1988-10-17",
        "1988-11-16",
        "1988-12-15",
        "1989-01-14",
        "1989-02-12",
        "1989-03-14"
    ],
    "1989": [
        "1989-04-14",
        "1989-05-15",
        "1989-06-15",
        "1989-07-16",
        "1989-08-17",
        "1989-09-17",
        "1989-10-17",
        "1989-11-16",
        "1989-12-16",
        "1990-01-14",
        "1990-02-13",
        "1990-03-15"
    ],
    "1990": [
        "1990-04-14",
        "1990-05-15",
        "1990-06-15",
        "1990-07-16",
        "1990-08-17",
        "1990-09-17",
        "1990-10-17",
        "1990-11-16",
        "1990-12-16",
        "1991-01-14",
        "1991-02-13",
        "1991-03-15"
    ],
    "1991": [
        "1991-04-14",
        "1991-05-15",
        "1991-06-15",
        "1991-07-17",
        "1991-08-17",
        "1991-09-17",
        "1991-10-18",
        "1991-11-17",
        "1991-12-16",
        "1992-01-15",
        "1992-02-13",
        "1992-03-14"
    ],
    "1992": [
        "1992-04-13",
        "1992-05-14",
        "1992-06-15",
        "1992-07-16",
        "1992-08-16",
        "1992-09-16",
        "1992-10-17",
        "1992-11-16",
        "1992-12-15",
        "1993-01-14",
        "1993-02-12",
        "1993-03-14"
    ],
    "1993": [
        "1993-04-14",
        "1993-05-15",
        "1993-06-15",
        "1993-07-16",
        "1993-08-17",
        "1993-09-17",
        "1993-10-17",
        "1993-11-16",
        "1993-12-16",
        "1994-01-14",
        "1994-02-13",
        "1994-03-15"
    ],
    "1994": [
        "1994-04-14",
        "1994-05-15",
        "1994-06-15",
        "1994-07-17",
        "1994-08-17",
        "1994-09-17",
        "1994-10-17",
        "1994-11-16",
        "1994-12-16",
        "1995-01-14",
        "1995-02-13",
        "1995-03-15"
    ],
    "1995": [
        "1995-04-14",
        "1995-05-15",
        "1995-06-15",
        "1995-07-17",
        "1995-08-17",
        "1995-09-17",
        "1995-10-18",
        "1995-11-17",
        "1995-12-16",
        "1996-01-15",
        "1996-02-13",
        "1996-03-14"
    ],
    "1996": [
        "1996-04-13",
        "1996-05-14",
        "1996-06-15",
        "1996-07-16",
        "1996-08-16",
        "1996-09-16",
        "1996-10-17",
        "1996-11-16",
        "1996-12-16",
        "1997-01-14",
        "1997-02-12",
        "1997-03-14"
    ],
    "1997": [
        "1997-04-14",
        "1997-05-15",
        "1997-06-15",
        "1997-07-16",
        "1997-08-17",
        "1997-09-17",
        "1997-10-17",
        "1997-11-16",
        "1997-12-16",
        "1998-01-14",
        "1998-02-13",
        "1998-03-15"
    ],
    "1998": [
        "1998-04-14",
        "1998-05-15",
        "1998-06-15",
        "1998-07-17",
        "1998-08-17",
        "1998-09-17",
        "1998-10-17",
        "1998-11-16",
        "1998-12-16",
        "1999-01-14",
        "1999-02-13",
        "1999-03-15"
    ],
    "1999": [
        "1999-04-14",
        "1999-05-15",
        "1999-06-15",
        "1999-07-17",
        "1999-08-17",
        "1999-09-17",
        "1999-10-18",
        "1999-11-17",
        "1999-12-16",
        "2000-01-15",
        "2000-02-13",
        "2000-03-14"
    ],
    "2000": [
        "2000-04-13",
        "2000-05-14",
        "2000-06-15",
        "2000-07-16",
        "2000-08-16",
        "2000-09-16",
        "2000-10-17",
        "2000-11-16",
        "2000-12-16",
        "2001-01-14",
        "2001-02-13",
        "2001-03-14"
    ],
    "2001": [
        "2001-04-14",
        "2001-05-15",
        "2001-06-15",
        "2001-07-16",
        "2001-08-17",
        "2001-09-17",
        "2001-10-17",
        "2001-11-16",
        "2001-12-16",
        "2002-01-14",
        "2002-02-13",
        "2002-03-15"
    ],
    "2002": [
        "2002-04-14",
        "2002-05-15",
        "2002-06-15",
        "2002-07-17",
        "2002-08-17",
        "2002-09-17",
        "2002-10-17",
        "2002-11-16",
        "2002-12-16",
        "2003-01-14",
        "2003-02-13",
        "2003-03-15"
    ],
    "2003": [
        "2003-04-14",
        "2003-05-15",
        "2003-06-15",
        "2003-07-17",
        "2003-08-17",
        "2003-09-17",
        "2003-10-18",
        "2003-11-17",
        "2003-12-16",
        "2004-01-15",
        "2004-02-13",
        "2004-03-14"
    ],
    "2004": [
        "2004-04-13",
        "2004-05-14",
        "2004-06-15",
        "2004-07-16",
        "2004-08-16",
        "2004-09-16",
        "2004-10-17",
        "2004-11-16",
        "2004-12-16",
        "2005-01-14",
        "2005-02-13",
        "2005-03-14"
    ],
    "2005": [
        "2005-04-14",
        "2005-05-15",
        "2005-06-15",
        "2005-07-16",
        "2005-08-17",
        "2005-09-17",
        "2005-10-17",
        "2005-11-16",
        "2005-12-16",
        "2006-01-14",
        "2006-02-13",
        "2006-03-15"
    ],
    "2006": [
        "2006-04-14",
        "2006-05-15",
        "2006-06-15",
        "2006-07-17",
        "2006-08-17",
        "2006-09-17",
        "2006-10-17",
        "2006-11-16",
        "2006-12-16",
        "2007-01-15",
        "2007-02-13",
        "2007-03-15"
    ],
    "2007": [
        "2007-04-14",
        "2007-05-15",
        "2007-06-15",
        "2007-07-17",
        "2007-08-17",
        "2007-09-17",
        "2007-10-18",
        "2007-11-17",
        "2007-12-16",
        "2008-01-15",
        "2008-02-13",
        "2008-03-14"
    ],
    "2008": [
        "2008-04-14",
        "2008-05-14",
        "2008-06-15",
        "2008-07-16",
        "2008-08-16",
        "2008-09-16",
        "2008-10-17",
        "2008-11-16",
        "2008-12-16",
        "2009-01-14",
        "2009-02-13",
        "2009-03-14"
    ],
    "2009": [
        "2009-04-14",
        "2009-05-15",
        "2009-06-15",
        "2009-07-16",
        "2009-08-17",
        "2009-09-17",
        "2009-10-17",
        "2009-11-16",
        "2009-12-16",
        "2010-01-14",
        "2010-02-13",
        "2010-03-15"
    ],
    "2010": [
        "2010-04-14",
        "2010-05-15",
        "2010-06-15",
        "2010-07-17",
        "2010-08-17",
        "2010-09-17",
        "2010-10-17",
        "2010-11-16",
        "2010-12-16",
        "2011-01-15",
        "2011-02-13",
        "2011-03-15"
    ],
    "2011": [
        "2011-04-14",
        "2011-05-15",
        "2011-06-15",
        "2011-07-17",
        "2011-08-17",
        "2011-09-17",
        "2011-10-18",
        "2011-11-17",
        "2011-12-16",
        "2012-01-15",
        "2012-02-13",
        "2012-03-14"
    ],
    "2012": [
        "2012-04-14",
        "2012-05-14",
        "2012-06-15",
        "2012-07-16",
        "2012-08-16",
        "2012-09-16",
        "2012-10-17",
        "2012-11-16",
        "2012-12-16",
        "2013-01-14",
        "2013-02-13",
        "2013-03-14"
    ],
    "2013": [
        "2013-04-14",
        "2013-05-15",
        "2013-06-15",
        "2013-07-16",
        "2013-08-17",
        "2013-09-17",
        "2013-10-17",
        "2013-11-16",
        "2013-12-16",
        "2014-01-14",
        "2014-02-13",
        "2014-03-15"
    ],
    "2014": [
        "2014-04-14",
        "2014-05-15",
        "2014-06-15",
        "2014-07-17",
        "2014-08-17",
        "2014-09-17",
        "2014-10-18",
        "2014-11-17",
        "2014-12-16",
        "2015-01-15",
        "2015-02-13",
        "2015-03-15"
    ],
    "2015": [
        "2015-04-14",
        "2015-05-15",
        "2015-06-15",
        "2015-07-17",
        "2015-08-17",
        "2015-09-17",
        "2015-10-18",
        "2015-11-17",
        "2015-12-16",
        "2016-01-15",
        "2016-02-13",
        "2016-03-14"
    ],
    "2016": [
        "2016-04-14",
        "2016-05-14",
        "2016-06-15",
        "2016-07-16",
        "2016-08-17",
        "2016-09-17",
        "2016-10-17",
        "2016-11-16",
        "2016-12-16",
        "2017-01-14",
        "2017-02-13",
        "2017-03-14"
    ],
    "2017": [
        "2017-04-14",
        "2017-05-15",
        "2017-06-15",
        "2017-07-16",
        "2017-08-17",
        "2017-09-17",
        "2017-10-17",
        "2017-11-16",
        "2017-12-16",
        "2018-01-14",
        "2018-02-13",
        "2018-03-15"
    ],
    "2018": [
        "2018-04-14",
        "2018-05-15",
        "2018-06-15",
        "2018-07-17",
        "2018-08-17",
        "2018-09-17",
        "2018-10-18",
        "2018-11-17",
        "2018-12-16",
        "2019-01-15",
        "2019-02-13",
        "2019-03-15"
    ],
    "2019": [
        "2019-04-14",
        "2019-05-15",
        "2019-06-15",
        "2019-07-17",
        "2019-08-17",
        "2019-09-17",
        "2019-10-18",
        "2019-11-17",
        "2019-12-16",
        "2020-01-15",
        "2020-02-13",
        "2020-03-14"
    ],
    "2020": [
        "2020-04-14",
        "2020-05-14",
        "2020-06-15",
        "2020-07-16",
        "2020-08-17",
        "2020-09-17",
        "2020-10-17",
        "2020-11-16",
        "2020-12-16",
        "2021-01-14",
        "2021-02-13",
        "2021-03-14"
    ],
    "2021": [
        "2021-04-14",
        "2021-05-15",
        "2021-06-15",
        "2021-07-16",
        "2021-08-17",
        "2021-09-17",
        "2021-10-17",
        "2021-11-16",
        "2021-12-16",
        "2022-01-14",
        "2022-02-13",
        "2022-03-15"
    ],
    "2022": [
        "2022-04-14",
        "2022-05-15",
        "2022-06-15",
        "2022-07-17",
        "2022-08-17",
        "2022-09-17",
        "2022-10-18",
        "2022-11-17",
        "2022-12-16",
        "2023-01-15",
        "2023-02-13",
        "2023-03-15"
    ],
    "2023": [
        "2023-04-14",
        "2023-05-15",
        "2023-06-15",
        "2023-07-17",
        "2023-08-17",
        "2023-09-17",
        "2023-10-18",
        "2023-11-17",
        "2023-12-16",
        "2024-01-15",
        "2024-02-13",
        "2024-03-14"
    ],
    "2024": [
        "2024-04-14",
        "2024-05-14",
        "2024-06-15",
        "2024-07-16",
        "2024-08-17",
        "2024-09-17",
        "2024-10-17",
        "2024-11-16",
        "2024-12-16",
        "2025-01-14",
        "2025-02-13",
        "2025-03-15"
    ],
    "2025": [
        "2025-04-14",
        "2025-05-15",
        "2025-06-15",
        "2025-07-16",
        "2025-08-17",
        "2025-09-17",
        "2025-10-17",
        "2025-11-16",
        "2025-12-16",
        "2026-01-14",
        "2026-02-13",
        "2026-03-15"
    ],
    "2026": [
        "2026-04-14",
        "2026-05-15",
        "2026-06-15",
        "2026-07-17",
        "2026-08-17",
        "2026-09-17",
        "2026-10-18",
        "2026-11-17",
        "2026-12-16",
        "2027-01-15",
        "2027-02-13",
        "2027-03-15"
    ],
    "2027": [
        "2027-04-14",
        "2027-05-15",
        "2027-06-16",
        "2027-07-17",
        "2027-08-17",
        "2027-09-17",
        "2027-10-18",
        "2027-11-17",
        "2027-12-16",
        "2028-01-15",
        "2028-02-13",
        "2028-03-14"
    ],
    "2028": [
        "2028-04-14",
        "2028-05-14",
        "2028-06-15",
        "2028-07-16",
        "2028-08-17",
        "2028-09-17",
        "2028-10-17",
        "2028-11-16",
        "2028-12-16",
        "2029-01-14",
        "2029-02-13",
        "2029-03-15"
    ],
    "2029": [
        "2029-04-14",
        "2029-05-15",
        "2029-06-15",
        "2029-07-16",
        "2029-08-17",
        "2029-09-17",
        "2029-10-17",
        "2029-11-16",
        "2029-12-16",
        "2030-01-14",
        "2030-02-13",
        "2030-03-15"
    ],
    "2030": [
        "2030-04-14",
        "2030-05-15",
        "2030-06-15",
        "2030-07-17",
        "2030-08-17",
        "2030-09-17",
        "2030-10-18",
        "2030-11-17",
        "2030-12-16",
        "2031-01-15",
        "2031-02-13",
        "2031-03-15"
    ],
    "2031": [
        "2031-04-14",
        "2031-05-15",
        "2031-06-16",
        "2031-07-17",
        "2031-08-17",
        "2031-09-17",
        "2031-10-18",
        "2031-11-17",
        "2031-12-16",
        "2032-01-15",
        "2032-02-13",
        "2032-03-14"
    ],
    "2032": [
        "2032-04-14",
        "2032-05-15",
        "2032-06-15",
        "2032-07-16",
        "2032-08-17",
        "2032-09-17",
        "2032-10-17",
        "2032-11-16",
        "2032-12-16",
        "2033-01-14",
        "2033-02-13",
        "2033-03-15"
    ],
    "2033": [
        "2033-04-14",
        "2033-05-15",
        "2033-06-15",
        "2033-07-16",
        "2033-08-17",
        "2033-09-17",
        "2033-10-17",
        "2033-11-16",
        "2033-12-16",
        "2034-01-14",
        "2034-02-13",
        "2034-03-15"
    ],
    "2034": [
        "2034-04-14",
        "2034-05-15",
        "2034-06-15",
        "2034-07-17",
        "2034-08-17",
        "2034-09-17",
        "2034-10-18",
        "2034-11-17",
        "2034-12-16",
        "2035-01-15",
        "2035-02-13",
        "2035-03-15"
    ],
    "2035": [
        "2035-04-14",
        "2035-05-15",
        "2035-06-16",
        "2035-07-17",
        "2035-08-17",
        "2035-09-17",
        "2035-10-18",
        "2035-11-17",
        "2035-12-17",
        "2036-01-15",
        "2036-02-13",
        "2036-03-14"
    ],
    "2036": [
        "2036-04-14",
        "2036-05-15",
        "2036-06-15",
        "2036-07-16",
        "2036-08-17",
        "2036-09-17",
        "2036-10-17",
        "2036-11-16",
        "2036-12-16",
        "2037-01-14",
        "2037-02-13",
        "2037-03-15"
    ],
    "2037": [
        "2037-04-14",
        "2037-05-15",
        "2037-06-15",
        "2037-07-17",
        "2037-08-17",
        "2037-09-17",
        "2037-10-17",
        "2037-11-16",
        "2037-12-16",
        "2038-01-14",
        "2038-02-13",
        "2038-03-15"
    ],
    "2038": [
        "2038-04-14",
        "2038-05-15",
        "2038-06-15",
        "2038-07-17",
        "2038-08-17",
        "2038-09-17",
        "2038-10-18",
        "2038-11-17",
        "2038-12-16",
        "2039-01-15",
        "2039-02-13",
        "2039-03-15"
    ],
    "2039": [
        "2039-04-14",
        "2039-05-15",
        "2039-06-16",
        "2039-07-17",
        "2039-08-17",
        "2039-09-17",
        "2039-10-18",
        "2039-11-17",
        "2039-12-17",
        "2040-01-15",
        "2040-02-14",
        "2040-03-14"
    ],
    "2040": [
        "2040-04-14",
        "2040-05-15",
        "2040-06-15",
        "2040-07-16",
        "2040-08-17",
        "2040-09-17",
        "2040-10-17",
        "2040-11-16",
        "2040-12-16",
        "2041-01-14",
        "2041-02-13",
        "2041-03-15"
    ],
    "2041": [
        "2041-04-14",
        "2041-05-15",
        "2041-06-15",
        "2041-07-17",
        "2041-08-17",
        "2041-09-17",
        "2041-10-17",
        "2041-11-16",
        "2041-12-16",
        "2042-01-14",
        "2042-02-13",
        "2042-03-15"
    ],
    "2042": [
        "2042-04-14",
        "2042-05-15",
        "2042-06-15",
        "2042-07-17",
        "2042-08-17",
        "2042-09-17",
        "2042-10-18",
        "2042-11-17",
        "2042-12-16",
        "2043-01-15",
        "2043-02-13",
        "2043-03-15"
    ],
    "2043": [
        "2043-04-14",
        "2043-05-15",
        "2043-06-16",
        "2043-07-17",
        "2043-08-17",
        "2043-09-17",
        "2043-10-18",
        "2043-11-17",
        "2043-12-17",
        "2044-01-15",
        "2044-02-14",
        "2044-03-14"
    ],
    "2044": [
        "2044-04-14",
        "2044-05-15",
        "2044-06-15",
        "2044-07-16",
        "2044-08-17",
        "2044-09-17",
        "2044-10-17",
        "2044-11-16",
        "2044-12-16",
        "2045-01-14",
        "2045-02-13",
        "2045-03-15"
    ],
    "2045": [
        "2045-04-14",
        "2045-05-15",
        "2045-06-15",
        "2045-07-17",
        "2045-08-17",
        "2045-09-17",
        "2045-10-17",
        "2045-11-16",
        "2045-12-16",
        "2046-01-15",
        "2046-02-13",
        "2046-03-15"
    ],
    "2046": [
        "2046-04-14",
        "2046-05-15",
        "2046-06-15",
        "2046-07-17",
        "2046-08-17",
        "2046-09-17",
        "2046-10-18",
        "2046-11-17",
        "2046-12-16",
        "2047-01-15",
        "2047-02-13",
        "2047-03-15"
    ],
    "2047": [
        "2047-04-15",
        "2047-05-15",
        "2047-06-16",
        "2047-07-17",
        "2047-08-17",
        "2047-09-17",
        "2047-10-18",
        "2047-11-17",
        "2047-12-17",
        "2048-01-15",
        "2048-02-14",
        "2048-03-14"
    ],
    "2048": [
        "2048-04-14",
        "2048-05-15",
        "2048-06-15",
        "2048-07-16",
        "2048-08-17",
        "2048-09-17",
        "2048-10-17",
        "2048-11-16",
        "2048-12-16",
        "2049-01-14",
        "2049-02-13",
        "2049-03-15"
    ],
    "2049": [
        "2049-04-14",
        "2049-05-15",
        "2049-06-15",
        "2049-07-17",
        "2049-08-17",
        "2049-09-17",
        "2049-10-17",
        "2049-11-16",
        "2049-12-16",
        "2050-01-15",
        "2050-02-13",
        "2050-03-15"
    ],
    "2050": [
        "2050-04-14",
        "2050-05-15",
        "2050-06-15",
        "2050-07-17",
        "2050-08-17",
        "2050-09-17",
        "2050-10-18",
        "2050-11-17",
        "2050-12-16",
        "2051-01-15",
        "2051-02-13",
        "2051-03-15"
    ]
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/tamil-calendar/parser.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "extractTamilDayNumber",
    ()=>extractTamilDayNumber,
    "extractWeekdayIndex",
    ()=>extractWeekdayIndex,
    "parseGregorianDateExpression",
    ()=>parseGregorianDateExpression,
    "parseTamilDateExpression",
    ()=>parseTamilDateExpression,
    "resolveDualCalendarInput",
    ()=>resolveDualCalendarInput
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/converter.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/types.ts [app-client] (ecmascript)");
;
;
const ENG_MONTHS = {
    jan: 1,
    january: 1,
    feb: 2,
    february: 2,
    mar: 3,
    march: 3,
    apr: 4,
    april: 4,
    may: 5,
    jun: 6,
    june: 6,
    jul: 7,
    july: 7,
    aug: 8,
    august: 8,
    sep: 9,
    sept: 9,
    september: 9,
    oct: 10,
    october: 10,
    nov: 11,
    november: 11,
    dec: 12,
    december: 12
};
function extractTamilDayNumber(text) {
    const numMatch = text.match(/\b([1-9]|[12][0-9]|3[0-2])\b/);
    if (numMatch) return Number(numMatch[1]);
    const lower = text.toLowerCase();
    const wordMap = {
        onnu: 1,
        ondru: 1,
        ஒன்று: 1,
        rendu: 2,
        irandu: 2,
        இரண்டு: 2,
        moonu: 3,
        moondru: 3,
        மூன்று: 3,
        naalu: 4,
        naanku: 4,
        நான்கு: 4,
        anju: 5,
        ainthu: 5,
        ஐந்து: 5,
        aaru: 6,
        ஆறு: 6,
        ezhu: 7,
        ஏழு: 7,
        ettu: 8,
        எட்டு: 8,
        ombathu: 9,
        ஒன்பது: 9,
        pathu: 10,
        பத்து: 10,
        pathinonnu: 11,
        பதினொன்று: 11,
        pannendu: 12,
        பன்னிரண்டு: 12,
        pathimoonu: 13,
        பதின்மூன்று: 13,
        pathinaalu: 14,
        பதினான்கு: 14,
        pathinanjam: 15,
        pathinanju: 15,
        பதினைந்து: 15,
        pathinaaru: 16,
        பதினாறு: 16,
        pathinezhu: 17,
        பதினேழு: 17,
        pathinettu: 18,
        பதினெட்டு: 18,
        pathombathu: 19,
        பத்தொன்பது: 19,
        iruvathu: 20,
        இருபது: 20,
        iruvathi: 20,
        muppathu: 30,
        முப்பது: 30
    };
    for (const [k, v] of Object.entries(wordMap)){
        if (lower.includes(k)) return v;
    }
    return null;
}
function extractWeekdayIndex(text) {
    const lower = text.toLowerCase();
    for (const w of __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_WEEKDAYS"]){
        for (const alias of w.aliases){
            if (lower.includes(alias.toLowerCase())) return w.index;
        }
    }
    return null;
}
function parseTamilDateExpression(text) {
    const lower = text.toLowerCase();
    let matchedMonth = null;
    for (const m of __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_MONTHS"]){
        for (const alias of m.aliases){
            if (lower.includes(alias.toLowerCase())) {
                matchedMonth = m.index;
                break;
            }
        }
        if (matchedMonth !== null) break;
    }
    if (matchedMonth === null) return null;
    const day = extractTamilDayNumber(text);
    if (day === null) return null;
    let tamilYearIndex;
    for(let i = 0; i < __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_60_YEARS"].length; i += 1){
        const y = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_60_YEARS"][i];
        if (lower.includes(y.en.toLowerCase()) || text.includes(y.ta)) {
            tamilYearIndex = i;
            break;
        }
    }
    const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
    const solarYearStart = yearMatch ? Number(yearMatch[1]) : undefined;
    return {
        monthIndex: matchedMonth,
        day,
        tamilYearIndex,
        solarYearStart
    };
}
function parseGregorianDateExpression(text, referenceDate) {
    const trimmed = text.trim();
    const refIso = referenceDate && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate) ? referenceDate : new Date().toISOString().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const isoMatch = trimmed.match(/\b(19\d{2}|20\d{2})-(\d{2})-(\d{2})\b/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    // DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = trimmed.match(/\b(\d{1,2})[/-](\d{1,2})[/-](19\d{2}|20\d{2})\b/);
    if (dmyMatch) {
        const d = Number(dmyMatch[1]);
        const m = Number(dmyMatch[2]);
        const y = Number(dmyMatch[3]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        }
    }
    // "6 Dec 2026" or "December 6, 2026"
    const lower = trimmed.toLowerCase();
    const dMonY = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\s+(19\d{2}|20\d{2})\b/);
    if (dMonY && ENG_MONTHS[dMonY[2]]) {
        return `${dMonY[3]}-${String(ENG_MONTHS[dMonY[2]]).padStart(2, "0")}-${String(Number(dMonY[1])).padStart(2, "0")}`;
    }
    const monDY = lower.match(/\b([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(19\d{2}|20\d{2})\b/);
    if (monDY && ENG_MONTHS[monDY[1]]) {
        return `${monDY[3]}-${String(ENG_MONTHS[monDY[1]]).padStart(2, "0")}-${String(Number(monDY[2])).padStart(2, "0")}`;
    }
    if (/\b(naalai|naalaikku|tomorrow|நாளை)\b/i.test(trimmed)) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["addDaysIso"])(refIso, 1);
    }
    if (/\b(inniku|innaikku|today|இன்று)\b/i.test(trimmed)) {
        return refIso;
    }
    return null;
}
function resolveDualCalendarInput(params) {
    const warnings = [];
    const clarificationsNeeded = [];
    const rawCombined = [
        params.gregorianInput,
        params.tamilInput,
        params.rawInput
    ].filter(Boolean).join(" ");
    const gregIso = params.gregorianInput ? parseGregorianDateExpression(params.gregorianInput, params.referenceDate) : params.rawInput ? parseGregorianDateExpression(params.rawInput, params.referenceDate) : null;
    const tamilParsed = params.tamilInput ? parseTamilDateExpression(params.tamilInput) : params.rawInput ? parseTamilDateExpression(params.rawInput) : null;
    const weekdayHint = extractWeekdayIndex(rawCombined);
    if (gregIso && !tamilParsed) {
        const tamilDate = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gregorianToTamil"])(gregIso);
        if (weekdayHint !== null && weekdayHint !== tamilDate.weekdayIndex) {
            warnings.push(`Weekday mismatch: ${gregIso} is ${tamilDate.weekdayEn} (${tamilDate.weekdayTa}), not ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_WEEKDAYS"][weekdayHint].en}.`);
            clarificationsNeeded.push("Please confirm the event date or weekday.");
        }
        if (tamilDate.isBoundaryNear) {
            warnings.push("Date falls on a Tamil month boundary; Vakya Panchangam may differ by ±1 day.");
        }
        return {
            canonicalGregorianDate: gregIso,
            tamilDate,
            dateInputMode: "gregorian",
            calendarConvention: "thirukanitha",
            warnings,
            clarificationsNeeded,
            hasConflict: weekdayHint !== null && weekdayHint !== tamilDate.weekdayIndex,
            yearAssumed: false
        };
    }
    if (!gregIso && tamilParsed) {
        const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
            ...tamilParsed,
            referenceGregorianDate: params.referenceDate
        });
        if (resolved.yearAssumed) {
            clarificationsNeeded.push(`Tamil year was omitted; assumed ${resolved.tamilDate.tamilYearEn} (${resolved.gregorianDate}). Please confirm the year.`);
        }
        if (weekdayHint !== null && weekdayHint !== resolved.tamilDate.weekdayIndex) {
            warnings.push(`Weekday mismatch: ${resolved.tamilDate.monthEn} ${resolved.tamilDate.day} (${resolved.gregorianDate}) is ${resolved.tamilDate.weekdayEn}, not ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_WEEKDAYS"][weekdayHint].en}.`);
            clarificationsNeeded.push("Please confirm the Tamil date or weekday.");
        }
        if (resolved.tamilDate.isBoundaryNear) {
            warnings.push("Date falls on a Tamil month boundary; Vakya Panchangam may differ by ±1 day.");
        }
        return {
            canonicalGregorianDate: resolved.gregorianDate,
            tamilDate: resolved.tamilDate,
            dateInputMode: "tamil",
            calendarConvention: "thirukanitha",
            warnings,
            clarificationsNeeded,
            hasConflict: weekdayHint !== null && weekdayHint !== resolved.tamilDate.weekdayIndex,
            yearAssumed: resolved.yearAssumed
        };
    }
    if (gregIso && tamilParsed) {
        const gregAsTamil = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gregorianToTamil"])(gregIso);
        const tamilMatchesGreg = gregAsTamil.monthIndex === tamilParsed.monthIndex && gregAsTamil.day === tamilParsed.day && (tamilParsed.tamilYearIndex === undefined || gregAsTamil.tamilYearIndex === tamilParsed.tamilYearIndex);
        if (!tamilMatchesGreg) {
            const tamilResolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
                ...tamilParsed,
                referenceGregorianDate: params.referenceDate
            });
            warnings.push(`Date conflict: Gregorian ${gregIso} corresponds to ${gregAsTamil.monthEn} ${gregAsTamil.day}, whereas supplied Tamil date resolves to ${tamilResolved.gregorianDate}.`);
            clarificationsNeeded.push("Both Gregorian and Tamil dates were provided and do not match. Choose which date is canonical.");
            return {
                canonicalGregorianDate: gregIso,
                tamilDate: gregAsTamil,
                dateInputMode: "both",
                calendarConvention: "thirukanitha",
                warnings,
                clarificationsNeeded,
                hasConflict: true,
                yearAssumed: false
            };
        }
        if (weekdayHint !== null && weekdayHint !== gregAsTamil.weekdayIndex) {
            warnings.push(`Weekday mismatch: ${gregIso} is ${gregAsTamil.weekdayEn}, not ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_WEEKDAYS"][weekdayHint].en}.`);
            clarificationsNeeded.push("Please confirm the weekday.");
        }
        return {
            canonicalGregorianDate: gregIso,
            tamilDate: gregAsTamil,
            dateInputMode: "both",
            calendarConvention: "thirukanitha",
            warnings,
            clarificationsNeeded,
            hasConflict: weekdayHint !== null && weekdayHint !== gregAsTamil.weekdayIndex,
            yearAssumed: false
        };
    }
    return {
        canonicalGregorianDate: null,
        tamilDate: null,
        dateInputMode: "gregorian",
        calendarConvention: "thirukanitha",
        warnings,
        clarificationsNeeded: rawCombined.trim() ? [
            "Could not recognize a valid Gregorian or Tamil date."
        ] : [],
        hasConflict: false,
        yearAssumed: false
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/tamil-calendar/types.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TAMIL_60_YEARS",
    ()=>TAMIL_60_YEARS,
    "TAMIL_MONTHS",
    ()=>TAMIL_MONTHS,
    "TAMIL_WEEKDAYS",
    ()=>TAMIL_WEEKDAYS
]);
const TAMIL_MONTHS = [
    {
        index: 0,
        en: "Chithirai",
        ta: "சித்திரை",
        aliases: [
            "chithirai",
            "chittirai",
            "chitirai",
            "chithrai",
            "சித்திரை"
        ]
    },
    {
        index: 1,
        en: "Vaikasi",
        ta: "வைகாசி",
        aliases: [
            "vaikasi",
            "vaikaasi",
            "vaikashi",
            "வைகாசி"
        ]
    },
    {
        index: 2,
        en: "Aani",
        ta: "ஆனி",
        aliases: [
            "aani",
            "ani",
            "ஆனி"
        ]
    },
    {
        index: 3,
        en: "Aadi",
        ta: "ஆடி",
        aliases: [
            "aadi",
            "adi",
            "ஆடி"
        ]
    },
    {
        index: 4,
        en: "Aavani",
        ta: "ஆவணி",
        aliases: [
            "aavani",
            "avani",
            "ஆவணி"
        ]
    },
    {
        index: 5,
        en: "Purattasi",
        ta: "புரட்டாசி",
        aliases: [
            "purattasi",
            "puratasi",
            "purattashi",
            "புரட்டாசி"
        ]
    },
    {
        index: 6,
        en: "Aippasi",
        ta: "ஐப்பசி",
        aliases: [
            "aippasi",
            "aipassi",
            "ayppasi",
            "ஐப்பசி"
        ]
    },
    {
        index: 7,
        en: "Karthigai",
        ta: "கார்த்திகை",
        aliases: [
            "karthigai",
            "karthikai",
            "kartigai",
            "கார்த்திகை"
        ]
    },
    {
        index: 8,
        en: "Margazhi",
        ta: "மார்கழி",
        aliases: [
            "margazhi",
            "maargazhi",
            "margali",
            "margashi",
            "மார்கழி"
        ]
    },
    {
        index: 9,
        en: "Thai",
        ta: "தை",
        aliases: [
            "thai",
            "tai",
            "தை"
        ]
    },
    {
        index: 10,
        en: "Maasi",
        ta: "மாசி",
        aliases: [
            "maasi",
            "masi",
            "மாசி"
        ]
    },
    {
        index: 11,
        en: "Panguni",
        ta: "பங்குனி",
        aliases: [
            "panguni",
            "pankuni",
            "பங்குனி"
        ]
    }
];
const TAMIL_60_YEARS = [
    {
        en: "Prabhava",
        ta: "பிரபவ"
    },
    {
        en: "Vibhava",
        ta: "விபவ"
    },
    {
        en: "Sukla",
        ta: "சுக்ல"
    },
    {
        en: "Pramodhoodha",
        ta: "பிரமோதூத"
    },
    {
        en: "Prajothpatti",
        ta: "பிரஜோத்பத்தி"
    },
    {
        en: "Aangirasa",
        ta: "ஆங்கீரச"
    },
    {
        en: "Srimukha",
        ta: "ஸ்ரீமுக"
    },
    {
        en: "Bhava",
        ta: "பவ"
    },
    {
        en: "Yuva",
        ta: "யுவ"
    },
    {
        en: "Dhaatu",
        ta: "தாது"
    },
    {
        en: "Eeswara",
        ta: "ஈஸ்வர"
    },
    {
        en: "Bahudhanya",
        ta: "வெகுதான்ய"
    },
    {
        en: "Pramathi",
        ta: "பிரமாதி"
    },
    {
        en: "Vikrama",
        ta: "விக்ரம"
    },
    {
        en: "Vishu",
        ta: "விஷு"
    },
    {
        en: "Chitrabhanu",
        ta: "சித்ரபானு"
    },
    {
        en: "Swabhanu",
        ta: "சுபானு"
    },
    {
        en: "Thaarana",
        ta: "தாரண"
    },
    {
        en: "Paarthiba",
        ta: "பார்த்திப"
    },
    {
        en: "Vyaya",
        ta: "வியய"
    },
    {
        en: "Sarvajith",
        ta: "சர்வஜித்"
    },
    {
        en: "Sarvadhari",
        ta: "சர்வதாரி"
    },
    {
        en: "Virodhi",
        ta: "விரோதி"
    },
    {
        en: "Vikrithi",
        ta: "விக்ருதி"
    },
    {
        en: "Khara",
        ta: "கர"
    },
    {
        en: "Nandhana",
        ta: "நந்தன"
    },
    {
        en: "Vijaya",
        ta: "விஜய"
    },
    {
        en: "Jaya",
        ta: "ஜய"
    },
    {
        en: "Manmatha",
        ta: "மன்மத"
    },
    {
        en: "Dhunmukhi",
        ta: "துன்முகி"
    },
    {
        en: "Hevilambi",
        ta: "ஹேவிளம்பி"
    },
    {
        en: "Vilambi",
        ta: "விளம்பி"
    },
    {
        en: "Vikaari",
        ta: "விகாரி"
    },
    {
        en: "Saarvari",
        ta: "சார்வரி"
    },
    {
        en: "Plava",
        ta: "பிலவ"
    },
    {
        en: "Subhakrithu",
        ta: "சுபகிருது"
    },
    {
        en: "Sobhakrithu",
        ta: "சோபகிருது"
    },
    {
        en: "Krodhi",
        ta: "குரோதி"
    },
    {
        en: "Visuvaavasu",
        ta: "விசுவாவசு"
    },
    {
        en: "Parabhava",
        ta: "பராபவ"
    },
    {
        en: "Plavanga",
        ta: "பிலவங்க"
    },
    {
        en: "Keelaka",
        ta: "கீலக"
    },
    {
        en: "Saumya",
        ta: "சௌமிய"
    },
    {
        en: "Saadhaarana",
        ta: "சாதாரண"
    },
    {
        en: "Virodhikrithu",
        ta: "விரோதிகிருது"
    },
    {
        en: "Paridhaabi",
        ta: "பரிதாபி"
    },
    {
        en: "Pramaadhicha",
        ta: "பிரமாதீச"
    },
    {
        en: "Aananda",
        ta: "ஆனந்த"
    },
    {
        en: "Raakshasa",
        ta: "ராட்சச"
    },
    {
        en: "Nala",
        ta: "நள"
    },
    {
        en: "Pingala",
        ta: "பிங்கள"
    },
    {
        en: "Kaalayukthi",
        ta: "காளயுக்தி"
    },
    {
        en: "Siddharthi",
        ta: "சித்தார்த்தி"
    },
    {
        en: "Raudri",
        ta: "ரௌத்திரி"
    },
    {
        en: "Dhunmathi",
        ta: "துன்மதி"
    },
    {
        en: "Dundubhi",
        ta: "துந்துபி"
    },
    {
        en: "Rudhrodhgaari",
        ta: "ருத்ரோத்காரி"
    },
    {
        en: "Raktakshi",
        ta: "ரக்தாக்ஷி"
    },
    {
        en: "Krodhana",
        ta: "குரோதன"
    },
    {
        en: "Akshaya",
        ta: "அக்ஷய"
    }
];
const TAMIL_WEEKDAYS = [
    {
        index: 0,
        en: "Sunday",
        ta: "ஞாயிறு",
        aliases: [
            "sunday",
            "sun",
            "nyayiru",
            "nyayitru",
            "gnaayiru",
            "ஞாயிறு",
            "ஞாயிற்றுக்கிழமை"
        ]
    },
    {
        index: 1,
        en: "Monday",
        ta: "திங்கள்",
        aliases: [
            "monday",
            "mon",
            "thingal",
            "tingal",
            "திங்கள்",
            "திங்கட்கிழமை"
        ]
    },
    {
        index: 2,
        en: "Tuesday",
        ta: "செவ்வாய்",
        aliases: [
            "tuesday",
            "tue",
            "sevvai",
            "chevvai",
            "செவ்வாய்",
            "செவ்வாய்க்கிழமை"
        ]
    },
    {
        index: 3,
        en: "Wednesday",
        ta: "புதன்",
        aliases: [
            "wednesday",
            "wed",
            "budhan",
            "pudhan",
            "புதன்",
            "புதன்கிழமை"
        ]
    },
    {
        index: 4,
        en: "Thursday",
        ta: "வியாழன்",
        aliases: [
            "thursday",
            "thu",
            "vyazhan",
            "viyazhan",
            "வியாழன்",
            "வியாழக்கிழமை"
        ]
    },
    {
        index: 5,
        en: "Friday",
        ta: "வெள்ளி",
        aliases: [
            "friday",
            "fri",
            "velli",
            "வெள்ளி",
            "வெள்ளிக்கிழமை"
        ]
    },
    {
        index: 6,
        en: "Saturday",
        ta: "சனி",
        aliases: [
            "saturday",
            "sat",
            "sani",
            "shani",
            "சனி",
            "சனிக்கிழமை"
        ]
    }
];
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
]);

//# sourceMappingURL=src_lib_0szxtdjfiq_gu._.js.map
module.exports = [
"[project]/src/components/quote-builder.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "QuoteBuilder",
    ()=>QuoteBuilder
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$counter$2d$product$2d$picker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/counter-product-picker.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$dual$2d$date$2d$picker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/dual-date-picker.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/icons.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/format.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/money.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$pricing$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/pricing.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/transport.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
;
;
const PRICING_MODE_LABELS = [
    {
        value: "per_serving",
        label: "Per serving / per person"
    },
    {
        value: "fixed_counter",
        label: "Fixed counter fee"
    },
    {
        value: "bulk_package",
        label: "Bulk package + overage"
    },
    {
        value: "tier_quantity",
        label: "Tiered quantity"
    },
    {
        value: "composition",
        label: "Composition / options"
    },
    {
        value: "custom",
        label: "Custom negotiated"
    },
    {
        value: "fixed",
        label: "Fixed"
    },
    {
        value: "quantity",
        label: "Quantity based"
    }
];
function initialLine(key = Date.now()) {
    return {
        key,
        productId: "",
        pricingMode: "",
        quantity: "1",
        overrideUnitPrice: "",
        priceOverrideReason: "",
        packageIncludedQty: "",
        overageUnitPrice: "",
        isComplimentary: false,
        complimentaryReason: "",
        selectedOptionIds: [],
        variantId: "",
        brandId: "",
        flavourId: "",
        ingredientIds: []
    };
}
function previewLine(product, item, orderPricingTier = "client") {
    const effectiveMode = item.pricingMode || product.pricingMode;
    if (item.isComplimentary) {
        return {
            unitText: "₹0",
            totalPaise: 0n,
            label: "Complimentary"
        };
    }
    try {
        const rule = product.pricingRules?.find((entry)=>entry.isActive);
        const tiers = Array.isArray(rule?.configuration.tiers) ? rule.configuration.tiers.filter((t)=>t !== null && typeof t === "object") : [];
        const tierBasePrice = orderPricingTier === "caterer" && product.catererPrice != null ? product.catererPrice : product.basePrice;
        const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$pricing$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["buildPricingSnapshot"])({
            basePrice: tierBasePrice,
            minQuantity: product.minQuantity,
            maxQuantity: product.maxQuantity,
            tiers: tiers.map((t)=>({
                    minQuantity: t.minQuantity,
                    unitPrice: t.unitPrice
                })),
            packageIncludedQty: item.packageIncludedQty || product.defaultPackageQty || undefined,
            overageUnitPrice: item.overageUnitPrice || product.overageUnitPrice || undefined,
            overrideUnitPrice: item.overrideUnitPrice || undefined
        });
        const config = {
            pricingMode: effectiveMode,
            pricingSnapshot: snapshot
        };
        const v = product.variants.find((o)=>o.id === item.variantId);
        if (v) config.variant = {
            priceModifier: v.priceModifier
        };
        const b = product.brands.find((o)=>o.id === item.brandId);
        if (b) config.brand = {
            priceModifier: b.priceModifier
        };
        const f = product.flavours.find((o)=>o.id === item.flavourId);
        if (f) config.flavour = {
            priceModifier: f.priceModifier
        };
        if (item.ingredientIds.length) {
            config.ingredients = product.ingredients.filter((o)=>item.ingredientIds.includes(o.id)).map((o)=>({
                    price: o.price
                }));
        }
        if (item.selectedOptionIds.length && product.optionGroups?.length) {
            const opts = product.optionGroups.flatMap((g)=>g.options);
            config.selectedOptions = opts.filter((o)=>item.selectedOptionIds.includes(o.id)).map((o)=>({
                    priceDelta: o.priceDelta
                }));
        }
        const res = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$pricing$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["priceLineFromConfiguration"])({
            productName: product.name,
            quantityInput: item.quantity || "1",
            configuration: config
        });
        return {
            unitText: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatInrFromPaise"])(res.unitPricePaise),
            totalPaise: res.lineTotalPaise,
            label: effectiveMode === "bulk_package" ? "package" : product.unitLabel
        };
    } catch  {
        return {
            unitText: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatCurrency"])(product.basePrice),
            totalPaise: 0n,
            label: product.unitLabel
        };
    }
}
function QuoteBuilder({ customers, events = [], initialCustomerId = "", initialEventId = "", initialDraft, products, taxDefault, gstRegistered = false, operatingCity = "Coimbatore", operatingState = "Tamil Nadu", onSubmit, saving }) {
    const isRevise = Boolean(initialDraft?.quotationId);
    const initialEvent = events.find((e)=>e.id === (initialDraft?.eventId ?? initialEventId));
    const [orderPricingTier, setOrderPricingTier] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.orderPricingTier ?? "client");
    const [customerId, setCustomerId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.customerId ?? initialEvent?.customerId ?? initialCustomerId);
    const [eventId, setEventId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventId ?? initialEventId);
    const [eventTitle, setEventTitle] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventTitle ?? initialEvent?.title ?? "");
    const [eventType, setEventType] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventType ?? initialEvent?.eventType ?? "");
    const [eventDate, setEventDate] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventDate ?? initialEvent?.eventDate ?? "");
    const [tamilYearName, setTamilYearName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.tamilYearName ?? "");
    const [tamilMonth, setTamilMonth] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.tamilMonth ?? "");
    const [tamilDay, setTamilDay] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.tamilDay ?? null);
    const [tamilDateDisplay, setTamilDateDisplay] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.tamilDateDisplay ?? "");
    const [dateInputMode, setDateInputMode] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.dateInputMode ?? "gregorian");
    const [rawDateInput, setRawDateInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.rawDateInput ?? "");
    const [eventVenue, setEventVenue] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventVenue ?? initialEvent?.venueName ?? "");
    const [eventVenueAddress, setEventVenueAddress] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventVenueAddress ?? initialEvent?.venueAddress ?? "");
    const [eventCity, setEventCity] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventCity ?? initialEvent?.city ?? "");
    const [eventDistrict, setEventDistrict] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventDistrict ?? initialEvent?.district ?? "");
    const [eventState, setEventState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventState ?? initialEvent?.state ?? "Tamil Nadu");
    const [eventPinCode, setEventPinCode] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.eventPinCode ?? initialEvent?.pinCode ?? "");
    const [guestCount, setGuestCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.guestCount ? String(initialDraft.guestCount) : initialEvent?.guestCount ? String(initialEvent.guestCount) : "");
    const initialSuggestedCat = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["suggestTransportCategory"])({
        eventCity: initialDraft?.eventCity ?? initialEvent?.city,
        eventDistrict: initialDraft?.eventDistrict ?? initialEvent?.district,
        eventState: initialDraft?.eventState ?? initialEvent?.state,
        operatingCity,
        operatingState
    });
    const [transportCategory, setTransportCategory] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportCategory || initialSuggestedCat);
    const [transportCategoryTouched, setTransportCategoryTouched] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(Boolean(initialDraft?.transportCategory));
    const [transportIncluded, setTransportIncluded] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportIncluded ?? initialSuggestedCat !== "local");
    const [transportCharge, setTransportCharge] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportCharge ?? "0");
    const [transportInternalCost, setTransportInternalCost] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportInternalCost ?? "");
    const [transportDistanceKm, setTransportDistanceKm] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportDistanceKm != null ? String(initialDraft.transportDistanceKm) : "");
    const [transportDescription, setTransportDescription] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.transportDescription ?? "");
    const [transportExpenses, setTransportExpenses] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        const out = {};
        if (initialDraft?.transportExpenses && typeof initialDraft.transportExpenses === "object") {
            for (const [k, v] of Object.entries(initialDraft.transportExpenses)){
                if (v != null && String(v).trim() !== "") out[k] = String(v);
            }
        }
        return out;
    });
    const [showGstOverride, setShowGstOverride] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(Boolean(gstRegistered || initialDraft?.isGstApplied || Number(initialDraft?.taxRate ?? taxDefault ?? 0) > 0));
    const [items, setItems] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        if (initialDraft?.items?.length) {
            return initialDraft.items.map((it, idx)=>{
                const cfg = it.configuration ?? {};
                const snap = cfg.pricingSnapshot ?? {};
                const selectedOpts = Array.isArray(cfg.selectedOptions) ? cfg.selectedOptions.flatMap((o)=>o.id ? [
                        o.id
                    ] : []) : [];
                const ingIds = Array.isArray(cfg.ingredients) ? cfg.ingredients.flatMap((o)=>o.id ? [
                        o.id
                    ] : []) : [];
                return {
                    key: Date.now() + idx,
                    productId: it.productId ?? "",
                    pricingMode: it.pricingMode ?? String(cfg.pricingMode ?? ""),
                    quantity: it.quantity ?? "1",
                    overrideUnitPrice: snap.overrideUnitPrice != null ? String(snap.overrideUnitPrice) : "",
                    priceOverrideReason: it.priceOverrideReason ?? "",
                    packageIncludedQty: it.packageIncludedQty ?? "",
                    overageUnitPrice: it.overageUnitPrice ?? "",
                    isComplimentary: Boolean(it.isComplimentary),
                    complimentaryReason: it.complimentaryReason ?? "",
                    selectedOptionIds: selectedOpts,
                    variantId: String(cfg.variant?.id ?? ""),
                    brandId: String(cfg.brand?.id ?? ""),
                    flavourId: String(cfg.flavour?.id ?? ""),
                    ingredientIds: ingIds
                };
            });
        }
        return [
            initialLine()
        ];
    });
    const [charges, setCharges] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.additionalCharges ?? "0");
    const [discount, setDiscount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.discount ?? "0");
    const [taxRate, setTaxRate] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initialDraft?.taxRate ?? String(taxDefault));
    const [revisionReason, setRevisionReason] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const customerEvents = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>events.filter((e)=>e.customerId === customerId), [
        events,
        customerId
    ]);
    function selectCustomer(nextCustomerId) {
        setCustomerId(nextCustomerId);
        setEventId("");
        setEventTitle("");
        setEventType("");
        setEventDate("");
        setEventVenue("");
        setEventVenueAddress("");
        setEventCity("");
        setEventDistrict("");
        setEventState("Tamil Nadu");
        setEventPinCode("");
        setGuestCount("");
    }
    function applyLocationSuggestion(nextCity, nextDistrict, nextState) {
        if (transportCategoryTouched) return;
        const suggested = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["suggestTransportCategory"])({
            eventCity: nextCity,
            eventDistrict: nextDistrict,
            eventState: nextState,
            operatingCity,
            operatingState
        });
        setTransportCategory(suggested);
        setTransportIncluded(suggested !== "local");
        if (suggested === "local" && !transportCharge) {
            setTransportCharge("0");
        }
    }
    function selectEvent(nextEventId) {
        setEventId(nextEventId);
        const chosen = customerEvents.find((e)=>e.id === nextEventId);
        if (chosen) {
            setEventTitle(chosen.title);
            setEventType(chosen.eventType);
            setEventDate(chosen.eventDate ?? "");
            setEventVenue(chosen.venueName ?? "");
            setEventVenueAddress(chosen.venueAddress ?? "");
            setEventCity(chosen.city ?? "");
            setEventDistrict(chosen.district ?? "");
            setEventState(chosen.state ?? "Tamil Nadu");
            setEventPinCode(chosen.pinCode ?? "");
            setGuestCount(chosen.guestCount ? String(chosen.guestCount) : "");
            applyLocationSuggestion(chosen.city ?? "", chosen.district ?? "", chosen.state ?? "Tamil Nadu");
        }
    }
    const totalText = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        try {
            const lineTotalsPaise = items.map((item)=>{
                const product = products.find((row)=>row.id === item.productId);
                if (!product) return 0n;
                return previewLine(product, item, orderPricingTier).totalPaise;
            });
            const totals = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$pricing$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["calculateQuotationTotalsPaise"])({
                lineTotalsPaise,
                transportChargePaise: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parsePaise"])(transportCharge || "0", "Transport charge"),
                additionalChargesPaise: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parsePaise"])(charges || "0", "Charges"),
                discountPaise: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parsePaise"])(discount || "0", "Discount"),
                taxRateMilliPercent: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseTaxRateMilliPercent"])(showGstOverride ? taxRate || "0" : "0", "Tax rate")
            });
            return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatInrFromPaise"])(totals.totalAmountPaise);
        } catch  {
            return "—";
        }
    }, [
        items,
        products,
        orderPricingTier,
        transportCharge,
        charges,
        discount,
        taxRate,
        showGstOverride
    ]);
    function updateItem(key, patch) {
        setItems((current)=>current.map((item)=>item.key === key ? {
                    ...item,
                    ...patch
                } : item));
    }
    function submit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onSubmit({
            ...isRevise ? {
                expectedRevisionNumber: initialDraft?.revisionNumber,
                revisionReason
            } : {},
            ...initialDraft?.parentQuotationId ? {
                parentQuotationId: initialDraft.parentQuotationId
            } : {},
            orderPricingTier,
            customerId,
            eventId: eventId || undefined,
            eventTitle,
            eventType,
            eventDate,
            tamilYearName: tamilYearName || undefined,
            tamilMonth: tamilMonth || undefined,
            tamilDay: tamilDay ?? undefined,
            tamilDateDisplay: tamilDateDisplay || undefined,
            dateInputMode,
            rawDateInput: rawDateInput || undefined,
            eventVenue,
            eventVenueAddress,
            eventCity,
            eventDistrict,
            eventState,
            eventPinCode,
            guestCount: guestCount ? Number(guestCount) : undefined,
            transportCategory,
            transportIncluded: transportIncluded || Number(transportCharge || 0) > 0,
            transportCharge: transportCharge || "0",
            transportInternalCost: transportInternalCost || undefined,
            transportDistanceKm: transportDistanceKm ? Number(transportDistanceKm) : undefined,
            transportDescription: transportDescription || undefined,
            transportExpenses,
            isGstApplied: showGstOverride,
            additionalCharges: charges,
            discount,
            taxRate: showGstOverride ? taxRate : "0",
            notes: String(form.get("notes") ?? ""),
            terms: String(form.get("terms") ?? ""),
            allowCustomerEdits: form.get("allowCustomerEdits") === "on",
            items: items.filter((item)=>item.productId).map((item)=>({
                    productId: item.productId,
                    pricingMode: item.pricingMode || undefined,
                    quantity: item.quantity,
                    overrideUnitPrice: item.overrideUnitPrice || undefined,
                    priceOverrideReason: item.priceOverrideReason || undefined,
                    packageIncludedQty: item.packageIncludedQty || undefined,
                    overageUnitPrice: item.overageUnitPrice || undefined,
                    isComplimentary: item.isComplimentary,
                    complimentaryReason: item.isComplimentary ? item.complimentaryReason || undefined : undefined,
                    selectedOptionIds: item.selectedOptionIds.length ? item.selectedOptionIds : undefined,
                    variantId: item.variantId || undefined,
                    brandId: item.brandId || undefined,
                    flavourId: item.flavourId || undefined,
                    ingredientIds: item.ingredientIds
                }))
        });
    }
    const dualDateValue = {
        eventDate,
        tamilYearName,
        tamilMonth,
        tamilDay,
        tamilDateDisplay,
        dateInputMode,
        rawDateInput
    };
    function handleDualDateChange(next) {
        setEventDate(next.eventDate);
        setTamilYearName(next.tamilYearName);
        setTamilMonth(next.tamilMonth);
        setTamilDay(next.tamilDay);
        setTamilDateDisplay(next.tamilDateDisplay);
        setDateInputMode(next.dateInputMode);
        setRawDateInput(next.rawDateInput);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
        onSubmit: submit,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "modal-body",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-grid",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field span-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: [
                                            "Order Type / Pricing Tier ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                style: {
                                                    color: "#a65351"
                                                },
                                                children: "*"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 524,
                                                columnNumber: 69
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 524,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "select-field",
                                        value: orderPricingTier,
                                        onChange: (e)=>setOrderPricingTier(e.target.value === "caterer" ? "caterer" : "client"),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "client",
                                                children: "Client / Party Order (Standard Client Rate)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 530,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "caterer",
                                                children: "Caterers Order (Caterers Wholesale Rate)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 531,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 525,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-help",
                                        children: "Automatically applies Client or Caterers rates from the Royal Treats price list (Ice Cream bulk packs remain fixed rate)."
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 533,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 523,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: [
                                            "Customer ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                style: {
                                                    color: "#a65351"
                                                },
                                                children: "*"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 536,
                                                columnNumber: 52
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 536,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "select-field",
                                        value: customerId,
                                        onChange: (event)=>selectCustomer(event.target.value),
                                        required: true,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "",
                                                children: "Choose a customer…"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 538,
                                                columnNumber: 15
                                            }, this),
                                            customers.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                    value: row.id,
                                                    children: [
                                                        row.name,
                                                        row.city ? ` · ${row.city}` : "",
                                                        row.mobile ? ` · ${row.mobile}` : ""
                                                    ]
                                                }, row.id, true, {
                                                    fileName: "[project]/src/components/quote-builder.tsx",
                                                    lineNumber: 539,
                                                    columnNumber: 39
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 537,
                                        columnNumber: 13
                                    }, this),
                                    customers.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "field-help",
                                        children: "Add a customer before creating a quotation."
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 541,
                                        columnNumber: 39
                                    }, this) : null
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 535,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Event (optional)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 544,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "select-field",
                                        value: eventId,
                                        onChange: (event)=>selectEvent(event.target.value),
                                        disabled: !customerId,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "",
                                                children: customerId ? customerEvents.length ? "Select an event or enter details below…" : "No saved events yet — enter below" : "Choose customer first…"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 546,
                                                columnNumber: 15
                                            }, this),
                                            customerEvents.map((ev)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                    value: ev.id,
                                                    children: [
                                                        ev.title,
                                                        ev.eventDate ? ` · ${ev.eventDate}` : "",
                                                        ev.city ? ` · ${ev.city}` : ""
                                                    ]
                                                }, ev.id, true, {
                                                    fileName: "[project]/src/components/quote-builder.tsx",
                                                    lineNumber: 547,
                                                    columnNumber: 43
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 545,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 543,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Event title"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 550,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventTitle,
                                        onChange: (e)=>setEventTitle(e.target.value),
                                        placeholder: "e.g. Aarav 1st Birthday"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 550,
                                        columnNumber: 89
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 550,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Event type"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 551,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventType,
                                        onChange: (e)=>setEventType(e.target.value),
                                        placeholder: "Birthday, wedding, corporate…"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 551,
                                        columnNumber: 88
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 551,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$dual$2d$date$2d$picker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DualDatePicker"], {
                                value: dualDateValue,
                                onChange: handleDualDateChange
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 552,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Guest count"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 553,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        type: "number",
                                        min: "1",
                                        step: "1",
                                        value: guestCount,
                                        onChange: (e)=>setGuestCount(e.target.value),
                                        placeholder: "Optional"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 553,
                                        columnNumber: 89
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 553,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Event venue"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 554,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventVenue,
                                        onChange: (e)=>setEventVenue(e.target.value),
                                        placeholder: "Hall or venue name"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 554,
                                        columnNumber: 89
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 554,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "City"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 555,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventCity,
                                        onChange: (e)=>{
                                            setEventCity(e.target.value);
                                            applyLocationSuggestion(e.target.value, eventDistrict, eventState);
                                        },
                                        placeholder: "Coimbatore, Karaikudi, Chennai…"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 555,
                                        columnNumber: 82
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 555,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "District"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 556,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventDistrict,
                                        onChange: (e)=>{
                                            setEventDistrict(e.target.value);
                                            applyLocationSuggestion(eventCity, e.target.value, eventState);
                                        },
                                        placeholder: "e.g. Coimbatore, Sivaganga"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 556,
                                        columnNumber: 86
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 556,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "State"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 557,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventState,
                                        onChange: (e)=>{
                                            setEventState(e.target.value);
                                            applyLocationSuggestion(eventCity, eventDistrict, e.target.value);
                                        },
                                        placeholder: "Tamil Nadu"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 557,
                                        columnNumber: 83
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 557,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "PIN code"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 558,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventPinCode,
                                        onChange: (e)=>setEventPinCode(e.target.value),
                                        placeholder: "641108"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 558,
                                        columnNumber: 86
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 558,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Venue address"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 559,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: eventVenueAddress,
                                        onChange: (e)=>setEventVenueAddress(e.target.value),
                                        placeholder: "Street, landmark, area"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 559,
                                        columnNumber: 91
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 559,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 522,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            margin: "23px 0 10px"
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "field-label",
                                        style: {
                                            margin: 0
                                        },
                                        children: "Treats & counters"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 563,
                                        columnNumber: 16
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "field-help",
                                        children: "Customize pricing mode, event rate, package qty, options or complimentary status per line."
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 563,
                                        columnNumber: 94
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 563,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "button button-secondary button-small",
                                type: "button",
                                onClick: ()=>setItems((current)=>[
                                            ...current,
                                            initialLine(Date.now() + current.length)
                                        ]),
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Icon"], {
                                        name: "plus",
                                        size: 13
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 564,
                                        columnNumber: 176
                                    }, this),
                                    " Add item"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 564,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 562,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            display: "grid",
                            gap: 10
                        },
                        children: items.map((item, index)=>{
                            const product = products.find((row)=>row.id === item.productId);
                            const effectiveMode = item.pricingMode || product?.pricingMode || "fixed";
                            const preview = product ? previewLine(product, item, orderPricingTier) : {
                                unitText: "₹0",
                                totalPaise: 0n,
                                label: "serving"
                            };
                            const tierRateForDisplay = (row)=>orderPricingTier === "caterer" && row.catererPrice != null ? row.catererPrice : row.basePrice;
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    padding: 13,
                                    border: "1px solid #eee8de",
                                    borderRadius: 8,
                                    background: item.isComplimentary ? "#faf8f1" : "#fffefa"
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: "grid",
                                            gridTemplateColumns: "minmax(0,1fr) 105px 34px",
                                            gap: 8,
                                            alignItems: "end"
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "field-label",
                                                        children: [
                                                            "Counter & product ",
                                                            index + 1
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 578,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$counter$2d$product$2d$picker$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["CounterProductPicker"], {
                                                        products: products,
                                                        selectedId: item.productId,
                                                        orderPricingTier: orderPricingTier,
                                                        onSelect: (selected)=>{
                                                            const fullProd = products.find((row)=>row.id === selected.id);
                                                            const defaultOptIds = fullProd?.optionGroups?.flatMap((g)=>g.options.filter((o)=>o.isDefault && o.isAvailable !== false).map((o)=>o.id)) ?? [];
                                                            updateItem(item.key, {
                                                                productId: selected.id,
                                                                pricingMode: fullProd?.pricingMode ?? "fixed",
                                                                quantity: fullProd?.minQuantity ?? (fullProd?.pricingMode === "per_serving" && guestCount ? guestCount : "1"),
                                                                overrideUnitPrice: "",
                                                                priceOverrideReason: "",
                                                                packageIncludedQty: fullProd?.defaultPackageQty ?? "",
                                                                overageUnitPrice: fullProd?.overageUnitPrice ?? "",
                                                                isComplimentary: false,
                                                                complimentaryReason: "",
                                                                selectedOptionIds: defaultOptIds,
                                                                variantId: "",
                                                                brandId: "",
                                                                flavourId: "",
                                                                ingredientIds: []
                                                            });
                                                        }
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 579,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 577,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "field-label",
                                                        children: "Quantity"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 605,
                                                        columnNumber: 26
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: "field",
                                                        type: "number",
                                                        min: product?.minQuantity ?? "0.01",
                                                        max: product?.maxQuantity ?? undefined,
                                                        step: "0.01",
                                                        value: item.quantity,
                                                        onChange: (event)=>updateItem(item.key, {
                                                                quantity: event.target.value
                                                            }),
                                                        required: true
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 605,
                                                        columnNumber: 71
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 605,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                className: "icon-button",
                                                type: "button",
                                                "aria-label": "Remove item",
                                                title: "Remove item",
                                                onClick: ()=>setItems((current)=>current.length > 1 ? current.filter((row)=>row.key !== item.key) : [
                                                            initialLine()
                                                        ]),
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Icon"], {
                                                    name: "close",
                                                    size: 14
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/quote-builder.tsx",
                                                    lineNumber: 606,
                                                    columnNumber: 234
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 606,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 576,
                                        columnNumber: 17
                                    }, this),
                                    product ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                                                style: {
                                                    marginTop: 9
                                                },
                                                open: Boolean(item.overrideUnitPrice || effectiveMode === "bulk_package" || effectiveMode === "custom"),
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                                        style: {
                                                            color: "#77685d",
                                                            cursor: "pointer",
                                                            fontSize: 12,
                                                            fontWeight: 600
                                                        },
                                                        children: [
                                                            "Adjust pricing method / custom rate ",
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    color: "#8c7758",
                                                                    fontWeight: 400
                                                                },
                                                                children: [
                                                                    "(",
                                                                    PRICING_MODE_LABELS.find((m)=>m.value === effectiveMode)?.label ?? effectiveMode,
                                                                    ")"
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 613,
                                                                columnNumber: 61
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 612,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "form-grid",
                                                        style: {
                                                            marginTop: 8
                                                        },
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                className: "form-field",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        className: "field-label",
                                                                        children: "Pricing method"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 616,
                                                                        columnNumber: 55
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                                        className: "select-field",
                                                                        value: effectiveMode,
                                                                        onChange: (e)=>updateItem(item.key, {
                                                                                pricingMode: e.target.value
                                                                            }),
                                                                        children: PRICING_MODE_LABELS.map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                                value: m.value,
                                                                                children: m.label
                                                                            }, m.value, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 617,
                                                                                columnNumber: 59
                                                                            }, this))
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 616,
                                                                        columnNumber: 106
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 616,
                                                                columnNumber: 25
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                className: "form-field",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        className: "field-label",
                                                                        children: "Custom rate (INR, optional)"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 619,
                                                                        columnNumber: 55
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                        className: "field",
                                                                        type: "number",
                                                                        min: "0",
                                                                        step: "0.01",
                                                                        value: item.overrideUnitPrice,
                                                                        placeholder: `Catalog: ${tierRateForDisplay(product)}`,
                                                                        onChange: (e)=>updateItem(item.key, {
                                                                                overrideUnitPrice: e.target.value
                                                                            })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 619,
                                                                        columnNumber: 119
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 619,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 615,
                                                        columnNumber: 23
                                                    }, this),
                                                    effectiveMode === "bulk_package" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                className: "form-grid",
                                                                style: {
                                                                    marginTop: 9
                                                                },
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                        className: "form-field",
                                                                        children: [
                                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                className: "field-label",
                                                                                children: "Included quantity in package"
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 624,
                                                                                columnNumber: 59
                                                                            }, this),
                                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                                className: "field",
                                                                                type: "number",
                                                                                min: "0.01",
                                                                                step: "0.01",
                                                                                value: item.packageIncludedQty,
                                                                                placeholder: "e.g. 500",
                                                                                onChange: (e)=>updateItem(item.key, {
                                                                                        packageIncludedQty: e.target.value
                                                                                    })
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 624,
                                                                                columnNumber: 124
                                                                            }, this)
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 624,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                        className: "form-field",
                                                                        children: [
                                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                className: "field-label",
                                                                                children: "Extra unit rate (INR)"
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 625,
                                                                                columnNumber: 59
                                                                            }, this),
                                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                                className: "field",
                                                                                type: "number",
                                                                                min: "0",
                                                                                step: "0.01",
                                                                                value: item.overageUnitPrice,
                                                                                placeholder: "e.g. 18",
                                                                                onChange: (e)=>updateItem(item.key, {
                                                                                        overageUnitPrice: e.target.value
                                                                                    })
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 625,
                                                                                columnNumber: 117
                                                                            }, this)
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 625,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 623,
                                                                columnNumber: 27
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                className: "field-help",
                                                                style: {
                                                                    marginTop: 6
                                                                },
                                                                children: "Bulk package charges a flat package fee up to Included Qty. For rate × quantity (e.g. 710 × 21), choose “Quantity based”."
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 627,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 622,
                                                        columnNumber: 25
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 611,
                                                columnNumber: 21
                                            }, this),
                                            product.optionGroups?.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gap: 9,
                                                    marginTop: 10
                                                },
                                                children: product.optionGroups.map((group)=>{
                                                    const availOpts = group.options.filter((o)=>o.isAvailable !== false);
                                                    if (group.selectionType === "single") {
                                                        const selectedSingle = availOpts.find((o)=>item.selectedOptionIds.includes(o.id))?.id ?? "";
                                                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                            className: "form-field",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "field-label",
                                                                    children: [
                                                                        group.name,
                                                                        group.isRequired ? " *" : ""
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/src/components/quote-builder.tsx",
                                                                    lineNumber: 640,
                                                                    columnNumber: 33
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                                    className: "select-field",
                                                                    required: group.isRequired,
                                                                    value: selectedSingle,
                                                                    onChange: (e)=>{
                                                                        const groupOptIds = new Set(availOpts.map((o)=>o.id));
                                                                        const next = item.selectedOptionIds.filter((id)=>!groupOptIds.has(id));
                                                                        if (e.target.value) next.push(e.target.value);
                                                                        updateItem(item.key, {
                                                                            selectedOptionIds: next
                                                                        });
                                                                    },
                                                                    children: [
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                            value: "",
                                                                            children: [
                                                                                "Choose ",
                                                                                group.name,
                                                                                "…"
                                                                            ]
                                                                        }, void 0, true, {
                                                                            fileName: "[project]/src/components/quote-builder.tsx",
                                                                            lineNumber: 647,
                                                                            columnNumber: 35
                                                                        }, this),
                                                                        availOpts.map((opt)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                                value: opt.id,
                                                                                children: [
                                                                                    opt.name,
                                                                                    Number(opt.priceDelta) ? ` (${Number(opt.priceDelta) > 0 ? "+" : ""}${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatCurrency"])(opt.priceDelta)})` : ""
                                                                                ]
                                                                            }, opt.id, true, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 648,
                                                                                columnNumber: 59
                                                                            }, this))
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/src/components/quote-builder.tsx",
                                                                    lineNumber: 641,
                                                                    columnNumber: 33
                                                                }, this)
                                                            ]
                                                        }, group.id, true, {
                                                            fileName: "[project]/src/components/quote-builder.tsx",
                                                            lineNumber: 639,
                                                            columnNumber: 31
                                                        }, this);
                                                    }
                                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                className: "field-label",
                                                                children: [
                                                                    group.name,
                                                                    group.maxSelections ? ` (select ${group.minSelections}–${group.maxSelections})` : ""
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 655,
                                                                columnNumber: 31
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    display: "flex",
                                                                    flexWrap: "wrap",
                                                                    gap: 7
                                                                },
                                                                children: availOpts.map((opt)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                        style: {
                                                                            display: "inline-flex",
                                                                            alignItems: "center",
                                                                            gap: 5,
                                                                            padding: "5px 10px",
                                                                            border: "1px solid #eee8de",
                                                                            borderRadius: 20,
                                                                            color: "#5b5049",
                                                                            background: "#fbf9f4",
                                                                            fontSize: 12
                                                                        },
                                                                        children: [
                                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                                type: "checkbox",
                                                                                checked: item.selectedOptionIds.includes(opt.id),
                                                                                onChange: (e)=>{
                                                                                    const next = e.target.checked ? [
                                                                                        ...item.selectedOptionIds,
                                                                                        opt.id
                                                                                    ] : item.selectedOptionIds.filter((id)=>id !== opt.id);
                                                                                    updateItem(item.key, {
                                                                                        selectedOptionIds: next
                                                                                    });
                                                                                }
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                                lineNumber: 659,
                                                                                columnNumber: 37
                                                                            }, this),
                                                                            opt.name,
                                                                            Number(opt.priceDelta) ? ` · ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatCurrency"])(opt.priceDelta)}` : ""
                                                                        ]
                                                                    }, opt.id, true, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 658,
                                                                        columnNumber: 35
                                                                    }, this))
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 656,
                                                                columnNumber: 31
                                                            }, this)
                                                        ]
                                                    }, group.id, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 654,
                                                        columnNumber: 29
                                                    }, this);
                                                })
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 633,
                                                columnNumber: 23
                                            }, this) : null,
                                            product.variants.length || product.brands.length || product.flavours.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
                                                    gap: 8,
                                                    marginTop: 9
                                                },
                                                children: [
                                                    product.variants.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                className: "field-label",
                                                                children: "Variant"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 676,
                                                                columnNumber: 57
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                                className: "select-field",
                                                                value: item.variantId,
                                                                onChange: (event)=>updateItem(item.key, {
                                                                        variantId: event.target.value
                                                                    }),
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                        value: "",
                                                                        children: "Standard"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 676,
                                                                        columnNumber: 235
                                                                    }, this),
                                                                    product.variants.filter((option)=>option.isAvailable !== false).map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                            value: option.id,
                                                                            children: [
                                                                                option.name,
                                                                                Number(option.priceModifier) ? ` (+${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatCurrency"])(option.priceModifier)})` : ""
                                                                            ]
                                                                        }, option.id, true, {
                                                                            fileName: "[project]/src/components/quote-builder.tsx",
                                                                            lineNumber: 676,
                                                                            columnNumber: 352
                                                                        }, this))
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 676,
                                                                columnNumber: 101
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 676,
                                                        columnNumber: 50
                                                    }, this) : null,
                                                    product.brands.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                className: "field-label",
                                                                children: "Brand"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 677,
                                                                columnNumber: 55
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                                className: "select-field",
                                                                value: item.brandId,
                                                                onChange: (event)=>updateItem(item.key, {
                                                                        brandId: event.target.value
                                                                    }),
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                        value: "",
                                                                        children: "Choose brand…"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 677,
                                                                        columnNumber: 227
                                                                    }, this),
                                                                    product.brands.filter((option)=>option.isAvailable !== false).map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                            value: option.id,
                                                                            children: option.name
                                                                        }, option.id, false, {
                                                                            fileName: "[project]/src/components/quote-builder.tsx",
                                                                            lineNumber: 677,
                                                                            columnNumber: 347
                                                                        }, this))
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 677,
                                                                columnNumber: 97
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 677,
                                                        columnNumber: 48
                                                    }, this) : null,
                                                    product.flavours.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                className: "field-label",
                                                                children: "Flavour"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 678,
                                                                columnNumber: 57
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                                className: "select-field",
                                                                value: item.flavourId,
                                                                onChange: (event)=>updateItem(item.key, {
                                                                        flavourId: event.target.value
                                                                    }),
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                        value: "",
                                                                        children: "Choose flavour…"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 678,
                                                                        columnNumber: 235
                                                                    }, this),
                                                                    product.flavours.filter((option)=>option.isAvailable !== false).map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                                            value: option.id,
                                                                            children: option.name
                                                                        }, option.id, false, {
                                                                            fileName: "[project]/src/components/quote-builder.tsx",
                                                                            lineNumber: 678,
                                                                            columnNumber: 359
                                                                        }, this))
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 678,
                                                                columnNumber: 101
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 678,
                                                        columnNumber: 50
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 675,
                                                columnNumber: 102
                                            }, this) : null,
                                            product.ingredients.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                                                style: {
                                                    marginTop: 9
                                                },
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                                        style: {
                                                            color: "#77685d",
                                                            cursor: "pointer",
                                                            fontSize: 12,
                                                            fontWeight: 600
                                                        },
                                                        children: [
                                                            "Customize ingredients ",
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    color: "#8c7758",
                                                                    fontWeight: 400
                                                                },
                                                                children: [
                                                                    "(",
                                                                    item.ingredientIds.length,
                                                                    " selected)"
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 682,
                                                                columnNumber: 133
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 682,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            flexWrap: "wrap",
                                                            gap: 7,
                                                            paddingTop: 9
                                                        },
                                                        children: product.ingredients.filter((option)=>option.isAvailable !== false).map((option)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                                style: {
                                                                    display: "inline-flex",
                                                                    alignItems: "center",
                                                                    gap: 5,
                                                                    padding: "5px 10px",
                                                                    border: "1px solid #eee8de",
                                                                    borderRadius: 20,
                                                                    color: "#5b5049",
                                                                    background: "#fbf9f4",
                                                                    fontSize: 12
                                                                },
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                        type: "checkbox",
                                                                        checked: item.ingredientIds.includes(option.id),
                                                                        onChange: (event)=>updateItem(item.key, {
                                                                                ingredientIds: event.target.checked ? [
                                                                                    ...item.ingredientIds,
                                                                                    option.id
                                                                                ] : item.ingredientIds.filter((id)=>id !== option.id)
                                                                            })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                                        lineNumber: 685,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    option.name,
                                                                    Number(option.price) ? ` · ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatCurrency"])(option.price)}` : ""
                                                                ]
                                                            }, option.id, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 684,
                                                                columnNumber: 111
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 683,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 681,
                                                columnNumber: 51
                                            }, this) : null,
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    gap: 8,
                                                    marginTop: 10,
                                                    paddingTop: 8,
                                                    borderTop: "1px dashed #eee8de"
                                                },
                                                children: [
                                                    product.allowComplimentary !== false ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                        style: {
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: 6,
                                                            color: "#5b5049",
                                                            fontSize: 12
                                                        },
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                type: "checkbox",
                                                                checked: item.isComplimentary,
                                                                onChange: (e)=>updateItem(item.key, {
                                                                        isComplimentary: e.target.checked
                                                                    })
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 694,
                                                                columnNumber: 27
                                                            }, this),
                                                            "Complimentary counter (₹0)"
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 693,
                                                        columnNumber: 25
                                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {}, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 697,
                                                        columnNumber: 27
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            color: "#7b7068",
                                                            fontSize: 12
                                                        },
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                children: [
                                                                    preview.unitText,
                                                                    " / ",
                                                                    preview.label
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 699,
                                                                columnNumber: 25
                                                            }, this),
                                                            " · ",
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                                                style: {
                                                                    color: item.isComplimentary ? "#4e6f52" : "#423633"
                                                                },
                                                                children: item.isComplimentary ? "COMPLIMENTARY (₹0)" : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatInrFromPaise"])(preview.totalPaise)
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                                lineNumber: 701,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 698,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 691,
                                                columnNumber: 21
                                            }, this),
                                            item.isComplimentary ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "field",
                                                style: {
                                                    marginTop: 8
                                                },
                                                value: item.complimentaryReason,
                                                onChange: (e)=>updateItem(item.key, {
                                                        complimentaryReason: e.target.value
                                                    }),
                                                placeholder: "Complimentary reason (optional, e.g. Wedding package goodwill)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 707,
                                                columnNumber: 23
                                            }, this) : null
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 610,
                                        columnNumber: 19
                                    }, this) : null
                                ]
                            }, item.key, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 575,
                                columnNumber: 15
                            }, this);
                        })
                    }, void 0, false, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 566,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            marginTop: 18,
                            padding: 14,
                            border: "1px solid #e8d9bc",
                            borderRadius: 8,
                            background: "#faf1df"
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 10,
                                    marginBottom: 10
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "field-label",
                                                style: {
                                                    margin: 0,
                                                    color: "#550F1E"
                                                },
                                                children: "Transport & Logistics"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 719,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "field-help",
                                                children: [
                                                    "Auto-suggested from event location vs ",
                                                    operatingCity,
                                                    ". You can override any field manually."
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 720,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 718,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        style: {
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            fontSize: 12,
                                            color: "#2a181b"
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "checkbox",
                                                checked: transportIncluded,
                                                onChange: (e)=>{
                                                    setTransportIncluded(e.target.checked);
                                                    if (!e.target.checked && transportCategory === "local") setTransportCharge("0");
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 723,
                                                columnNumber: 15
                                            }, this),
                                            "Show transport on quote"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 722,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 717,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "form-grid",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "form-field",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "field-label",
                                                children: "Transport category"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 736,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                                className: "select-field",
                                                value: transportCategory,
                                                onChange: (e)=>{
                                                    const nextCat = e.target.value;
                                                    setTransportCategoryTouched(true);
                                                    setTransportCategory(nextCat);
                                                    if (nextCat === "local") {
                                                        setTransportIncluded(false);
                                                        setTransportCharge("0");
                                                    } else {
                                                        setTransportIncluded(true);
                                                    }
                                                },
                                                children: Object.keys(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TRANSPORT_CATEGORY_LABELS"]).map((key)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                        value: key,
                                                        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TRANSPORT_CATEGORY_LABELS"][key]
                                                    }, key, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 753,
                                                        columnNumber: 19
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 737,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 735,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "form-field",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "field-label",
                                                children: "Customer transport charge (INR)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 758,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "field",
                                                type: "number",
                                                min: "0",
                                                step: "0.01",
                                                value: transportCharge,
                                                onChange: (e)=>{
                                                    setTransportCharge(e.target.value);
                                                    if (Number(e.target.value || 0) > 0) setTransportIncluded(true);
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 759,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 757,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "form-field",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "field-label",
                                                children: "Distance (km, optional)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 772,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "field",
                                                type: "number",
                                                min: "0",
                                                step: "1",
                                                value: transportDistanceKm,
                                                onChange: (e)=>setTransportDistanceKm(e.target.value),
                                                placeholder: "e.g. 180"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 773,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 771,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "form-field",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "field-label",
                                                children: "Internal estimated cost (admin only)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 784,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "field",
                                                type: "number",
                                                min: "0",
                                                step: "0.01",
                                                value: transportInternalCost,
                                                onChange: (e)=>setTransportInternalCost(e.target.value),
                                                placeholder: "Optional internal cost"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 785,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 783,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "form-field span-2",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "field-label",
                                                children: "Transport notes / description"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 796,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "field",
                                                value: transportDescription,
                                                onChange: (e)=>setTransportDescription(e.target.value),
                                                placeholder: "e.g. Tempo traveller + ice box logistics to Karaikudi"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 797,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 795,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 734,
                                columnNumber: 11
                            }, this),
                            transportCategory === "outstation" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    marginTop: 10
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "field-label",
                                        style: {
                                            marginBottom: 6
                                        },
                                        children: "Optional outstation expense breakdown (INR)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 807,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "form-grid",
                                        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$transport$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TRANSPORT_EXPENSE_FIELDS"].map((field)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                                className: "form-field",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "field-help",
                                                        children: field.label
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 811,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: "field",
                                                        type: "number",
                                                        min: "0",
                                                        step: "0.01",
                                                        value: transportExpenses[field.key] ?? "",
                                                        onChange: (e)=>setTransportExpenses((prev)=>({
                                                                    ...prev,
                                                                    [field.key]: e.target.value
                                                                })),
                                                        placeholder: "0.00"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/quote-builder.tsx",
                                                        lineNumber: 812,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, field.key, true, {
                                                fileName: "[project]/src/components/quote-builder.tsx",
                                                lineNumber: 810,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 808,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 806,
                                columnNumber: 13
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 716,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-grid",
                        style: {
                            marginTop: 17
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Additional charges (INR)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 831,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        type: "number",
                                        min: "0",
                                        step: "0.01",
                                        value: charges,
                                        onChange: (event)=>setCharges(event.target.value)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 831,
                                        columnNumber: 102
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 831,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Discount (INR)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 832,
                                        columnNumber: 41
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        type: "number",
                                        min: "0",
                                        step: "0.01",
                                        value: discount,
                                        onChange: (event)=>setDiscount(event.target.value)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 832,
                                        columnNumber: 92
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 832,
                                columnNumber: 11
                            }, this),
                            showGstOverride ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "GST / Tax rate (%)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 835,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        type: "number",
                                        min: "0",
                                        max: "100",
                                        step: "0.001",
                                        value: taxRate,
                                        onChange: (event)=>setTaxRate(event.target.value)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 836,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 834,
                                columnNumber: 13
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "form-field",
                                style: {
                                    display: "flex",
                                    alignItems: "end",
                                    paddingBottom: 4
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: "button button-quiet button-small",
                                    onClick: ()=>setShowGstOverride(true),
                                    children: "Non-GST billing (Add GST manually)"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/quote-builder.tsx",
                                    lineNumber: 840,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 839,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "form-field",
                                style: {
                                    display: "flex",
                                    alignItems: "end",
                                    paddingBottom: 4
                                },
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    style: {
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 7,
                                        color: "#5b5049",
                                        fontSize: 12
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            name: "allowCustomerEdits",
                                            type: "checkbox",
                                            defaultChecked: initialDraft?.allowCustomerEdits
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/quote-builder.tsx",
                                            lineNumber: 849,
                                            columnNumber: 201
                                        }, this),
                                        " Allow quantity changes through customer link"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/quote-builder.tsx",
                                    lineNumber: 849,
                                    columnNumber: 104
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 849,
                                columnNumber: 11
                            }, this),
                            isRevise ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field span-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Reason for revision *"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 851,
                                        columnNumber: 50
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: revisionReason,
                                        onChange: (e)=>setRevisionReason(e.target.value),
                                        required: true,
                                        minLength: 3,
                                        placeholder: "e.g. Revised total from ₹50,000 to ₹40,000 after removing extra counter"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 851,
                                        columnNumber: 108
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 851,
                                columnNumber: 13
                            }, this) : null,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field span-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Notes for the customer"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 853,
                                        columnNumber: 48
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                        className: "textarea-field",
                                        name: "notes",
                                        defaultValue: initialDraft?.notes ?? "",
                                        placeholder: "A warm note or service detail…"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 853,
                                        columnNumber: 107
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 853,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "form-field span-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "field-label",
                                        children: "Terms & conditions"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 854,
                                        columnNumber: 48
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                        className: "textarea-field",
                                        name: "terms",
                                        defaultValue: initialDraft?.terms ?? "",
                                        placeholder: "Payment and booking terms"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/quote-builder.tsx",
                                        lineNumber: 854,
                                        columnNumber: 107
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 854,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 830,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/quote-builder.tsx",
                lineNumber: 521,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: "13px 22px",
                    borderTop: "1px solid #f0ece5",
                    background: "#fbf9f4"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                style: {
                                    color: "#6b5549",
                                    fontSize: 12
                                },
                                children: "Live estimate · server recalculates on save"
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 858,
                                columnNumber: 14
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    color: "#550F1E",
                                    fontSize: 20,
                                    fontWeight: 700,
                                    fontVariantNumeric: "tabular-nums"
                                },
                                children: totalText
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 858,
                                columnNumber: 113
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 858,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "button button-primary",
                        type: "submit",
                        disabled: saving || !customerId || items.some((item)=>!item.productId) || isRevise && revisionReason.trim().length < 3,
                        children: [
                            saving ? "Saving…" : isRevise ? `Save Revision ${(initialDraft?.revisionNumber ?? 1) + 1}` : "Create quotation",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Icon"], {
                                name: "arrow",
                                size: 14
                            }, void 0, false, {
                                fileName: "[project]/src/components/quote-builder.tsx",
                                lineNumber: 859,
                                columnNumber: 302
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/quote-builder.tsx",
                        lineNumber: 859,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/quote-builder.tsx",
                lineNumber: 857,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/quote-builder.tsx",
        lineNumber: 520,
        columnNumber: 5
    }, this);
}
}),
];

//# sourceMappingURL=src_components_quote-builder_tsx_0fkej0z01q5b7._.js.map
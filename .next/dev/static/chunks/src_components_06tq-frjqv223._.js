(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/counter-product-picker.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CounterProductPicker",
    ()=>CounterProductPicker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/icons.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/format.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function CounterProductPicker({ products, selectedId, orderPricingTier, onSelect, placeholder = "Select counter & product (type to search)…" }) {
    _s();
    const listboxId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"])();
    const containerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const selectedProduct = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "CounterProductPicker.useMemo[selectedProduct]": ()=>products.find({
                "CounterProductPicker.useMemo[selectedProduct]": (p)=>p.id === selectedId
            }["CounterProductPicker.useMemo[selectedProduct]"]) ?? null
    }["CounterProductPicker.useMemo[selectedProduct]"], [
        products,
        selectedId
    ]);
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [query, setQuery] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [activeCategory, setActiveCategory] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const availableProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "CounterProductPicker.useMemo[availableProducts]": ()=>products.filter({
                "CounterProductPicker.useMemo[availableProducts]": (p)=>p.isAvailable || p.id === selectedId
            }["CounterProductPicker.useMemo[availableProducts]"])
    }["CounterProductPicker.useMemo[availableProducts]"], [
        products,
        selectedId
    ]);
    const categories = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "CounterProductPicker.useMemo[categories]": ()=>{
            const map = new Map();
            for (const p of availableProducts){
                const list = map.get(p.categoryName) ?? [];
                list.push(p);
                map.set(p.categoryName, list);
            }
            return Array.from(map.entries()).map({
                "CounterProductPicker.useMemo[categories]": ([name, items])=>({
                        name,
                        items
                    })
            }["CounterProductPicker.useMemo[categories]"]);
        }
    }["CounterProductPicker.useMemo[categories]"], [
        availableProducts
    ]);
    const effectiveCategory = activeCategory || selectedProduct?.categoryName || categories[0]?.name || "";
    const searchMatches = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "CounterProductPicker.useMemo[searchMatches]": ()=>{
            const q = query.trim().toLowerCase();
            if (!q) return [];
            return availableProducts.filter({
                "CounterProductPicker.useMemo[searchMatches]": (p)=>p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q) || p.flavours.some({
                        "CounterProductPicker.useMemo[searchMatches]": (f)=>f.name.toLowerCase().includes(q)
                    }["CounterProductPicker.useMemo[searchMatches]"])
            }["CounterProductPicker.useMemo[searchMatches]"]);
        }
    }["CounterProductPicker.useMemo[searchMatches]"], [
        availableProducts,
        query
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "CounterProductPicker.useEffect": ()=>{
            function handleOutside(ev) {
                if (containerRef.current && !containerRef.current.contains(ev.target)) {
                    setOpen(false);
                    setQuery("");
                }
            }
            document.addEventListener("mousedown", handleOutside);
            return ({
                "CounterProductPicker.useEffect": ()=>document.removeEventListener("mousedown", handleOutside)
            })["CounterProductPicker.useEffect"];
        }
    }["CounterProductPicker.useEffect"], []);
    function rateOf(p) {
        return orderPricingTier === "caterer" && p.catererPrice != null ? p.catererPrice : p.basePrice;
    }
    const displayValue = open ? query : selectedProduct ? `${selectedProduct.categoryName} · ${selectedProduct.name} (${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatCurrency"])(rateOf(selectedProduct))}/${selectedProduct.unitLabel})` : "";
    const childItems = categories.find((c)=>c.name === effectiveCategory)?.items ?? [];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: containerRef,
        className: "rt-picker",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "rt-picker__input-wrap",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        type: "text",
                        className: "field rt-picker__input",
                        value: displayValue,
                        placeholder: selectedProduct ? `${selectedProduct.categoryName} · ${selectedProduct.name}` : placeholder,
                        onFocus: ()=>{
                            setOpen(true);
                            setQuery("");
                            if (selectedProduct) setActiveCategory(selectedProduct.categoryName);
                        },
                        onChange: (e)=>{
                            setQuery(e.target.value);
                            if (!open) setOpen(true);
                        },
                        role: "combobox",
                        "aria-expanded": open,
                        "aria-controls": listboxId,
                        "aria-autocomplete": "list",
                        required: !selectedId
                    }, void 0, false, {
                        fileName: "[project]/src/components/counter-product-picker.tsx",
                        lineNumber: 98,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: "rt-picker__toggle",
                        "aria-label": "Toggle counter and product menu",
                        onClick: ()=>{
                            setOpen((prev)=>!prev);
                            setQuery("");
                        },
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Icon"], {
                            name: "chevron",
                            size: 14,
                            style: {
                                transform: open ? "rotate(90deg)" : "rotate(0deg)",
                                transition: "transform 0.15s"
                            }
                        }, void 0, false, {
                            fileName: "[project]/src/components/counter-product-picker.tsx",
                            lineNumber: 127,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/counter-product-picker.tsx",
                        lineNumber: 118,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/counter-product-picker.tsx",
                lineNumber: 97,
                columnNumber: 7
            }, this),
            open ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                id: listboxId,
                className: "rt-picker__dropdown",
                role: "listbox",
                children: query.trim() ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "rt-picker__search-list",
                    children: searchMatches.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rt-picker__empty",
                        children: "No matching counter items or flavours found."
                    }, void 0, false, {
                        fileName: "[project]/src/components/counter-product-picker.tsx",
                        lineNumber: 136,
                        columnNumber: 17
                    }, this) : searchMatches.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: `rt-picker__item${p.id === selectedId ? " is-selected" : ""}`,
                            onClick: ()=>{
                                onSelect(p);
                                setOpen(false);
                                setQuery("");
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "rt-picker__item-name",
                                            children: p.name
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/counter-product-picker.tsx",
                                            lineNumber: 150,
                                            columnNumber: 23
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "rt-picker__item-sub",
                                            children: [
                                                p.categoryName,
                                                p.description ? ` · ${p.description}` : ""
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/components/counter-product-picker.tsx",
                                            lineNumber: 151,
                                            columnNumber: 23
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/counter-product-picker.tsx",
                                    lineNumber: 149,
                                    columnNumber: 21
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "rt-picker__item-rate",
                                    children: [
                                        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatCurrency"])(rateOf(p)),
                                        "/",
                                        p.unitLabel
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/counter-product-picker.tsx",
                                    lineNumber: 153,
                                    columnNumber: 21
                                }, this)
                            ]
                        }, p.id, true, {
                            fileName: "[project]/src/components/counter-product-picker.tsx",
                            lineNumber: 139,
                            columnNumber: 19
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/src/components/counter-product-picker.tsx",
                    lineNumber: 134,
                    columnNumber: 13
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "rt-picker__cascade",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "rt-picker__cats",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "rt-picker__col-title",
                                    children: "1. Counter"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/counter-product-picker.tsx",
                                    lineNumber: 161,
                                    columnNumber: 17
                                }, this),
                                categories.map((cat)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `rt-picker__cat-btn${cat.name === effectiveCategory ? " is-active" : ""}`,
                                        onMouseEnter: ()=>setActiveCategory(cat.name),
                                        onClick: ()=>setActiveCategory(cat.name),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: cat.name
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/counter-product-picker.tsx",
                                                lineNumber: 170,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "rt-picker__cat-count",
                                                children: cat.items.length
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/counter-product-picker.tsx",
                                                lineNumber: 171,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, cat.name, true, {
                                        fileName: "[project]/src/components/counter-product-picker.tsx",
                                        lineNumber: 163,
                                        columnNumber: 19
                                    }, this))
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/counter-product-picker.tsx",
                            lineNumber: 160,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "rt-picker__items",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "rt-picker__col-title",
                                    children: [
                                        "2. Product (",
                                        effectiveCategory,
                                        ")"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/counter-product-picker.tsx",
                                    lineNumber: 176,
                                    columnNumber: 17
                                }, this),
                                childItems.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `rt-picker__item${p.id === selectedId ? " is-selected" : ""}`,
                                        onClick: ()=>{
                                            onSelect(p);
                                            setOpen(false);
                                            setQuery("");
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "rt-picker__item-name",
                                                        children: p.name
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/counter-product-picker.tsx",
                                                        lineNumber: 189,
                                                        columnNumber: 23
                                                    }, this),
                                                    p.description ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "rt-picker__item-sub",
                                                        children: p.description
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/counter-product-picker.tsx",
                                                        lineNumber: 190,
                                                        columnNumber: 40
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/counter-product-picker.tsx",
                                                lineNumber: 188,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "rt-picker__item-rate",
                                                children: [
                                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatCurrency"])(rateOf(p)),
                                                    "/",
                                                    p.unitLabel
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/counter-product-picker.tsx",
                                                lineNumber: 192,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, p.id, true, {
                                        fileName: "[project]/src/components/counter-product-picker.tsx",
                                        lineNumber: 178,
                                        columnNumber: 19
                                    }, this))
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/counter-product-picker.tsx",
                            lineNumber: 175,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/counter-product-picker.tsx",
                    lineNumber: 159,
                    columnNumber: 13
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/counter-product-picker.tsx",
                lineNumber: 132,
                columnNumber: 9
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/counter-product-picker.tsx",
        lineNumber: 96,
        columnNumber: 5
    }, this);
}
_s(CounterProductPicker, "mc4EZNs0LBdS2coRa88mEYK3M7Q=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"]
    ];
});
_c = CounterProductPicker;
var _c;
__turbopack_context__.k.register(_c, "CounterProductPicker");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/dual-date-picker.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DualDatePicker",
    ()=>DualDatePicker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/converter.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$parser$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/parser.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/types.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
function DualDatePicker({ value, onChange }) {
    _s();
    const [tamilExpr, setTamilExpr] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const computedTamil = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "DualDatePicker.useMemo[computedTamil]": ()=>{
            if (!value.eventDate) return null;
            try {
                return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gregorianToTamil"])(value.eventDate);
            } catch  {
                return null;
            }
        }
    }["DualDatePicker.useMemo[computedTamil]"], [
        value.eventDate
    ]);
    function handleGregorianChange(nextIso) {
        setError(null);
        if (!nextIso) {
            onChange({
                ...value,
                eventDate: "",
                tamilYearName: "",
                tamilMonth: "",
                tamilDay: null,
                tamilDateDisplay: ""
            });
            return;
        }
        try {
            const info = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["gregorianToTamil"])(nextIso);
            onChange({
                eventDate: nextIso,
                tamilYearName: info.tamilYearEn,
                tamilMonth: info.monthEn,
                tamilDay: info.day,
                tamilDateDisplay: info.formattedEn,
                dateInputMode: value.dateInputMode === "tamil" ? "both" : "gregorian",
                rawDateInput: nextIso
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Invalid date");
        }
    }
    function handleTamilSelect(monthIndex, day) {
        setError(null);
        try {
            const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
                monthIndex,
                day,
                solarYearStart: computedTamil?.solarYearStart,
                referenceGregorianDate: value.eventDate || undefined
            });
            onChange({
                eventDate: resolved.gregorianDate,
                tamilYearName: resolved.tamilDate.tamilYearEn,
                tamilMonth: resolved.tamilDate.monthEn,
                tamilDay: resolved.tamilDate.day,
                tamilDateDisplay: resolved.tamilDate.formattedEn,
                dateInputMode: "tamil",
                rawDateInput: `${resolved.tamilDate.monthEn} ${resolved.tamilDate.day}`
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Invalid Tamil date");
        }
    }
    function applyTamilExpression() {
        if (!tamilExpr.trim()) return;
        setError(null);
        const parsed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$parser$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseTamilDateExpression"])(tamilExpr);
        if (!parsed) {
            setError("Could not parse Tamil date. Try e.g. 'Thai 15' or 'தை 15'.");
            return;
        }
        try {
            const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
                ...parsed,
                referenceGregorianDate: value.eventDate || undefined
            });
            onChange({
                eventDate: resolved.gregorianDate,
                tamilYearName: resolved.tamilDate.tamilYearEn,
                tamilMonth: resolved.tamilDate.monthEn,
                tamilDay: resolved.tamilDate.day,
                tamilDateDisplay: resolved.tamilDate.formattedEn,
                dateInputMode: "tamil",
                rawDateInput: tamilExpr.trim()
            });
            setTamilExpr("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Invalid Tamil date");
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "form-field span-2",
        style: {
            padding: 12,
            border: "1px solid #e8d9bc",
            borderRadius: 8,
            background: "#fffdf8"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "field-label",
                        style: {
                            margin: 0,
                            color: "#550F1E"
                        },
                        children: "Event Date (Gregorian & Tamil Dual Calendar)"
                    }, void 0, false, {
                        fileName: "[project]/src/components/dual-date-picker.tsx",
                        lineNumber: 120,
                        columnNumber: 9
                    }, this),
                    computedTamil ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "status-pill status-approved",
                        style: {
                            fontSize: 12
                        },
                        children: [
                            computedTamil.formattedEn,
                            " · ",
                            computedTamil.monthTa,
                            " ",
                            computedTamil.day
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/dual-date-picker.tsx",
                        lineNumber: 122,
                        columnNumber: 11
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/dual-date-picker.tsx",
                lineNumber: 119,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "form-grid",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                        className: "form-field",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Gregorian date"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 129,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                className: "field",
                                type: "date",
                                value: value.eventDate,
                                onChange: (e)=>handleGregorianChange(e.target.value)
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 130,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/dual-date-picker.tsx",
                        lineNumber: 128,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-field",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Tamil month & day (Thirukanitha)"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 138,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "grid",
                                    gridTemplateColumns: "1fr 82px",
                                    gap: 6
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "select-field",
                                        value: computedTamil?.monthIndex ?? 0,
                                        onChange: (e)=>handleTamilSelect(Number(e.target.value), computedTamil?.day ?? 1),
                                        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TAMIL_MONTHS"].map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: m.index,
                                                children: [
                                                    m.en,
                                                    " (",
                                                    m.ta,
                                                    ")"
                                                ]
                                            }, m.index, true, {
                                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                                lineNumber: 146,
                                                columnNumber: 17
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/dual-date-picker.tsx",
                                        lineNumber: 140,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        type: "number",
                                        min: 1,
                                        max: computedTamil?.monthLength ?? 32,
                                        value: computedTamil?.day ?? "",
                                        placeholder: "Day",
                                        onChange: (e)=>{
                                            const d = Number(e.target.value);
                                            if (d >= 1 && d <= 32) handleTamilSelect(computedTamil?.monthIndex ?? 0, d);
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/dual-date-picker.tsx",
                                        lineNumber: 151,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 139,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/dual-date-picker.tsx",
                        lineNumber: 137,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-field span-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Or type Tamil / Tanglish date (e.g. Thai 15, தை 15, Margazhi 20)"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 166,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "flex",
                                    gap: 8
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: tamilExpr,
                                        onChange: (e)=>setTamilExpr(e.target.value),
                                        placeholder: "e.g. Thai 15 or மார்கழி 20"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/dual-date-picker.tsx",
                                        lineNumber: 168,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: "button button-secondary button-small",
                                        onClick: applyTamilExpression,
                                        children: "Convert"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/dual-date-picker.tsx",
                                        lineNumber: 174,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 167,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/dual-date-picker.tsx",
                        lineNumber: 165,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/dual-date-picker.tsx",
                lineNumber: 127,
                columnNumber: 7
            }, this),
            computedTamil?.isBoundaryNear ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "field-help",
                style: {
                    marginTop: 6,
                    color: "#8d6735"
                },
                children: "Note: Date is on a Tamil month boundary (Thirukanitha); Vakya Panchangam may differ by ±1 day."
            }, void 0, false, {
                fileName: "[project]/src/components/dual-date-picker.tsx",
                lineNumber: 181,
                columnNumber: 9
            }, this) : null,
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "field-help",
                style: {
                    marginTop: 6,
                    color: "#a64b49"
                },
                children: error
            }, void 0, false, {
                fileName: "[project]/src/components/dual-date-picker.tsx",
                lineNumber: 185,
                columnNumber: 16
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/dual-date-picker.tsx",
        lineNumber: 118,
        columnNumber: 5
    }, this);
}
_s(DualDatePicker, "MBUI//8eZJis4PdzX8isrAAllfM=");
_c = DualDatePicker;
var _c;
__turbopack_context__.k.register(_c, "DualDatePicker");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=src_components_06tq-frjqv223._.js.map
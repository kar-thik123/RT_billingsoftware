module.exports = [
"[project]/src/components/dual-date-picker.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DualDatePicker",
    ()=>DualDatePicker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/converter.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$parser$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/parser.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tamil-calendar/types.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
function DualDatePicker({ value, onChange }) {
    const [tamilExpr, setTamilExpr] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const computedTamil = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        if (!value.eventDate) return null;
        try {
            return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gregorianToTamil"])(value.eventDate);
        } catch  {
            return null;
        }
    }, [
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
            const info = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["gregorianToTamil"])(nextIso);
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
            const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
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
        const parsed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$parser$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseTamilDateExpression"])(tamilExpr);
        if (!parsed) {
            setError("Could not parse Tamil date. Try e.g. 'Thai 15' or 'தை 15'.");
            return;
        }
        try {
            const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$converter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["tamilToGregorian"])({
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
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "form-field span-2",
        style: {
            padding: 12,
            border: "1px solid #e8d9bc",
            borderRadius: 8,
            background: "#fffdf8"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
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
                    computedTamil ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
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
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "form-grid",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                        className: "form-field",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Gregorian date"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 129,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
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
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-field",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Tamil month & day (Thirukanitha)"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 138,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "grid",
                                    gridTemplateColumns: "1fr 82px",
                                    gap: 6
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "select-field",
                                        value: computedTamil?.monthIndex ?? 0,
                                        onChange: (e)=>handleTamilSelect(Number(e.target.value), computedTamil?.day ?? 1),
                                        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tamil$2d$calendar$2f$types$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TAMIL_MONTHS"].map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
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
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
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
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "form-field span-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "field-help",
                                children: "Or type Tamil / Tanglish date (e.g. Thai 15, தை 15, Margazhi 20)"
                            }, void 0, false, {
                                fileName: "[project]/src/components/dual-date-picker.tsx",
                                lineNumber: 166,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "flex",
                                    gap: 8
                                },
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "field",
                                        value: tamilExpr,
                                        onChange: (e)=>setTamilExpr(e.target.value),
                                        placeholder: "e.g. Thai 15 or மார்கழி 20"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/dual-date-picker.tsx",
                                        lineNumber: 168,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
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
            computedTamil?.isBoundaryNear ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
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
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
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
}),
];

//# sourceMappingURL=src_components_dual-date-picker_tsx_0rilnpizxdgh3._.js.map
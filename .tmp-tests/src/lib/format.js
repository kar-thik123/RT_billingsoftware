"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatCurrency = formatCurrency;
exports.formatDate = formatDate;
exports.initials = initials;
const money_1 = require("@/lib/money");
function formatCurrency(value) {
    if (value === null || value === undefined || value === "")
        return "₹0";
    try {
        const paise = (0, money_1.parsePaise)(value, "Amount", { minPaise: -money_1.MAX_NUMERIC_12_2_PAISE });
        return (0, money_1.formatInrFromPaise)(paise);
    }
    catch {
        return "—";
    }
}
function formatDate(value) {
    if (!value)
        return "—";
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}
function initials(value) {
    return value
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
}

import { MAX_NUMERIC_12_2_PAISE, formatInrFromPaise, parsePaise } from "@/lib/money";

export function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "₹0";
  try {
    const paise = parsePaise(value, "Amount", { minPaise: -MAX_NUMERIC_12_2_PAISE });
    return formatInrFromPaise(paise);
  } catch {
    return "—";
  }
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function initials(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

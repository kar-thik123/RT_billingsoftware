import { formatPaiseToDecimal, parsePaise } from "@/lib/money";

export type TransportCategory = "local" | "outside_coimbatore" | "outstation";

export const TRANSPORT_CATEGORY_LABELS: Record<TransportCategory, string> = {
  local: "Local (Coimbatore)",
  outside_coimbatore: "Outside Coimbatore",
  outstation: "Outstation / Long Distance",
};

export const TRANSPORT_EXPENSE_FIELDS = [
  { key: "vehicle", label: "Vehicle / Tempo / Van" },
  { key: "fuel", label: "Fuel" },
  { key: "toll", label: "Toll & Parking" },
  { key: "driverAllowance", label: "Driver Bata / Allowance" },
  { key: "loadingUnloading", label: "Loading & Unloading" },
  { key: "accommodation", label: "Accommodation / Stay" },
  { key: "other", label: "Other Transport Expense" },
] as const;

export type TransportExpenseKey = (typeof TRANSPORT_EXPENSE_FIELDS)[number]["key"];

export type NormalizedTransport = {
  transportCategory: TransportCategory;
  transportIncluded: boolean;
  transportCharge: string;
  transportChargePaise: bigint;
  transportInternalCost: string | null;
  transportDistanceKm: number | null;
  transportDescription: string | null;
  transportExpenses: Partial<Record<TransportExpenseKey, string>>;
};

export function suggestTransportCategory(params: {
  eventCity?: string | null;
  eventDistrict?: string | null;
  eventState?: string | null;
  operatingCity?: string | null;
  operatingState?: string | null;
}): TransportCategory {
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
  if (city === opCity || (!city && district === opCity)) {
    return "local";
  }
  if (district && district === opCity) {
    return "outside_coimbatore";
  }
  return "outside_coimbatore";
}

export function normalizeTransportPayload(
  raw: Record<string, unknown>,
  fallbackLocation?: {
    eventCity?: string | null;
    eventDistrict?: string | null;
    eventState?: string | null;
    operatingCity?: string | null;
    operatingState?: string | null;
  },
): NormalizedTransport {
  const rawCat = typeof raw.transportCategory === "string" ? raw.transportCategory.trim() : "";
  const transportCategory: TransportCategory =
    rawCat === "local" || rawCat === "outside_coimbatore" || rawCat === "outstation"
      ? rawCat
      : suggestTransportCategory(fallbackLocation ?? {});

  const transportIncluded =
    raw.transportIncluded !== undefined
      ? Boolean(raw.transportIncluded)
      : transportCategory !== "local";

  const rawExpenses =
    raw.transportExpenses && typeof raw.transportExpenses === "object" && !Array.isArray(raw.transportExpenses)
      ? (raw.transportExpenses as Record<string, unknown>)
      : {};

  const transportExpenses: Partial<Record<TransportExpenseKey, string>> = {};
  let expenseSumPaise = 0n;
  for (const field of TRANSPORT_EXPENSE_FIELDS) {
    const val = rawExpenses[field.key];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      const paise = parsePaise(val, `Transport ${field.label}`);
      if (paise > 0n) {
        transportExpenses[field.key] = formatPaiseToDecimal(paise);
        expenseSumPaise += paise;
      }
    }
  }

  let transportChargePaise = 0n;
  if (raw.transportCharge !== undefined && raw.transportCharge !== null && String(raw.transportCharge).trim() !== "") {
    transportChargePaise = parsePaise(raw.transportCharge, "Transport charge");
  } else if (transportIncluded && expenseSumPaise > 0n) {
    transportChargePaise = expenseSumPaise;
  }

  if (!transportIncluded && transportChargePaise === 0n && transportCategory === "local") {
    transportChargePaise = 0n;
  }

  const transportInternalCost =
    raw.transportInternalCost !== undefined &&
    raw.transportInternalCost !== null &&
    String(raw.transportInternalCost).trim() !== ""
      ? formatPaiseToDecimal(parsePaise(raw.transportInternalCost, "Transport internal cost"))
      : expenseSumPaise > 0n
        ? formatPaiseToDecimal(expenseSumPaise)
        : null;

  let transportDistanceKm: number | null = null;
  if (
    raw.transportDistanceKm !== undefined &&
    raw.transportDistanceKm !== null &&
    String(raw.transportDistanceKm).trim() !== ""
  ) {
    const km = Number(raw.transportDistanceKm);
    if (!Number.isInteger(km) || km < 0 || km > 50000) {
      throw new Error("Transport distance (km) must be a valid whole number");
    }
    transportDistanceKm = km;
  }

  const transportDescription =
    typeof raw.transportDescription === "string" && raw.transportDescription.trim()
      ? raw.transportDescription.trim()
      : null;

  return {
    transportCategory,
    transportIncluded: transportIncluded || transportChargePaise > 0n,
    transportCharge: formatPaiseToDecimal(transportChargePaise),
    transportChargePaise,
    transportInternalCost,
    transportDistanceKm,
    transportDescription,
    transportExpenses,
  };
}

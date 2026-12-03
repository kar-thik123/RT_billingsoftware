const PAISE_DECIMALS = 2;
const QUANTITY_DECIMALS = 2;
const TAX_RATE_DECIMALS = 3;

export const MAX_NUMERIC_12_2_PAISE = 999_999_999_999n; // 9,999,999,999.99
export const MAX_QUANTITY_HUNDREDTHS = 10_000_000n; // 100,000.00
export const MAX_TAX_RATE_MILLIPERCENT = 100_000n; // 100.000%
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Parses a decimal number or numeric string into a scaled BigInt without floating-point arithmetic.
 * Rejects NaN, Infinity, scientific notation, invalid characters, and excess decimal precision.
 */
export function parseScaledBigInt(
  value: unknown,
  label: string,
  scaleDecimals: number,
  options: { min?: bigint; max?: bigint } = {},
): bigint {
  let raw: string;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`${label} must be a valid number`);
    }
    raw = String(value);
  } else if (typeof value === "string") {
    raw = value.trim();
  } else {
    throw new Error(`${label} must be a valid number`);
  }

  if (!raw || /[eE]/.test(raw) || !/^-?\d+(?:\.\d+)?$/.test(raw)) {
    throw new Error(`${label} must be a valid decimal number`);
  }

  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [intPart, fracPart = ""] = unsigned.split(".");

  if (fracPart.length > scaleDecimals) {
    throw new Error(`${label} cannot have more than ${scaleDecimals} decimal places`);
  }

  const paddedFrac = fracPart.padEnd(scaleDecimals, "0");
  const combined = `${intPart}${paddedFrac}`.replace(/^0+(?=\d)/, "");
  let scaled = BigInt(combined || "0");
  if (negative && scaled !== 0n) {
    scaled = -scaled;
  }

  if (options.min !== undefined && scaled < options.min) {
    throw new Error(`${label} must be at least ${formatScaledToDecimal(options.min, scaleDecimals)}`);
  }
  if (options.max !== undefined && scaled > options.max) {
    throw new Error(`${label} cannot exceed ${formatScaledToDecimal(options.max, scaleDecimals)}`);
  }

  return scaled;
}

export function parsePaise(
  value: unknown,
  label = "Amount",
  options: { minPaise?: bigint; maxPaise?: bigint } = {},
): bigint {
  return parseScaledBigInt(value, label, PAISE_DECIMALS, {
    min: options.minPaise ?? 0n,
    max: options.maxPaise ?? MAX_NUMERIC_12_2_PAISE,
  });
}

export function parseQuantityHundredths(
  value: unknown,
  label = "Quantity",
  options: { minHundredths?: bigint; maxHundredths?: bigint } = {},
): bigint {
  return parseScaledBigInt(value, label, QUANTITY_DECIMALS, {
    min: options.minHundredths ?? 1n,
    max: options.maxHundredths ?? MAX_QUANTITY_HUNDREDTHS,
  });
}

export function parseTaxRateMilliPercent(value: unknown, label = "Tax rate"): bigint {
  return parseScaledBigInt(value, label, TAX_RATE_DECIMALS, {
    min: 0n,
    max: MAX_TAX_RATE_MILLIPERCENT,
  });
}

export function formatScaledToDecimal(value: bigint, decimals: number): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const factor = 10n ** BigInt(decimals);
  const intPart = abs / factor;
  if (decimals === 0) {
    return `${negative ? "-" : ""}${intPart.toString()}`;
  }
  const fracPart = (abs % factor).toString().padStart(decimals, "0");
  return `${negative ? "-" : ""}${intPart.toString()}.${fracPart}`;
}

export function formatPaiseToDecimal(paise: bigint): string {
  return formatScaledToDecimal(paise, PAISE_DECIMALS);
}

export function formatQuantityHundredths(hundredths: bigint): string {
  return formatScaledToDecimal(hundredths, QUANTITY_DECIMALS);
}

export function formatTaxRateMilliPercent(milliPercent: bigint): string {
  return formatScaledToDecimal(milliPercent, TAX_RATE_DECIMALS);
}

/**
 * Exact integer half-up division for BigInt values.
 */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error("Denominator must be positive");
  }
  if (numerator >= 0n) {
    return (numerator + denominator / 2n) / denominator;
  }
  return -((-numerator + denominator / 2n) / denominator);
}

export function calculateLineTotalPaise(quantityHundredths: bigint, unitPricePaise: bigint): bigint {
  return divRoundHalfUp(quantityHundredths * unitPricePaise, 100n);
}

export function calculateTaxPaise(taxablePaise: bigint, taxRateMilliPercent: bigint): bigint {
  if (taxablePaise <= 0n || taxRateMilliPercent <= 0n) {
    return 0n;
  }
  return divRoundHalfUp(taxablePaise * taxRateMilliPercent, 100_000n);
}

export function toSafeRupeeNumber(paise: bigint): number {
  if (paise < -MAX_SAFE_BIGINT || paise > MAX_SAFE_BIGINT) {
    throw new Error("Monetary value exceeds safe JavaScript integer range");
  }
  const whole = paise / 100n;
  const remainder = paise % 100n;
  return Number(whole) + Number(remainder) / 100;
}

function groupIndianDigits(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${groupedRest},${lastThree}`;
}

export function formatInrFromPaise(
  paise: bigint,
  options: { prefix?: "INR" | "symbol"; alwaysShowPaise?: boolean } = {},
): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const whole = (abs / 100n).toString();
  const frac = (abs % 100n).toString().padStart(2, "0");
  const grouped = groupIndianDigits(whole);
  const showPaise = options.alwaysShowPaise || frac !== "00";
  const amountText = showPaise ? `${grouped}.${frac}` : grouped;
  const sign = negative ? "-" : "";
  const prefix = options.prefix === "INR" ? "INR " : "₹";
  return `${sign}${prefix}${amountText}`;
}

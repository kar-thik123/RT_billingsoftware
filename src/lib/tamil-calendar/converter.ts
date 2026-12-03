import { THIRUKANITHA_MONTH_STARTS } from "@/lib/tamil-calendar/dataset";
import { TAMIL_60_YEARS, TAMIL_MONTHS, TAMIL_WEEKDAYS, type TamilDateInfo } from "@/lib/tamil-calendar/types";

function parseIsoUtc(iso: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw new Error(`Non-existent calendar date: ${iso}`);
  }
  return dt;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoUtc(fromIso).getTime();
  const b = parseIsoUtc(toIso).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoUtc(iso);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function getTamilYearIndex(solarYearStart: number): number {
  // 1987-04-14 was Prabhava (index 0)
  return (((solarYearStart - 1987) % 60) + 60) % 60;
}

export function getTamilMonthLength(solarYearStart: number, monthIndex: number): number {
  const starts = THIRUKANITHA_MONTH_STARTS[solarYearStart];
  if (!starts) throw new Error(`Tamil calendar coverage unavailable for year ${solarYearStart}`);
  const startIso = starts[monthIndex];
  const nextStartIso =
    monthIndex < 11
      ? starts[monthIndex + 1]
      : THIRUKANITHA_MONTH_STARTS[solarYearStart + 1]?.[0];
  if (!nextStartIso) return 30;
  return diffDaysIso(startIso, nextStartIso);
}

export function gregorianToTamil(isoDate: string): TamilDateInfo {
  const dt = parseIsoUtc(isoDate);
  const gYear = dt.getUTCFullYear();
  if (gYear < 1950 || gYear > 2051) {
    throw new Error(`Date ${isoDate} is outside supported Tamil calendar range (1950-2050)`);
  }

  // Determine which Tamil solar year (starting Chithirai in April) contains isoDate
  let solarYearStart = gYear;
  const chithiraiStart = THIRUKANITHA_MONTH_STARTS[gYear]?.[0];
  if (!chithiraiStart || isoDate < chithiraiStart) {
    solarYearStart = gYear - 1;
  }

  const starts = THIRUKANITHA_MONTH_STARTS[solarYearStart];
  if (!starts) {
    throw new Error(`Date ${isoDate} is outside supported Tamil calendar range (1950-2050)`);
  }

  let monthIndex = 0;
  for (let i = 11; i >= 0; i -= 1) {
    if (isoDate >= starts[i]) {
      monthIndex = i;
      break;
    }
  }

  const monthStartIso = starts[monthIndex];
  const day = diffDaysIso(monthStartIso, isoDate) + 1;
  const monthLength = getTamilMonthLength(solarYearStart, monthIndex);
  const tamilYearIndex = getTamilYearIndex(solarYearStart);
  const yearMeta = TAMIL_60_YEARS[tamilYearIndex];
  const monthMeta = TAMIL_MONTHS[monthIndex];
  const weekdayIndex = dt.getUTCDay();
  const weekdayMeta = TAMIL_WEEKDAYS[weekdayIndex];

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
    isBoundaryNear: day === 1 || day === monthLength,
  };
}

export function tamilToGregorian(params: {
  monthIndex: number;
  day: number;
  solarYearStart?: number;
  tamilYearIndex?: number;
  referenceGregorianDate?: string;
}): {
  gregorianDate: string;
  tamilDate: TamilDateInfo;
  yearAssumed: boolean;
  candidateYears: number[];
} {
  const { monthIndex, day } = params;
  if (monthIndex < 0 || monthIndex > 11) {
    throw new Error("Tamil month index must be between 0 (Chithirai) and 11 (Panguni)");
  }
  if (!Number.isInteger(day) || day < 1 || day > 32) {
    throw new Error(`Invalid Tamil day: ${day}`);
  }

  const refIso =
    params.referenceGregorianDate && /^\d{4}-\d{2}-\d{2}$/.test(params.referenceGregorianDate)
      ? params.referenceGregorianDate
      : new Date().toISOString().slice(0, 10);
  const refYear = Number(refIso.slice(0, 4));

  let chosenSolarYear: number | null = null;
  let yearAssumed = false;
  const candidateYears: number[] = [];

  if (params.solarYearStart !== undefined) {
    chosenSolarYear = params.solarYearStart;
  } else if (params.tamilYearIndex !== undefined) {
    for (let y = 1950; y <= 2050; y += 1) {
      if (getTamilYearIndex(y) === params.tamilYearIndex) {
        candidateYears.push(y);
      }
    }
    if (candidateYears.length === 0) {
      throw new Error("No matching Tamil solar year found in 1950-2050 range");
    }
    chosenSolarYear = candidateYears.reduce((best, curr) =>
      Math.abs(curr - refYear) < Math.abs(best - refYear) ? curr : best,
    );
  } else {
    // Year omitted: pick the upcoming occurrence >= refIso (or closest in current/next solar year)
    yearAssumed = true;
    for (const y of [refYear - 1, refYear, refYear + 1]) {
      const starts = THIRUKANITHA_MONTH_STARTS[y];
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

  if (chosenSolarYear === null || !THIRUKANITHA_MONTH_STARTS[chosenSolarYear]) {
    throw new Error("Tamil year is outside supported 1950-2050 calendar range");
  }

  const monthLen = getTamilMonthLength(chosenSolarYear, monthIndex);
  if (day > monthLen) {
    const mName = TAMIL_MONTHS[monthIndex].en;
    throw new Error(`${mName} in solar year ${chosenSolarYear} only has ${monthLen} days (got day ${day})`);
  }

  const gregorianDate = addDaysIso(THIRUKANITHA_MONTH_STARTS[chosenSolarYear][monthIndex], day - 1);
  const tamilDate = gregorianToTamil(gregorianDate);
  return { gregorianDate, tamilDate, yearAssumed, candidateYears };
}

import { addDaysIso, gregorianToTamil, tamilToGregorian } from "@/lib/tamil-calendar/converter";
import { TAMIL_60_YEARS, TAMIL_MONTHS, TAMIL_WEEKDAYS, type DualCalendarResolution } from "@/lib/tamil-calendar/types";

const ENG_MONTHS: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function extractTamilDayNumber(text: string): number | null {
  const numMatch = text.match(/\b([1-9]|[12][0-9]|3[0-2])\b/);
  if (numMatch) return Number(numMatch[1]);
  const lower = text.toLowerCase();
  const wordMap: Record<string, number> = {
    onnu: 1, ondru: 1, ஒன்று: 1,
    rendu: 2, irandu: 2, இரண்டு: 2,
    moonu: 3, moondru: 3, மூன்று: 3,
    naalu: 4, naanku: 4, நான்கு: 4,
    anju: 5, ainthu: 5, ஐந்து: 5,
    aaru: 6, ஆறு: 6,
    ezhu: 7, ஏழு: 7,
    ettu: 8, எட்டு: 8,
    ombathu: 9, ஒன்பது: 9,
    pathu: 10, பத்து: 10,
    pathinonnu: 11, பதினொன்று: 11,
    pannendu: 12, பன்னிரண்டு: 12,
    pathimoonu: 13, பதின்மூன்று: 13,
    pathinaalu: 14, பதினான்கு: 14,
    pathinanjam: 15, pathinanju: 15, பதினைந்து: 15,
    pathinaaru: 16, பதினாறு: 16,
    pathinezhu: 17, பதினேழு: 17,
    pathinettu: 18, பதினெட்டு: 18,
    pathombathu: 19, பத்தொன்பது: 19,
    iruvathu: 20, இருபது: 20,
    iruvathi: 20,
    muppathu: 30, முப்பது: 30,
  };
  for (const [k, v] of Object.entries(wordMap)) {
    if (lower.includes(k)) return v;
  }
  return null;
}

export function extractWeekdayIndex(text: string): number | null {
  const lower = text.toLowerCase();
  for (const w of TAMIL_WEEKDAYS) {
    for (const alias of w.aliases) {
      if (lower.includes(alias.toLowerCase())) return w.index;
    }
  }
  return null;
}

export function parseTamilDateExpression(text: string): {
  monthIndex: number;
  day: number;
  tamilYearIndex?: number;
  solarYearStart?: number;
} | null {
  const lower = text.toLowerCase();
  let matchedMonth: number | null = null;
  for (const m of TAMIL_MONTHS) {
    for (const alias of m.aliases) {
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

  let tamilYearIndex: number | undefined;
  for (let i = 0; i < TAMIL_60_YEARS.length; i += 1) {
    const y = TAMIL_60_YEARS[i];
    if (lower.includes(y.en.toLowerCase()) || text.includes(y.ta)) {
      tamilYearIndex = i;
      break;
    }
  }

  const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
  const solarYearStart = yearMatch ? Number(yearMatch[1]) : undefined;

  return { monthIndex: matchedMonth, day, tamilYearIndex, solarYearStart };
}

export function parseGregorianDateExpression(text: string, referenceDate?: string): string | null {
  const trimmed = text.trim();
  const refIso =
    referenceDate && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
      ? referenceDate
      : new Date().toISOString().slice(0, 10);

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
    return addDaysIso(refIso, 1);
  }
  if (/\b(inniku|innaikku|today|இன்று)\b/i.test(trimmed)) {
    return refIso;
  }

  return null;
}

export function resolveDualCalendarInput(params: {
  gregorianInput?: string | null;
  tamilInput?: string | null;
  rawInput?: string | null;
  referenceDate?: string;
}): DualCalendarResolution {
  const warnings: string[] = [];
  const clarificationsNeeded: string[] = [];
  const rawCombined = [params.gregorianInput, params.tamilInput, params.rawInput].filter(Boolean).join(" ");

  const gregIso = params.gregorianInput
    ? parseGregorianDateExpression(params.gregorianInput, params.referenceDate)
    : params.rawInput
      ? parseGregorianDateExpression(params.rawInput, params.referenceDate)
      : null;

  const tamilParsed = params.tamilInput
    ? parseTamilDateExpression(params.tamilInput)
    : params.rawInput
      ? parseTamilDateExpression(params.rawInput)
      : null;

  const weekdayHint = extractWeekdayIndex(rawCombined);

  if (gregIso && !tamilParsed) {
    const tamilDate = gregorianToTamil(gregIso);
    if (weekdayHint !== null && weekdayHint !== tamilDate.weekdayIndex) {
      warnings.push(
        `Weekday mismatch: ${gregIso} is ${tamilDate.weekdayEn} (${tamilDate.weekdayTa}), not ${TAMIL_WEEKDAYS[weekdayHint].en}.`,
      );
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
      yearAssumed: false,
    };
  }

  if (!gregIso && tamilParsed) {
    const resolved = tamilToGregorian({
      ...tamilParsed,
      referenceGregorianDate: params.referenceDate,
    });
    if (resolved.yearAssumed) {
      clarificationsNeeded.push(
        `Tamil year was omitted; assumed ${resolved.tamilDate.tamilYearEn} (${resolved.gregorianDate}). Please confirm the year.`,
      );
    }
    if (weekdayHint !== null && weekdayHint !== resolved.tamilDate.weekdayIndex) {
      warnings.push(
        `Weekday mismatch: ${resolved.tamilDate.monthEn} ${resolved.tamilDate.day} (${resolved.gregorianDate}) is ${resolved.tamilDate.weekdayEn}, not ${TAMIL_WEEKDAYS[weekdayHint].en}.`,
      );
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
      yearAssumed: resolved.yearAssumed,
    };
  }

  if (gregIso && tamilParsed) {
    const gregAsTamil = gregorianToTamil(gregIso);
    const tamilMatchesGreg =
      gregAsTamil.monthIndex === tamilParsed.monthIndex &&
      gregAsTamil.day === tamilParsed.day &&
      (tamilParsed.tamilYearIndex === undefined || gregAsTamil.tamilYearIndex === tamilParsed.tamilYearIndex);

    if (!tamilMatchesGreg) {
      const tamilResolved = tamilToGregorian({
        ...tamilParsed,
        referenceGregorianDate: params.referenceDate,
      });
      warnings.push(
        `Date conflict: Gregorian ${gregIso} corresponds to ${gregAsTamil.monthEn} ${gregAsTamil.day}, whereas supplied Tamil date resolves to ${tamilResolved.gregorianDate}.`,
      );
      clarificationsNeeded.push("Both Gregorian and Tamil dates were provided and do not match. Choose which date is canonical.");
      return {
        canonicalGregorianDate: gregIso,
        tamilDate: gregAsTamil,
        dateInputMode: "both",
        calendarConvention: "thirukanitha",
        warnings,
        clarificationsNeeded,
        hasConflict: true,
        yearAssumed: false,
      };
    }

    if (weekdayHint !== null && weekdayHint !== gregAsTamil.weekdayIndex) {
      warnings.push(`Weekday mismatch: ${gregIso} is ${gregAsTamil.weekdayEn}, not ${TAMIL_WEEKDAYS[weekdayHint].en}.`);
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
      yearAssumed: false,
    };
  }

  return {
    canonicalGregorianDate: null,
    tamilDate: null,
    dateInputMode: "gregorian",
    calendarConvention: "thirukanitha",
    warnings,
    clarificationsNeeded: rawCombined.trim() ? ["Could not recognize a valid Gregorian or Tamil date."] : [],
    hasConflict: false,
    yearAssumed: false,
  };
}

import test from "node:test";
import assert from "node:assert/strict";
import { gregorianToTamil, tamilToGregorian } from "../src/lib/tamil-calendar/converter";
import { resolveDualCalendarInput } from "../src/lib/tamil-calendar/parser";

test("gregorianToTamil converts Chithirai 1 and Thai 1 accurately under Thirukanitha", () => {
  const chithirai = gregorianToTamil("2026-04-14");
  assert.equal(chithirai.monthEn, "Chithirai");
  assert.equal(chithirai.day, 1);
  assert.equal(chithirai.tamilYearEn, "Parabhava");

  const thai1 = gregorianToTamil("2026-01-14");
  assert.equal(thai1.monthEn, "Thai");
  assert.equal(thai1.day, 1);
  assert.equal(thai1.tamilYearEn, "Visuvaavasu");
});

test("tamilToGregorian round-trips back to canonical Gregorian date", () => {
  const res = tamilToGregorian({ monthIndex: 9, day: 15, solarYearStart: 2025 }); // Thai 15 in 2025 solar year (Jan 2026)
  assert.equal(res.gregorianDate, "2026-01-28");
  assert.equal(res.tamilDate.monthEn, "Thai");
  assert.equal(res.tamilDate.day, 15);
});

test("resolveDualCalendarInput parses Tamil script, Tanglish, detects weekday mismatch and Gregorian-Tamil conflicts", () => {
  const tanglish = resolveDualCalendarInput({
    tamilInput: "Thai 15",
    referenceDate: "2026-01-01",
  });
  assert.equal(tanglish.canonicalGregorianDate, "2026-01-28");
  assert.equal(tanglish.yearAssumed, true);
  assert.ok(tanglish.clarificationsNeeded.length > 0);

  const tamilScript = resolveDualCalendarInput({
    tamilInput: "தை 15",
    referenceDate: "2026-01-01",
  });
  assert.equal(tamilScript.canonicalGregorianDate, "2026-01-28");

  const mismatch = resolveDualCalendarInput({
    gregorianInput: "2026-01-28", // Wednesday
    rawInput: "Sunday",
  });
  assert.equal(mismatch.hasConflict, true);
  assert.ok(mismatch.warnings.some((w) => w.includes("Weekday mismatch")));

  const conflict = resolveDualCalendarInput({
    gregorianInput: "2026-12-06",
    tamilInput: "Thai 15",
  });
  assert.equal(conflict.hasConflict, true);
  assert.ok(conflict.warnings.some((w) => w.includes("Date conflict")));
});

"use client";

import { useMemo, useState } from "react";
import { gregorianToTamil, tamilToGregorian } from "@/lib/tamil-calendar/converter";
import { parseTamilDateExpression } from "@/lib/tamil-calendar/parser";
import { TAMIL_MONTHS } from "@/lib/tamil-calendar/types";

export type DualDateValue = {
  eventDate: string;
  tamilYearName: string;
  tamilMonth: string;
  tamilDay: number | null;
  tamilDateDisplay: string;
  dateInputMode: "gregorian" | "tamil" | "both";
  rawDateInput: string;
};

export function DualDatePicker({
  value,
  onChange,
}: {
  value: DualDateValue;
  onChange: (next: DualDateValue) => void;
}) {
  const [tamilExpr, setTamilExpr] = useState("");
  const [error, setError] = useState<string | null>(null);

  const computedTamil = useMemo(() => {
    if (!value.eventDate) return null;
    try {
      return gregorianToTamil(value.eventDate);
    } catch {
      return null;
    }
  }, [value.eventDate]);

  function handleGregorianChange(nextIso: string) {
    setError(null);
    if (!nextIso) {
      onChange({
        ...value,
        eventDate: "",
        tamilYearName: "",
        tamilMonth: "",
        tamilDay: null,
        tamilDateDisplay: "",
      });
      return;
    }
    try {
      const info = gregorianToTamil(nextIso);
      onChange({
        eventDate: nextIso,
        tamilYearName: info.tamilYearEn,
        tamilMonth: info.monthEn,
        tamilDay: info.day,
        tamilDateDisplay: info.formattedEn,
        dateInputMode: value.dateInputMode === "tamil" ? "both" : "gregorian",
        rawDateInput: nextIso,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid date");
    }
  }

  function handleTamilSelect(monthIndex: number, day: number) {
    setError(null);
    try {
      const resolved = tamilToGregorian({
        monthIndex,
        day,
        solarYearStart: computedTamil?.solarYearStart,
        referenceGregorianDate: value.eventDate || undefined,
      });
      onChange({
        eventDate: resolved.gregorianDate,
        tamilYearName: resolved.tamilDate.tamilYearEn,
        tamilMonth: resolved.tamilDate.monthEn,
        tamilDay: resolved.tamilDate.day,
        tamilDateDisplay: resolved.tamilDate.formattedEn,
        dateInputMode: "tamil",
        rawDateInput: `${resolved.tamilDate.monthEn} ${resolved.tamilDate.day}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Tamil date");
    }
  }

  function applyTamilExpression() {
    if (!tamilExpr.trim()) return;
    setError(null);
    const parsed = parseTamilDateExpression(tamilExpr);
    if (!parsed) {
      setError("Could not parse Tamil date. Try e.g. 'Thai 15' or 'தை 15'.");
      return;
    }
    try {
      const resolved = tamilToGregorian({
        ...parsed,
        referenceGregorianDate: value.eventDate || undefined,
      });
      onChange({
        eventDate: resolved.gregorianDate,
        tamilYearName: resolved.tamilDate.tamilYearEn,
        tamilMonth: resolved.tamilDate.monthEn,
        tamilDay: resolved.tamilDate.day,
        tamilDateDisplay: resolved.tamilDate.formattedEn,
        dateInputMode: "tamil",
        rawDateInput: tamilExpr.trim(),
      });
      setTamilExpr("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Tamil date");
    }
  }

  return (
    <div className="form-field span-2" style={{ padding: 12, border: "1px solid #e8d9bc", borderRadius: 8, background: "#fffdf8" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span className="field-label" style={{ margin: 0, color: "#550F1E" }}>Event Date (Gregorian &amp; Tamil Dual Calendar)</span>
        {computedTamil ? (
          <span className="status-pill status-approved" style={{ fontSize: 12 }}>
            {computedTamil.formattedEn} · {computedTamil.monthTa} {computedTamil.day}
          </span>
        ) : null}
      </div>
      <div className="form-grid">
        <label className="form-field">
          <span className="field-help">Gregorian date</span>
          <input
            className="field"
            type="date"
            value={value.eventDate}
            onChange={(e) => handleGregorianChange(e.target.value)}
          />
        </label>
        <div className="form-field">
          <span className="field-help">Tamil month &amp; day (Thirukanitha)</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 82px", gap: 6 }}>
            <select
              className="select-field"
              value={computedTamil?.monthIndex ?? 0}
              onChange={(e) => handleTamilSelect(Number(e.target.value), computedTamil?.day ?? 1)}
            >
              {TAMIL_MONTHS.map((m) => (
                <option key={m.index} value={m.index}>
                  {m.en} ({m.ta})
                </option>
              ))}
            </select>
            <input
              className="field"
              type="number"
              min={1}
              max={computedTamil?.monthLength ?? 32}
              value={computedTamil?.day ?? ""}
              placeholder="Day"
              onChange={(e) => {
                const d = Number(e.target.value);
                if (d >= 1 && d <= 32) handleTamilSelect(computedTamil?.monthIndex ?? 0, d);
              }}
            />
          </div>
        </div>
        <div className="form-field span-2">
          <span className="field-help">Or type Tamil / Tanglish date (e.g. Thai 15, தை 15, Margazhi 20)</span>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="field"
              value={tamilExpr}
              onChange={(e) => setTamilExpr(e.target.value)}
              placeholder="e.g. Thai 15 or மார்கழி 20"
            />
            <button type="button" className="button button-secondary button-small" onClick={applyTamilExpression}>
              Convert
            </button>
          </div>
        </div>
      </div>
      {computedTamil?.isBoundaryNear ? (
        <p className="field-help" style={{ marginTop: 6, color: "#8d6735" }}>
          Note: Date is on a Tamil month boundary (Thirukanitha); Vakya Panchangam may differ by ±1 day.
        </p>
      ) : null}
      {error ? <p className="field-help" style={{ marginTop: 6, color: "#a64b49" }}>{error}</p> : null}
    </div>
  );
}

/**
 * Shared pieces for calculator Excel exports: units, the build/inspection-date
 * columns and the corrosion-rate / remaining-life chain that most thickness
 * calculators share. Formulas mirror packages/calc-engine/src/shared/service-years.ts
 * and the corrosion logic used by the API 570 / API 510 engines.
 */
import { convertFromSI } from "@api-calc-pro/calc-engine";
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import type { CellValue, ConditionalRule, ExcelColumn } from "./excel-sheet.ts";
import { RESULT_COLORS } from "./excel-sheet.ts";

export type Ref = (key: string) => string;

export interface DisplayUnits {
  system: UnitSystem;
  length: string; pressure: string; temperature: string; rate: string; area: string; force: string;
  /** Appended to a constant written in mm to express it in the display length unit. */
  mmToLength: string;
  /** Excel expression converting a temperature cell to °C. */
  tempToC: (ref: string) => string;
}

export function displayUnits(system: UnitSystem): DisplayUnits {
  return system === "us-customary"
    ? { system, length: "in", pressure: "psi", temperature: "°F", rate: "in/yr", area: "in²", force: "lbf", mmToLength: "/25.4", tempToC: (ref) => `(N(${ref})-32)*5/9` }
    : { system, length: "mm", pressure: "MPa", temperature: "°C", rate: "mm/yr", area: "mm²", force: "kN", mmToLength: "", tempToC: (ref) => `N(${ref})` };
}

/** SI → display-unit converters for row values; undefined/non-finite → blank. */
export function converters(system: UnitSystem) {
  const wrap = (quantity: "length" | "pressure" | "temperature" | "area" | "force") => (value: number | undefined | null): CellValue =>
    value === undefined || value === null || !Number.isFinite(value) ? null : convertFromSI(value, quantity, system);
  return { length: wrap("length"), pressure: wrap("pressure"), temperature: wrap("temperature"), area: wrap("area"), force: wrap("force"), rate: wrap("length") };
}

export function plain(value: number | string | undefined | null): CellValue {
  if (value === undefined || value === null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  return value;
}

export function idColumns(): ExcelColumn[] {
  return [
    { key: "sl", header: "SL", group: "id", width: 6 },
    { key: "equipment", header: "Equipment / Line", group: "id", width: 28 },
    { key: "component", header: "Component / Record", group: "id", width: 22 },
    { key: "date", header: "Calculation date", group: "id", width: 14 },
  ];
}

/** CML / TML reference (left blank for the inspector to fill). */
export const cmlColumn: ExcelColumn = { key: "cml", header: "CML", group: "id", width: 9 };

export const READING_KEYS = ["rA", "rB", "rC", "rD"] as const;
const READING_LABELS: readonly string[] = ["A (0°)", "B (90°)", "C (180°)", "D (270°)"];

/** Four thickness readings at 0/90/180/270°; t act is their minimum (blanks ignored). */
export function readingColumns(u: DisplayUnits): ExcelColumn[] {
  const numFmt = u.system === "us-customary" ? "0.000" : "0.00";
  return READING_KEYS.map((key, index) => ({ key, header: READING_LABELS[index] ?? key, band: "Readings", unit: u.length, group: "input" as const, width: 10, numFmt }));
}

export function tactFromReadingsColumn(u: DisplayUnits, numFmt: string): ExcelColumn {
  return { key: "tact", header: "t act", equation: "min(A, B, C, D)", unit: u.length, group: "result", width: 11, numFmt,
    formula: (r) => `MIN(${READING_KEYS.map((key) => r(key)).join(",")})` };
}

/** The app stores one controlling thickness: it goes in reading A, B–D stay blank. */
export function readingValues(actual: CellValue): Record<string, CellValue> {
  return { cml: null, rA: actual, rB: null, rC: null, rD: null, tact: actual };
}

export interface ExportEntry<S = unknown, R = unknown> {
  equipment: string;
  component: string;
  date: Date;
  asOf: { year: number; month: number };
  snapshot: S;
  result: R;
}

export function idValues(entry: ExportEntry, index: number): Record<string, CellValue> {
  return {
    sl: index + 1,
    equipment: entry.equipment || null,
    component: entry.component || null,
    date: entry.date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
  };
}

const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const validYear = (ref: string, asOf: string) => `AND(ISNUMBER(${ref}),${ref}=INT(${ref}),${ref}>=1900,${ref}<=${asOf})`;
const validMonth = (ref: string) => `AND(ISNUMBER(${ref}),${ref}=INT(${ref}),${ref}>=1,${ref}<=12)`;

/** Build / previous inspection / as-of dates plus optional manual year overrides (inputs). */
export function yearInputColumns(): ExcelColumn[] {
  return [
    { key: "buildY", header: "Build year", unit: "Y", group: "input", width: 10 },
    { key: "buildM", header: "Build month (1–12, blank = unknown)", group: "input", width: 13, options: MONTHS },
    { key: "prevY", header: "Previous inspection year", unit: "Y", group: "input", width: 12 },
    { key: "prevM", header: "Previous inspection month (1–12, blank = unknown)", group: "input", width: 15, options: MONTHS },
    { key: "asY", header: "As-of year", unit: "Y", group: "input", width: 10 },
    { key: "asM", header: "As-of month", group: "input", width: 10 },
    { key: "yrsManual", header: "Years in service — manual (blank = from dates)", unit: "yr", group: "input", width: 15, numFmt: "0.00" },
    { key: "prevYrsManual", header: "Years since previous inspection — manual (blank = from dates)", unit: "yr", group: "input", width: 17, numFmt: "0.00" },
  ];
}

/** Years in service and since previous inspection (results), same rules as service-years.ts. */
export function yearResultColumns(includePrevious = true): ExcelColumn[] {
  const columns: ExcelColumn[] = [
    { key: "yrs", header: "Years in service", equation: "as-of − build", unit: "yr", group: "result", width: 12, numFmt: "0.00",
      formula: (r) => `IF(${r("yrsManual")}<>"",N(${r("yrsManual")}),IF(NOT(${validYear(r("buildY"), r("asY"))}),0,IF(${r("buildM")}="",${r("asY")}-${r("buildY")},IF(NOT(${validMonth(r("buildM"))}),0,MAX(((${r("asY")}-${r("buildY")})*12+${r("asM")}-${r("buildM")})/12,0)))))` },
  ];
  if (includePrevious) columns.push({ key: "prevYrs", header: "Years since previous inspection", equation: "as-of − previous", unit: "yr", group: "result", width: 14, numFmt: "0.00",
    formula: (r) => `IF(${r("prevYrsManual")}<>"",N(${r("prevYrsManual")}),IF(OR(NOT(${validYear(r("buildY"), r("asY"))}),NOT(${validYear(r("prevY"), r("asY"))}),${r("prevY")}<${r("buildY")},AND(${r("buildM")}<>"",NOT(${validMonth(r("buildM"))}))),0,IF(AND(${r("buildM")}<>"",${r("prevM")}<>"",${r("prevY")}=${r("buildY")},N(${r("prevM")})<N(${r("buildM")})),0,IF(${r("prevM")}="",${r("asY")}-${r("prevY")},IF(NOT(${validMonth(r("prevM"))}),0,MAX(((${r("asY")}-${r("prevY")})*12+${r("asM")}-${r("prevM")})/12,0))))))` });
  return columns;
}

interface YearSnapshot {
  buildYear?: string; buildMonth?: string; previousInspectionYear?: string; previousInspectionMonth?: string;
  serviceYearsMode?: string; inspectionYearsMode?: string;
}

function numberOrText(value: string | undefined): CellValue {
  if (value === undefined || !value.trim()) return null;
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : value.trim();
}

/**
 * Date inputs and the used years. When the date formula would not reproduce the
 * years the app used (manual mode, or a different as-of date), the used value is
 * written to the manual override column so the formula row stays exact.
 */
export function yearValues(snapshot: YearSnapshot, used: { yearsInService: number; yearsSincePreviousInspection?: number }, asOf: { year: number; month: number }): Record<string, CellValue> {
  const buildMonth = snapshot.buildMonth ? Number(snapshot.buildMonth) : null;
  const previousMonth = snapshot.previousInspectionMonth ? Number(snapshot.previousInspectionMonth) : null;
  const b = Number(snapshot.buildYear);
  const p = Number(snapshot.previousInspectionYear);
  const service = !Number.isInteger(b) || b < 1900 || b > asOf.year ? 0
    : buildMonth === null ? asOf.year - b : Math.max(((asOf.year - b) * 12 + asOf.month - buildMonth) / 12, 0);
  const previous = (() => {
    if (!Number.isInteger(b) || b < 1900 || b > asOf.year || !Number.isInteger(p) || p < 1900 || p > asOf.year || p < b) return 0;
    if (buildMonth !== null && previousMonth !== null && p === b && previousMonth < buildMonth) return 0;
    if (previousMonth === null) return asOf.year - p;
    return Math.max(((asOf.year - p) * 12 + asOf.month - previousMonth) / 12, 0);
  })();
  const values: Record<string, CellValue> = {
    buildY: numberOrText(snapshot.buildYear), buildM: buildMonth, prevY: numberOrText(snapshot.previousInspectionYear), prevM: previousMonth,
    asY: asOf.year, asM: asOf.month,
    yrsManual: snapshot.serviceYearsMode === "manual" || Math.abs(service - used.yearsInService) > 1e-9 ? used.yearsInService : null,
    yrs: used.yearsInService,
  };
  if (used.yearsSincePreviousInspection !== undefined) {
    values.prevYrsManual = snapshot.inspectionYearsMode === "manual" || Math.abs(previous - used.yearsSincePreviousInspection) > 1e-9 ? used.yearsSincePreviousInspection : null;
    values.prevYrs = used.yearsSincePreviousInspection;
  }
  return values;
}

export const intervalUsedColumn: ExcelColumn = { key: "intervalUsed", header: "Interval used", equation: "whole 1–20, else 5", unit: "yr", group: "result", width: 11,
  formula: (r) => `IF(ISNUMBER(${r("interval")}),IF(INT(${r("interval")})=${r("interval")},MIN(MAX(${r("interval")},1),20),5),5)` };

/**
 * Corrosion chain shared by thickness calculators:
 * long/short/governing rate, margin, future allowance, remaining margin, life, projected t.
 * Keys used: torg, tprev, tact, yrs, prevYrs, tmin, intervalUsed.
 */
export function corrosionColumns(u: DisplayUnits): ExcelColumn[] {
  const tAct = (r: Ref) => `MAX(N(${r("tact")}),0)`;
  return [
    { key: "crLong", header: "Cr long term", equation: "(t org − t act) / yrs", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `IF(AND(MAX(N(${r("yrs")}),0)>0,MAX(N(${r("torg")}),0)>0,${tAct(r)}>0),MAX(MAX(N(${r("torg")}),0)-${tAct(r)},0)/MAX(N(${r("yrs")}),0),0)` },
    { key: "crShort", header: "Cr short term", equation: "(t prev − t act) / yrs", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `IF(AND(MAX(N(${r("prevYrs")}),0)>0,MAX(N(${r("tprev")}),0)>0,${tAct(r)}>0),MAX(MAX(N(${r("tprev")}),0)-${tAct(r)},0)/MAX(N(${r("prevYrs")}),0),0)` },
    { key: "crGov", header: "Cr governing", equation: "max(long, short)", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `MAX(${r("crLong")},${r("crShort")})` },
    { key: "margin", header: "Corrosion margin", equation: "t act − t min", unit: u.length, group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(AND(${tAct(r)}>0,${r("tmin")}>0),MAX(${tAct(r)}-${r("tmin")},0),0)` },
    { key: "futureCA", header: "Future corrosion allowance", equation: "Cr × interval", unit: u.length, group: "result", width: 14, numFmt: "0.00",
      formula: (r) => `${r("crGov")}*${r("intervalUsed")}` },
    { key: "remMargin", header: "Remaining corrosion margin", equation: "margin − future allowance", unit: u.length, group: "result", width: 15, numFmt: "0.00",
      formula: (r) => `MAX(${r("margin")}-${r("futureCA")},0)` },
    { key: "life", header: "Remaining life", equation: "(t act − t min) / Cr", unit: "yr", group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(${r("crGov")}>0,${r("margin")}/${r("crGov")},0)` },
    { key: "tproj", header: "Projected thickness", equation: "t act − Cr × interval", unit: u.length, group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(${tAct(r)}>0,MAX(${tAct(r)}-${r("crGov")}*${r("intervalUsed")},0),0)` },
  ];
}

export function lifeConditionalRules(pressureKey = "P", mawpKey = "mawp"): ConditionalRule[] {
  return [
    { key: mawpKey, expression: (r) => `AND(ISNUMBER(${r(mawpKey)}),ISNUMBER(${r(pressureKey)}),${r(mawpKey)}<${r(pressureKey)})`, color: RESULT_COLORS.red },
    { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}<=5.2)`, color: RESULT_COLORS.red },
    { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}>5.2,${r("life")}<=10)`, color: RESULT_COLORS.orange },
    { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}>10)`, color: RESULT_COLORS.green },
    { key: "tact", expression: (r) => `AND(ISNUMBER(${r("tact")}),ISNUMBER(${r("tmin")}),${r("tact")}<${r("tmin")})`, color: RESULT_COLORS.red },
  ];
}

/** "Yes" / "No" / "N/A" for engine booleans that may be null. */
export function yesNo(value: boolean | null | undefined): CellValue {
  return value === true ? "Yes" : value === false ? "No" : "N/A";
}

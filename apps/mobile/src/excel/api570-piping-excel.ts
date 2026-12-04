/**
 * API 570 Piping Excel export. Each calculated column carries an Excel formula that
 * reproduces calculateApi570Piping() (packages/calc-engine/src/api570/piping.ts)
 * for every piping code, including blank-field fallbacks, the API RP 574 threshold
 * lookup, the three-way governing minimum, corrosion rates and remaining life.
 * Display units follow the app's unit system; formulas are unit-consistent.
 */
import { convertFromSI } from "@api-calc-pro/calc-engine";
import type { Api570PipingCode, Api570PipingResultSI } from "@api-calc-pro/calc-engine";
import type { Api570PipingInputSnapshot } from "../local-data/models.ts";
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import { RESULT_COLORS } from "./excel-sheet.ts";
import type { CellValue, ExcelColumn, ExcelTable } from "./excel-sheet.ts";

const CODE_TEXT: Record<Api570PipingCode, string> = {
  "b31.1": "B31.1", "b31.3": "B31.3", "b31.4": "B31.4", "b31.5": "B31.5", "b31.8": "B31.8", "b31.9": "B31.9",
  "b31.12-ip": "B31.12 IP", "b31.12-pl": "B31.12 PL", "b31.2": "B31.2", "b31.6": "B31.6", "b31.7": "B31.7",
  "b31.8s": "B31.8S", "b31.10": "B31.10", "b31.11": "B31.11",
};
export const PIPING_CODE_OPTIONS = Object.values(CODE_TEXT);

/** Equation shown in the header for the code of the formula row. */
const THICKNESS_EQUATION: Record<string, string> = {
  "B31.3": "P·D / [2(S·E·W + P·Y)]", "B31.1": "P·D / [2(S·E·W + P·Y)]", "B31.4": "P·D / (2S)", "B31.5": "P·D / [2(S + P·Y)]",
  "B31.8": "P·D / (2·S·F·E·T)", "B31.9": "P·D / (2·S·E)", "B31.12 IP": "P·D / [2(S·E·Mf + P·Y)]", "B31.12 PL": "P·D / (2·S·F·E·T·Hf)", NONE: "no active equation",
};
const MAWP_EQUATION: Record<string, string> = {
  "B31.3": "2SEW(t−c) / [D − 2Y(t−c)]", "B31.1": "2SEW(t−c) / [D − 2Y(t−c)]", "B31.4": "2S(t−c) / D", "B31.5": "2S(t−c) / [D − 2Y(t−c)]",
  "B31.8": "2SFET·t / D", "B31.9": "2SE(t−c) / D", "B31.12 IP": "2S·E·Mf(t−c) / [D − 2Y(t−c)]", "B31.12 PL": "2SFET·Hf·t / D", NONE: "no active equation",
};

/** Equation family behind each code (same routing as API570_PIPING_CODE_DEFINITIONS). */
export function equationModeFor(codeText: string): string {
  switch (codeText) {
    case "B31.1": return "B31.1";
    case "B31.3": case "B31.6": case "B31.10": return "B31.3";
    case "B31.4": case "B31.11": return "B31.4";
    case "B31.5": return "B31.5";
    case "B31.8": case "B31.8S": return "B31.8";
    case "B31.9": return "B31.9";
    case "B31.12 IP": return "B31.12 IP";
    case "B31.12 PL": return "B31.12 PL";
    default: return "NONE";
  }
}

interface Units { length: string; pressure: string; temperature: string; rate: string; mmToLength: string; tempToC: (ref: string) => string }
function unitsFor(system: UnitSystem): Units {
  return system === "us-customary"
    ? { length: "in", pressure: "psi", temperature: "°F", rate: "in/yr", mmToLength: "/25.4", tempToC: (ref) => `(N(${ref})-32)*5/9` }
    : { length: "mm", pressure: "MPa", temperature: "°C", rate: "mm/yr", mmToLength: "", tempToC: (ref) => `N(${ref})` };
}

/** API RP 574 table (mm) as nested IFs on NPS; same rows as selectApi574PipingMinimumThickness. */
function api574Lookup(nps: string, values: [number, number, number, number, number, number, number]): string {
  const [a, b, c, d, e, f, g] = values;
  return `IF(AND(${nps}>=0.5,${nps}<=1),${a},IF(ABS(${nps}-1.5)<1E-9,${b},IF(ABS(${nps}-2)<1E-9,${c},IF(ABS(${nps}-3)<1E-9,${d},IF(ABS(${nps}-4)<1E-9,${e},IF(AND(${nps}>=6,${nps}<=18),${f},IF(AND(${nps}>=20,${nps}<=24),${g},0)))))))`;
}

export function pipingColumns(system: UnitSystem, formulaCodeText: string): ExcelColumn[] {
  const u = unitsFor(system);
  const mode = equationModeFor(formulaCodeText);
  const L = "0.00";
  // Effective values with the engine's blank/invalid fallbacks.
  const P = (r: (k: string) => string) => `N(${r("P")})`;
  const D = (r: (k: string) => string) => `N(${r("D")})`;
  const S = (r: (k: string) => string) => `N(${r("S")})`;
  const E = (r: (k: string) => string) => `N(${r("E")})`;
  const fallback1 = (key: string) => (r: (k: string) => string) => `IF(N(${r(key)})>0,N(${r(key)}),1)`;
  const W = fallback1("W"), F = fallback1("F"), T = fallback1("T"), Mf = fallback1("Mf"), Hf = fallback1("Hf");
  const Y = (r: (k: string) => string) => `MAX(N(${r("Y")}),0)`;
  const c = (r: (k: string) => string) => `MAX(N(${r("c")}),0)`;
  const m = (r: (k: string) => string) => r("mode");
  const allow = (r: (k: string) => string) => `NOT(OR(${m(r)}="B31.8",${m(r)}="B31.12 PL",${m(r)}="NONE"))`;
  const valid = (r: (k: string) => string) => `AND(${m(r)}<>"NONE",${D(r)}>0,${P(r)}>0,${S(r)}>0,OR(${m(r)}="B31.4",${m(r)}="B31.5",${E(r)}>0))`;
  const mawp = (thickness: (r: (k: string) => string) => string) => (r: (k: string) => string) => {
    const t = thickness(r);
    const tt = `MAX(${t}-IF(${allow(r)},${c(r)},0),0)`;
    return `IF(NOT(${valid(r)}),0,IF(NOT(AND(${D(r)}>0,${S(r)}>0,${t}>0)),0,IF(${tt}<=0,0,`
      + `IF(OR(${m(r)}="B31.1",${m(r)}="B31.3"),IF(AND(${E(r)}>0,${D(r)}-2*${Y(r)}*${tt}>0),2*${S(r)}*${E(r)}*${W(r)}*${tt}/(${D(r)}-2*${Y(r)}*${tt}),0),`
      + `IF(${m(r)}="B31.4",2*${S(r)}*${tt}/${D(r)},`
      + `IF(${m(r)}="B31.5",IF(${D(r)}-2*${Y(r)}*${tt}>0,2*${S(r)}*${tt}/(${D(r)}-2*${Y(r)}*${tt}),0),`
      + `IF(${m(r)}="B31.8",IF(AND(${E(r)}>0,${F(r)}>0,${T(r)}>0),2*${S(r)}*${F(r)}*${E(r)}*${T(r)}*${tt}/${D(r)},0),`
      + `IF(${m(r)}="B31.9",IF(${E(r)}>0,2*${S(r)}*${E(r)}*${tt}/${D(r)},0),`
      + `IF(${m(r)}="B31.12 IP",IF(AND(${E(r)}>0,${Mf(r)}>0,${D(r)}-2*${Y(r)}*${tt}>0),2*${S(r)}*${E(r)}*${Mf(r)}*${tt}/(${D(r)}-2*${Y(r)}*${tt}),0),`
      + `IF(${m(r)}="B31.12 PL",IF(AND(${E(r)}>0,${F(r)}>0,${T(r)}>0,${Hf(r)}>0),2*${S(r)}*${F(r)}*${E(r)}*${T(r)}*${Hf(r)}*${tt}/${D(r)},0),0)))))))))`;
  };
  const tAct = (r: (k: string) => string) => `MAX(N(${r("tact")}),0)`;
  const nps = (r: (k: string) => string) => `MAX(N(${r("nps")}),0)`;
  const autoAllowed = (r: (k: string) => string) => `${u.tempToC(r("temp"))}<=205`;
  const basisAlert = (r: (k: string) => string) => `${r("basis")}="alert"`;
  const manual574 = (r: (k: string) => string) => `${r("manual574")}<>""`;
  const validYear = (ref: string, asOf: string) => `AND(ISNUMBER(${ref}),${ref}=INT(${ref}),${ref}>=1900,${ref}<=${asOf})`;
  const validMonth = (ref: string) => `AND(ISNUMBER(${ref}),${ref}=INT(${ref}),${ref}>=1,${ref}<=12)`;

  return [
    { key: "sl", header: "SL", group: "id", width: 6 },
    { key: "equipment", header: "Line name / Equipment", group: "id", width: 30 },
    { key: "component", header: "Line number / Component", group: "id", width: 22 },
    { key: "date", header: "Calculation date", group: "id", width: 14 },
    { key: "code", header: "Piping code", group: "input", width: 12, options: PIPING_CODE_OPTIONS },
    { key: "material", header: "Material", group: "input", width: 22 },
    { key: "nps", header: "NPS", unit: "in", group: "input", width: 8 },
    { key: "temp", header: "Design temperature", unit: u.temperature, group: "input", width: 12, numFmt: "0.0" },
    { key: "P", header: "P, internal design pressure", unit: u.pressure, group: "input", width: 13, numFmt: "0.00" },
    { key: "D", header: "D, outside diameter", unit: u.length, group: "input", width: 12, numFmt: L },
    { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: "0.00" },
    { key: "E", header: "E, longitudinal quality factor", group: "input", width: 13, numFmt: "0.00" },
    { key: "W", header: "W, weld strength reduction factor", group: "input", width: 13, numFmt: "0.00" },
    { key: "Y", header: "Y coefficient", group: "input", width: 11, numFmt: "0.00" },
    { key: "F", header: "F, design factor", group: "input", width: 11, numFmt: "0.00" },
    { key: "T", header: "T, temperature derating factor", group: "input", width: 13, numFmt: "0.00" },
    { key: "Mf", header: "Mf, hydrogen material factor", group: "input", width: 13, numFmt: "0.00" },
    { key: "Hf", header: "Hf, hydrogen factor", group: "input", width: 11, numFmt: "0.00" },
    { key: "c", header: "A / c allowance", unit: u.length, group: "input", width: 11, numFmt: L },
    { key: "torg", header: "t org / nominal thickness", unit: u.length, group: "input", width: 13, numFmt: L },
    { key: "tprev", header: "t prev", unit: u.length, group: "input", width: 11, numFmt: L },
    { key: "tact", header: "t act", unit: u.length, group: "input", width: 11, numFmt: L },
    { key: "buildY", header: "Build year", unit: "Y", group: "input", width: 10 },
    { key: "buildM", header: "Build month (1–12, blank = unknown)", group: "input", width: 13, options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
    { key: "prevY", header: "Previous inspection year", unit: "Y", group: "input", width: 12 },
    { key: "prevM", header: "Previous inspection month (1–12, blank = unknown)", group: "input", width: 15, options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
    { key: "asY", header: "As-of year", unit: "Y", group: "input", width: 10 },
    { key: "asM", header: "As-of month", group: "input", width: 10 },
    { key: "yrsManual", header: "Years in service — manual (blank = from dates)", unit: "yr", group: "input", width: 15, numFmt: "0.00" },
    { key: "prevYrsManual", header: "Years since previous inspection — manual (blank = from dates)", unit: "yr", group: "input", width: 17, numFmt: "0.00" },
    { key: "interval", header: "Future inspection interval", unit: "yr", group: "input", width: 12 },
    { key: "basis", header: "API 574 thickness field", group: "input", width: 12, options: ["structural", "alert"] },
    { key: "manual574", header: "API 574 threshold — manual (blank = table)", unit: u.length, group: "input", width: 15, numFmt: L },
    { key: "minManual", header: "Governing minimum — manual (blank = automatic)", unit: u.length, group: "input", width: 15, numFmt: L },

    { key: "mode", header: "Equation used", equation: "by piping code", group: "result", width: 12,
      formula: (r) => `IF(${r("code")}="B31.1","B31.1",IF(OR(${r("code")}="B31.3",${r("code")}="B31.6",${r("code")}="B31.10"),"B31.3",IF(OR(${r("code")}="B31.4",${r("code")}="B31.11"),"B31.4",IF(${r("code")}="B31.5","B31.5",IF(OR(${r("code")}="B31.8",${r("code")}="B31.8S"),"B31.8",IF(${r("code")}="B31.9","B31.9",IF(${r("code")}="B31.12 IP","B31.12 IP",IF(${r("code")}="B31.12 PL","B31.12 PL","NONE"))))))))` },
    { key: "yrs", header: "Years in service", equation: "as-of − build", unit: "yr", group: "result", width: 12, numFmt: "0.00",
      formula: (r) => `IF(${r("yrsManual")}<>"",N(${r("yrsManual")}),IF(NOT(${validYear(r("buildY"), r("asY"))}),0,IF(${r("buildM")}="",${r("asY")}-${r("buildY")},IF(NOT(${validMonth(r("buildM"))}),0,MAX(((${r("asY")}-${r("buildY")})*12+${r("asM")}-${r("buildM")})/12,0)))))` },
    { key: "prevYrs", header: "Years since previous inspection", equation: "as-of − previous", unit: "yr", group: "result", width: 14, numFmt: "0.00",
      formula: (r) => `IF(${r("prevYrsManual")}<>"",N(${r("prevYrsManual")}),IF(OR(NOT(${validYear(r("buildY"), r("asY"))}),NOT(${validYear(r("prevY"), r("asY"))}),${r("prevY")}<${r("buildY")},AND(${r("buildM")}<>"",NOT(${validMonth(r("buildM"))}))),0,IF(AND(${r("buildM")}<>"",${r("prevM")}<>"",${r("prevY")}=${r("buildY")},N(${r("prevM")})<N(${r("buildM")})),0,IF(${r("prevM")}="",${r("asY")}-${r("prevY")},IF(NOT(${validMonth(r("prevM"))}),0,MAX(((${r("asY")}-${r("prevY")})*12+${r("asM")}-${r("prevM")})/12,0))))))` },
    { key: "intervalUsed", header: "Interval used", equation: "whole 1–20, else 5", unit: "yr", group: "result", width: 11,
      formula: (r) => `IF(ISNUMBER(${r("interval")}),IF(INT(${r("interval")})=${r("interval")},MIN(MAX(${r("interval")},1),20),5),5)` },
    { key: "tpd", header: "Pressure design thickness", equation: THICKNESS_EQUATION[mode], unit: u.length, group: "result", width: 17, numFmt: L,
      formula: (r) => `IF(NOT(${valid(r)}),0,`
        + `IF(OR(${m(r)}="B31.1",${m(r)}="B31.3"),IF(2*(${S(r)}*${E(r)}*${W(r)}+${P(r)}*${Y(r)})>0,${P(r)}*${D(r)}/(2*(${S(r)}*${E(r)}*${W(r)}+${P(r)}*${Y(r)})),0),`
        + `IF(${m(r)}="B31.4",IF(${S(r)}>0,${P(r)}*${D(r)}/(2*${S(r)}),0),`
        + `IF(${m(r)}="B31.5",IF(2*(${S(r)}+${P(r)}*${Y(r)})>0,${P(r)}*${D(r)}/(2*(${S(r)}+${P(r)}*${Y(r)})),0),`
        + `IF(${m(r)}="B31.8",IF(AND(${S(r)}>0,${F(r)}>0,${E(r)}>0,${T(r)}>0),${P(r)}*${D(r)}/(2*${S(r)}*${F(r)}*${E(r)}*${T(r)}),0),`
        + `IF(${m(r)}="B31.9",IF(AND(${S(r)}>0,${E(r)}>0),${P(r)}*${D(r)}/(2*${S(r)}*${E(r)}),0),`
        + `IF(${m(r)}="B31.12 IP",IF(2*(${S(r)}*${E(r)}*${Mf(r)}+${P(r)}*${Y(r)})>0,${P(r)}*${D(r)}/(2*(${S(r)}*${E(r)}*${Mf(r)}+${P(r)}*${Y(r)})),0),`
        + `IF(${m(r)}="B31.12 PL",IF(AND(${S(r)}>0,${F(r)}>0,${E(r)}>0,${T(r)}>0,${Hf(r)}>0),${P(r)}*${D(r)}/(2*${S(r)}*${F(r)}*${E(r)}*${T(r)}*${Hf(r)}),0),0))))))))` },
    { key: "treq", header: "Pressure required thickness", equation: "t + c (c where the code uses it)", unit: u.length, group: "result", width: 17, numFmt: L,
      formula: (r) => `IF(${r("tpd")}>0,${r("tpd")}+IF(${allow(r)},${c(r)},0),0)` },
    { key: "s574", header: "Min. structural thickness as per API 574", equation: "table by NPS (≤ 205 °C) or manual", unit: u.length, group: "result", width: 17, numFmt: L,
      formula: (r) => `IF(AND(${manual574(r)},NOT(${basisAlert(r)})),MAX(N(${r("manual574")}),0),IF(${autoAllowed(r)},${api574Lookup(nps(r), [1.8, 1.8, 1.8, 2, 2.3, 2.8, 3.1])}${u.mmToLength},0))` },
    { key: "a574", header: "Min. alert thickness as per API 574", equation: "table by NPS (≤ 205 °C) or manual", unit: u.length, group: "result", width: 17, numFmt: L,
      formula: (r) => `IF(AND(${manual574(r)},${basisAlert(r)}),MAX(N(${r("manual574")}),0),IF(${autoAllowed(r)},${api574Lookup(nps(r), [2, 2.3, 2.5, 2.8, 3.1, 3.3, 3.6])}${u.mmToLength},0))` },
    { key: "tmin", header: "Governing minimum thickness", equation: "max(t req, structural, alert)", unit: u.length, group: "result", width: 16, numFmt: L,
      formula: (r) => `IF(${r("minManual")}<>"",MAX(N(${r("minManual")}),0),MAX(${r("treq")},${r("s574")},${r("a574")}))` },
    { key: "tminBasis", header: "Governing minimum basis", equation: "largest of the three", group: "result", width: 18,
      formula: (r) => `IF(${r("minManual")}<>"","manual governing minimum",IF(AND(${r("treq")}>=${r("s574")},${r("treq")}>=${r("a574")}),"pressure required",IF(${r("a574")}>=${r("s574")},IF(AND(${manual574(r)},${basisAlert(r)}),"manual alert threshold","API 574 alert"),IF(AND(${manual574(r)},NOT(${basisAlert(r)})),"manual structural threshold","API 574 structural"))))` },
    { key: "crLong", header: "Cr long term", equation: "(t org − t act) / yrs", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `IF(AND(${r("yrs")}>0,N(${r("torg")})>0,${tAct(r)}>0),MAX(N(${r("torg")})-${tAct(r)},0)/${r("yrs")},0)` },
    { key: "crShort", header: "Cr short term", equation: "(t prev − t act) / yrs", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `IF(AND(${r("prevYrs")}>0,N(${r("tprev")})>0,${tAct(r)}>0),MAX(N(${r("tprev")})-${tAct(r)},0)/${r("prevYrs")},0)` },
    { key: "crGov", header: "Cr governing", equation: "max(long, short)", unit: u.rate, group: "result", width: 14, numFmt: "0.000",
      formula: (r) => `MAX(${r("crLong")},${r("crShort")})` },
    { key: "margin", header: "Corrosion margin", equation: "t act − t min", unit: u.length, group: "result", width: 13, numFmt: L,
      formula: (r) => `IF(AND(${tAct(r)}>0,${r("tmin")}>0),MAX(${tAct(r)}-${r("tmin")},0),0)` },
    { key: "futureCA", header: "Future corrosion allowance", equation: "Cr × interval", unit: u.length, group: "result", width: 14, numFmt: L,
      formula: (r) => `${r("crGov")}*${r("intervalUsed")}` },
    { key: "remMargin", header: "Remaining corrosion margin", equation: "margin − future allowance", unit: u.length, group: "result", width: 15, numFmt: L,
      formula: (r) => `MAX(${r("margin")}-${r("futureCA")},0)` },
    { key: "life", header: "Remaining life", equation: "(t act − t min) / Cr", unit: "yr", group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(${r("crGov")}>0,${r("margin")}/${r("crGov")},0)` },
    { key: "tproj", header: "Projected thickness", equation: "t act − Cr × interval", unit: u.length, group: "result", width: 13, numFmt: L,
      formula: (r) => `IF(${tAct(r)}>0,MAX(${tAct(r)}-${r("crGov")}*${r("intervalUsed")},0),0)` },
    { key: "mawp", header: "MAWP from t act", equation: MAWP_EQUATION[mode], unit: u.pressure, group: "result", width: 18, numFmt: "0.00",
      formula: mawp(tAct) },
    { key: "mawpFuture", header: "Future MAWP from projected t", equation: MAWP_EQUATION[mode], unit: u.pressure, group: "result", width: 18, numFmt: "0.00",
      formula: mawp((r) => r("tproj")) },
    { key: "hydro", header: "Hydrostatic test pressure", equation: "1.5 × P (planning)", unit: u.pressure, group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(${P(r)}>0,1.5*${P(r)},0)` },
    { key: "pneumatic", header: "Pneumatic test pressure", equation: "1.1 × P (planning)", unit: u.pressure, group: "result", width: 13, numFmt: "0.00",
      formula: (r) => `IF(${P(r)}>0,1.1*${P(r)},0)` },
  ];
}

export interface PipingExportEntry {
  equipment: string;
  component: string;
  /** Calculation date shown in the sheet. */
  date: Date;
  /** As-of month used for automatic years (the app uses the current month). */
  asOf: { year: number; month: number };
  snapshot: Api570PipingInputSnapshot;
  result: Api570PipingResultSI;
}

function textOrNull(value: string | undefined): string | null {
  return value && value.trim() ? value.trim() : null;
}
function numberOrText(value: string | undefined): CellValue {
  const text = textOrNull(value);
  if (text === null) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : text;
}

function automaticYears(build: number, buildMonth: number | null, asOf: { year: number; month: number }): number {
  if (!Number.isInteger(build) || build < 1900 || build > asOf.year) return 0;
  if (buildMonth === null) return asOf.year - build;
  return Math.max(((asOf.year - build) * 12 + asOf.month - buildMonth) / 12, 0);
}

/** Converts one saved or live Piping calculation into a sheet row in the chosen unit system. */
export function pipingRow(entry: PipingExportEntry, index: number, system: UnitSystem, materialLabel: string): Record<string, CellValue> {
  const { snapshot, result } = entry;
  const input = snapshot.engineInput;
  const length = (mm: number | undefined) => (mm === undefined || !Number.isFinite(mm) ? null : convertFromSI(mm, "length", system));
  const pressure = (mpa: number) => convertFromSI(mpa, "pressure", system);
  const rate = (mmPerYear: number) => convertFromSI(mmPerYear, "length", system);
  const buildMonth = snapshot.buildMonth ? Number(snapshot.buildMonth) : null;
  const previousMonth = snapshot.previousInspectionMonth ? Number(snapshot.previousInspectionMonth) : null;
  const buildYear = numberOrText(snapshot.buildYear);
  const previousYear = numberOrText(snapshot.previousInspectionYear);

  // Years: keep the date formula when it reproduces the value the app used; otherwise record the used value as manual.
  const serviceFromDates = automaticYears(Number(snapshot.buildYear), buildMonth, entry.asOf);
  const yearsManual = snapshot.serviceYearsMode === "manual" || Math.abs(serviceFromDates - input.yearsInService) > 1e-9 ? input.yearsInService : null;
  const previousFromDates = (() => {
    const p = Number(snapshot.previousInspectionYear); const b = Number(snapshot.buildYear);
    if (!Number.isInteger(b) || b < 1900 || b > entry.asOf.year || !Number.isInteger(p) || p < 1900 || p > entry.asOf.year || p < b) return 0;
    if (buildMonth !== null && previousMonth !== null && p === b && previousMonth < buildMonth) return 0;
    if (previousMonth === null) return entry.asOf.year - p;
    return Math.max(((entry.asOf.year - p) * 12 + entry.asOf.month - previousMonth) / 12, 0);
  })();
  const previousManual = snapshot.inspectionYearsMode === "manual" || Math.abs(previousFromDates - input.yearsSincePreviousInspection) > 1e-9 ? input.yearsSincePreviousInspection : null;

  const codeText = CODE_TEXT[snapshot.pipingCode] ?? snapshot.pipingCode;
  const manual574 = input.structuralMinimumThicknessMm;
  return {
    sl: index + 1,
    equipment: entry.equipment || null,
    component: entry.component || null,
    date: entry.date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    code: codeText,
    material: materialLabel || null,
    nps: input.nominalPipeSizeIn ?? null,
    temp: input.designTemperatureC === undefined ? null : convertFromSI(input.designTemperatureC, "temperature", system),
    P: pressure(input.designPressureMpa),
    D: length(input.outsideDiameterMm),
    S: pressure(input.allowableStressMpa),
    E: numberOrText(snapshot.qualityFactor),
    W: numberOrText(snapshot.weldFactor),
    Y: numberOrText(snapshot.yCoefficient),
    F: numberOrText(snapshot.designFactor),
    T: numberOrText(snapshot.temperatureFactor),
    Mf: numberOrText(snapshot.hydrogenMaterialFactor),
    Hf: numberOrText(snapshot.hydrogenFactor),
    c: length(input.allowanceMm ?? 0),
    torg: length(input.originalThicknessMm),
    tprev: length(input.previousThicknessMm),
    tact: length(input.actualThicknessMm),
    buildY: buildYear,
    buildM: buildMonth,
    prevY: previousYear,
    prevM: previousMonth,
    asY: entry.asOf.year,
    asM: entry.asOf.month,
    yrsManual: yearsManual,
    prevYrsManual: previousManual,
    interval: numberOrText(snapshot.intervalYears),
    basis: result.api574ThicknessBasisUsed,
    manual574: manual574 === undefined ? null : length(manual574),
    minManual: input.minimumThicknessMm === undefined ? null : length(input.minimumThicknessMm),

    mode: equationModeFor(codeText),
    yrs: input.yearsInService,
    prevYrs: input.yearsSincePreviousInspection,
    intervalUsed: result.intervalYears,
    tpd: length(result.pressureDesignThicknessMm),
    treq: length(result.requiredThicknessMm),
    s574: length(result.api574StructuralThicknessMmUsed),
    a574: length(result.api574AlertThicknessMmUsed),
    tmin: length(result.minimumThicknessUsedMm),
    tminBasis: result.minimumThicknessBasis === "pressure-required" ? "pressure required"
      : result.minimumThicknessBasis === "api574-structural" ? "API 574 structural"
        : result.minimumThicknessBasis === "api574-alert" ? "API 574 alert"
          : result.minimumThicknessBasis.replaceAll("-", " "),
    crLong: rate(result.longTermCorrosionRateMmPerYear),
    crShort: rate(result.shortTermCorrosionRateMmPerYear),
    crGov: rate(result.governingCorrosionRateMmPerYear),
    margin: length(result.corrosionAllowanceMm),
    futureCA: length(result.futureCorrosionAllowanceMm),
    remMargin: length(result.remainingCorrosionAllowanceMm),
    life: result.remainingLifeYears,
    tproj: length(result.projectedThicknessMm),
    mawp: pressure(result.governingMawpMpa),
    mawpFuture: pressure(result.futureMawpMpa),
    hydro: pressure(result.hydrostaticTestPressureMpa),
    pneumatic: pressure(result.pneumaticTestPressureMpa),
  };
}

export function pipingTable(entries: PipingExportEntry[], system: UnitSystem, materialLabels: string[], scopeLabel: string): ExcelTable {
  const first = entries[0];
  const formulaCode = first ? CODE_TEXT[first.snapshot.pipingCode] ?? "B31.3" : "B31.3";
  const columns = pipingColumns(system, formulaCode);
  const units = system === "us-customary" ? "US customary (in, psi, °F)" : "SI (mm, MPa, °C)";
  return {
    sheetName: "API 570 Piping",
    title: "API 570 PIPING — INSPECTION CALCULATION",
    subtitle: `${scopeLabel} · Units: ${units} · Row 1 holds live formulas (copy it down for more lines); rows below it are saved results · ApicalCX`,
    columns,
    rows: entries.map((entry, index) => pipingRow(entry, index, system, materialLabels[index] ?? "")),
    conditional: [
      { key: "mawp", expression: (r) => `AND(ISNUMBER(${r("mawp")}),ISNUMBER(${r("P")}),${r("mawp")}<${r("P")})`, color: RESULT_COLORS.red },
      { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}<=5.2)`, color: RESULT_COLORS.red },
      { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}>5.2,${r("life")}<=10)`, color: RESULT_COLORS.orange },
      { key: "life", expression: (r) => `AND(ISNUMBER(${r("life")}),${r("life")}>10)`, color: RESULT_COLORS.green },
      { key: "tact", expression: (r) => `AND(ISNUMBER(${r("tact")}),ISNUMBER(${r("tmin")}),${r("tact")}<${r("tmin")})`, color: RESULT_COLORS.red },
    ],
    spareRows: 20,
  };
}

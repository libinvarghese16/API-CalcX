/**
 * Excel export definitions for the API 570 Tube, Header and the "Other piping"
 * tools. Each formula mirrors packages/calc-engine/src/api570/<tool>.ts; values
 * are in the units the app shows (metric mm/MPa/°C or US in/psi/°F).
 */
import { convertFromSI, convertUnitToSI, listApi570PipingMaterialGrades } from "@api-calc-pro/calc-engine";
import type {
  Api570FilletWeldResultSI, Api570FlangeHydroTestResultSI, Api570HeaderResultSI, Api570HydroTestResultSI,
  Api570PneumaticTestResultSI, Api570PressureDesignResultSI, Api570SoilResistivityResultSI, Api570TensionTestResultSI,
  Api570TubeResultSI, Api570ValveFittingsResultSI, EngineeringUnit, UnitSystem,
} from "@api-calc-pro/calc-engine";
import type {
  Api570FilletWeldInputSnapshot, Api570FlangeHydroTestInputSnapshot, Api570HeaderInputSnapshot, Api570HydroTestInputSnapshot,
  Api570PneumaticTestInputSnapshot, Api570PressureDesignInputSnapshot, Api570SoilResistivityInputSnapshot, Api570TensionTestInputSnapshot,
  Api570TubeInputSnapshot, Api570ValveFittingsInputSnapshot,
} from "../local-data/models.ts";
import type { CellValue, ConditionalRule, ExcelColumn } from "./excel-sheet.ts";
import { RESULT_COLORS } from "./excel-sheet.ts";
import type { CalculatorExcelSpec } from "./calculator-spec.ts";
import {
  cmlColumn, converters, corrosionColumns, displayUnits, idColumns, idValues, intervalUsedColumn, lifeConditionalRules,
  readingColumns, readingValues, tactFromReadingsColumn, yearInputColumns, yearResultColumns, yearValues, yesNo,
} from "./calc-helpers.ts";
import type { DisplayUnits, ExportEntry, Ref } from "./calc-helpers.ts";

const lengthFmt = (system: UnitSystem) => (system === "us-customary" ? "0.000" : "0.00");
const P2 = "0.00";

/** undefined → blank; a value that is present but not a number → 0 (the engine's finiteOrZero). */
function optionalNumber(value: number | undefined, convert: (v: number) => CellValue = (v) => v): CellValue {
  if (value === undefined) return null;
  return Number.isFinite(value) ? convert(value) : 0;
}

interface MaterialSource { materialSpec?: string; gradeKey?: string; stressMode?: string }
export function materialLabel(snapshot: MaterialSource, manual = snapshot.stressMode === "manual"): string | null {
  if (manual) return "Manual allowable stress";
  const spec = snapshot.materialSpec ?? "";
  const grade = listApi570PipingMaterialGrades(spec).find((option) => option.key === snapshot.gradeKey);
  return [spec, grade?.label].filter(Boolean).join(" ") || null;
}

interface FieldSnapshot { value: string; unit: EngineeringUnit; quantity: string }
/** A snapshot field (as entered) converted to the display unit; blank stays blank. */
function fieldInDisplay(field: FieldSnapshot | undefined, quantity: "temperature" | "length" | "pressure", system: UnitSystem): CellValue {
  if (!field || !field.value.trim()) return null;
  const parsed = Number(field.value);
  if (!Number.isFinite(parsed)) return null;
  return convertFromSI(convertUnitToSI(parsed, quantity, field.unit), quantity, system);
}

const materialColumn: ExcelColumn = { key: "material", header: "Material", group: "input", width: 22 };
const temperatureColumn = (u: DisplayUnits, key = "temp", header = "Design temperature"): ExcelColumn =>
  ({ key, header, unit: u.temperature, group: "input", width: 12, numFmt: "0.0" });

/* ------------------------------------------------------------------ Tube / Header */

/** Shared thickness-history inputs for Tube and Header. */
function historyInputColumns(u: DisplayUnits, L: string): ExcelColumn[] {
  return [
    { key: "torg", header: "t org / nominal thickness", unit: u.length, group: "input", width: 13, numFmt: L },
    { key: "tprev", header: "t prev", unit: u.length, group: "input", width: 11, numFmt: L },
    { key: "struct", header: "Structural minimum (blank = none)", unit: u.length, group: "input", width: 14, numFmt: L },
    ...yearInputColumns(),
    { key: "interval", header: "Next inspection interval", unit: "yr", group: "input", width: 12 },
    { key: "minManual", header: "Manual t min (blank = automatic)", unit: u.length, group: "input", width: 14, numFmt: L },
  ];
}

function minimumColumns(u: DisplayUnits, L: string): ExcelColumn[] {
  return [
    { key: "tauto", header: "Automatic t min", equation: "max(t req, structural)", unit: u.length, group: "result", width: 13, numFmt: L,
      formula: (r) => `MAX(${r("treq")},MAX(N(${r("struct")}),0))` },
    { key: "tmin", header: "t min used", equation: "manual or automatic", unit: u.length, group: "result", width: 12, numFmt: L,
      formula: (r) => `IF(${r("minManual")}<>"",MAX(N(${r("minManual")}),0),${r("tauto")})` },
  ];
}

function testPressureColumns(u: DisplayUnits): ExcelColumn[] {
  return [
    { key: "hydro", header: "Hydrostatic test pressure", equation: "1.5 × P", unit: u.pressure, group: "result", width: 13, numFmt: P2,
      formula: (r) => `IF(N(${r("P")})>0,1.5*N(${r("P")}),0)` },
    { key: "pneumatic", header: "Pneumatic test pressure", equation: "1.1 × P", unit: u.pressure, group: "result", width: 13, numFmt: P2,
      formula: (r) => `IF(N(${r("P")})>0,1.1*N(${r("P")}),0)` },
  ];
}

interface HistorySnapshot {
  buildYear?: string; buildMonth?: string; previousInspectionYear?: string; previousInspectionMonth?: string;
  serviceYearsMode?: string; inspectionYearsMode?: string;
}
interface HistoryInput {
  originalThicknessMm: number; previousThicknessMm: number; actualThicknessMm: number; structuralMinimumThicknessMm?: number;
  minimumThicknessMm?: number; yearsInService: number; yearsSincePreviousInspection: number; nextInspectionYears: number;
}
interface HistoryResult {
  intervalYears: number; requiredThicknessMm: number; automaticMinimumThicknessMm: number; minimumThicknessUsedMm: number;
  longTermCorrosionRateMmPerYear: number; shortTermCorrosionRateMmPerYear: number; governingCorrosionRateMmPerYear: number;
  corrosionAllowanceMm: number; futureCorrosionAllowanceMm: number; remainingCorrosionAllowanceMm: number; remainingLifeYears: number;
  projectedThicknessMm: number; governingMawpMpa: number; futureMawpMpa: number; hydrostaticTestPressureMpa: number; pneumaticTestPressureMpa: number;
}

function historyValues(snapshot: HistorySnapshot, input: HistoryInput, result: HistoryResult, asOf: ExportEntry["asOf"], system: UnitSystem): Record<string, CellValue> {
  const c = converters(system);
  return {
    torg: c.length(input.originalThicknessMm),
    tprev: c.length(input.previousThicknessMm),
    ...readingValues(c.length(input.actualThicknessMm)),
    struct: optionalNumber(input.structuralMinimumThicknessMm, c.length),
    ...yearValues(snapshot, { yearsInService: input.yearsInService, yearsSincePreviousInspection: input.yearsSincePreviousInspection }, asOf),
    interval: Number.isFinite(input.nextInspectionYears) ? input.nextInspectionYears : null,
    minManual: optionalNumber(input.minimumThicknessMm, c.length),
    intervalUsed: result.intervalYears,
    treq: c.length(result.requiredThicknessMm),
    tauto: c.length(result.automaticMinimumThicknessMm),
    tmin: c.length(result.minimumThicknessUsedMm),
    crLong: c.rate(result.longTermCorrosionRateMmPerYear),
    crShort: c.rate(result.shortTermCorrosionRateMmPerYear),
    crGov: c.rate(result.governingCorrosionRateMmPerYear),
    margin: c.length(result.corrosionAllowanceMm),
    futureCA: c.length(result.futureCorrosionAllowanceMm),
    remMargin: c.length(result.remainingCorrosionAllowanceMm),
    life: result.remainingLifeYears,
    tproj: c.length(result.projectedThicknessMm),
    mawp: c.pressure(result.governingMawpMpa),
    mawpFuture: c.pressure(result.futureMawpMpa),
    hydro: c.pressure(result.hydrostaticTestPressureMpa),
    pneumatic: c.pressure(result.pneumaticTestPressureMpa),
  };
}

export const TUBE_END_OPTIONS = ["welded", "expanded"] as const;

export const tubeSpec: CalculatorExcelSpec<Api570TubeInputSnapshot, Api570TubeResultSI> = {
  id: "api570:tube",
  sheetName: "API 570 Tube",
  title: "API 570 TUBE — INSPECTION CALCULATION",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const W = (r: Ref) => `IF(${r("W")}="",1,N(${r("W")}))`;
    const valid = (r: Ref) => `AND(N(${r("D")})>0,N(${r("P")})>0,N(${r("S")})>0,${W(r)}>0,OR(${r("end")}="welded",${r("end")}="expanded"),OR(${r("end")}<>"expanded",N(${r("e")})>=0))`;
    const mawp = (r: Ref, t: string) => {
      const te = `(${t}-0.005*N(${r("D")})-${r("eUsed")})`;
      return `IF(AND(${valid(r)},${t}>0,${te}>0,N(${r("D")})-${te}>0),2*N(${r("S")})*${W(r)}*${te}/(N(${r("D")})-${te}),0)`;
    };
    return [
      ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
      ...readingColumns(u),
      { key: "end", header: "Tube end condition", group: "input", width: 12, options: TUBE_END_OPTIONS },
      materialColumn, temperatureColumn(u),
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "D", header: "D, outside diameter", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "W", header: "w, weld strength reduction factor (blank = 1)", group: "input", width: 14, numFmt: P2 },
      { key: "e", header: "e, expanded-end thickness factor", unit: u.length, group: "input", width: 14, numFmt: L },
      ...historyInputColumns(u, L),
      tactFromReadingsColumn(u, L),
      ...yearResultColumns(),
      intervalUsedColumn,
      { key: "eUsed", header: "e used", equation: "expanded ends only", unit: u.length, group: "result", width: 11, numFmt: L,
        formula: (r) => `IF(${r("end")}="expanded",MAX(N(${r("e")}),0),0)` },
      { key: "treq", header: "Pressure required thickness", equation: "P·D / (2Sw + P) + 0.005·D + e", unit: u.length, group: "result", width: 16, numFmt: L,
        formula: (r) => `IF(AND(${valid(r)},2*N(${r("S")})*${W(r)}+N(${r("P")})>0),N(${r("P")})*N(${r("D")})/(2*N(${r("S")})*${W(r)}+N(${r("P")}))+0.005*N(${r("D")})+${r("eUsed")},0)` },
      ...minimumColumns(u, L),
      ...corrosionColumns(u),
      { key: "mawp", header: "MAWP from t act", equation: "2Sw·t′ / (D − t′), t′ = t − 0.005D − e", unit: u.pressure, group: "result", width: 16, numFmt: P2,
        formula: (r) => mawp(r, `MAX(N(${r("tact")}),0)`) },
      { key: "mawpFuture", header: "Future MAWP", equation: "at projected thickness", unit: u.pressure, group: "result", width: 13, numFmt: P2,
        formula: (r) => mawp(r, r("tproj")) },
      ...testPressureColumns(u),
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      end: input.endCondition,
      material: materialLabel(snapshot),
      temp: fieldInDisplay(snapshot.fields.designTemperature as FieldSnapshot | undefined, "temperature", system),
      P: c.pressure(input.designPressureMpa),
      D: c.length(input.outsideDiameterMm),
      S: c.pressure(input.allowableStressMpa),
      W: optionalNumber(input.weldStrengthReductionFactor),
      e: optionalNumber(input.expandedEndThicknessFactorMm, c.length),
      eUsed: c.length(result.expandedEndThicknessFactorUsedMm),
      ...historyValues(snapshot, input, result, entry.asOf, system),
    };
  },
  conditional: lifeConditionalRules(),
};

export const headerSpec: CalculatorExcelSpec<Api570HeaderInputSnapshot, Api570HeaderResultSI> = {
  id: "api570:header",
  sheetName: "API 570 Header",
  title: "API 570 HEADER — INSPECTION CALCULATION",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const E = (r: Ref) => `IF(${r("E")}="",1,N(${r("E")}))`;
    const y = (r: Ref) => `IF(${r("y")}="",0,N(${r("y")}))`;
    const valid = (r: Ref) => `AND(N(${r("D")})>0,N(${r("P")})>0,N(${r("S")})>0,${E(r)}>0,${y(r)}>=0)`;
    const mawp = (r: Ref, t: string) =>
      `IF(AND(${valid(r)},${t}>0,N(${r("D")})-2*${y(r)}*${t}>0),2*N(${r("S")})*${E(r)}*${t}/(N(${r("D")})-2*${y(r)}*${t}),0)`;
    return [
      ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
      ...readingColumns(u),
      materialColumn, temperatureColumn(u),
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "D", header: "D, outside diameter", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "E", header: "E, joint or ligament efficiency (blank = 1)", group: "input", width: 14, numFmt: P2 },
      { key: "y", header: "y coefficient (blank = 0)", group: "input", width: 12, numFmt: P2 },
      ...historyInputColumns(u, L),
      tactFromReadingsColumn(u, L),
      ...yearResultColumns(),
      intervalUsedColumn,
      { key: "treq", header: "Pressure required thickness", equation: "P·D / (2SE + 2yP)", unit: u.length, group: "result", width: 15, numFmt: L,
        formula: (r) => `IF(AND(${valid(r)},2*N(${r("S")})*${E(r)}+2*${y(r)}*N(${r("P")})>0),N(${r("P")})*N(${r("D")})/(2*N(${r("S")})*${E(r)}+2*${y(r)}*N(${r("P")})),0)` },
      ...minimumColumns(u, L),
      ...corrosionColumns(u),
      { key: "mawp", header: "MAWP from t act", equation: "2SE·t / (D − 2y·t)", unit: u.pressure, group: "result", width: 14, numFmt: P2,
        formula: (r) => mawp(r, `MAX(N(${r("tact")}),0)`) },
      { key: "mawpFuture", header: "Future MAWP", equation: "at projected thickness", unit: u.pressure, group: "result", width: 13, numFmt: P2,
        formula: (r) => mawp(r, r("tproj")) },
      ...testPressureColumns(u),
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      material: materialLabel(snapshot),
      temp: fieldInDisplay(snapshot.fields.designTemperature as FieldSnapshot | undefined, "temperature", system),
      P: c.pressure(input.designPressureMpa),
      D: c.length(input.outsideDiameterMm),
      S: c.pressure(input.allowableStressMpa),
      E: optionalNumber(input.jointEfficiency),
      y: optionalNumber(input.yCoefficient),
      ...historyValues(snapshot, input, result, entry.asOf, system),
    };
  },
  conditional: lifeConditionalRules(),
};

/* ------------------------------------------------------------------ Other piping tools */

export const pressureDesignSpec: CalculatorExcelSpec<Api570PressureDesignInputSnapshot, Api570PressureDesignResultSI> = {
  id: "api570:pressure-design",
  sheetName: "Pressure Design",
  title: "API 574 PRESSURE DESIGN THICKNESS (BARLOW)",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const valid = (r: Ref) => `AND(N(${r("P")})>0,N(${r("D")})>0,N(${r("S")})>0)`;
    return [
      ...idColumns(),
      materialColumn, temperatureColumn(u),
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "D", header: "D, outside diameter", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "E", header: "E, quality factor (blank or ≤ 0 = 1)", group: "input", width: 14, numFmt: P2 },
      { key: "t", header: "Available corroded thickness", unit: u.length, group: "input", width: 14, numFmt: L },
      { key: "Eused", header: "E used", group: "result", width: 9, numFmt: P2, formula: (r) => `IF(N(${r("E")})>0,N(${r("E")}),1)` },
      { key: "treq", header: "Required thickness", equation: "P·D / (2SE)", unit: u.length, group: "result", width: 14, numFmt: L,
        formula: (r) => `IF(${valid(r)},N(${r("P")})*N(${r("D")})/(2*N(${r("S")})*${r("Eused")}),0)` },
      { key: "awp", header: "Allowable working pressure", equation: "2SE·t / D", unit: u.pressure, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(AND(${valid(r)},MAX(N(${r("t")}),0)>0),2*N(${r("S")})*${r("Eused")}*MAX(N(${r("t")}),0)/N(${r("D")}),0)` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      material: materialLabel(snapshot),
      temp: fieldInDisplay(snapshot.fields.designTemperature as FieldSnapshot | undefined, "temperature", system),
      P: c.pressure(input.designPressureMpa), D: c.length(input.outsideDiameterMm), S: c.pressure(input.allowableStressMpa),
      E: optionalNumber(input.qualityFactor), t: c.length(input.availableCorrodedThicknessMm),
      Eused: result.qualityFactorUsed, treq: c.length(result.requiredThicknessMm), awp: c.pressure(result.allowableWorkingPressureMpa),
    };
  },
  conditional: [
    { key: "awp", expression: (r) => `AND(ISNUMBER(${r("awp")}),ISNUMBER(${r("P")}),${r("awp")}<${r("P")})`, color: RESULT_COLORS.red },
    { key: "t", expression: (r) => `AND(ISNUMBER(${r("t")}),ISNUMBER(${r("treq")}),${r("t")}<${r("treq")})`, color: RESULT_COLORS.red },
  ],
};

export const VALVE_BASIS_OPTIONS = ["listed-rating", "code-derived-thickness", "screening-only"] as const;
const adequacyRules: (key: string) => ConditionalRule[] = (key) => [
  { key, expression: (r) => `${r(key)}="No"`, color: RESULT_COLORS.red },
  { key, expression: (r) => `${r(key)}="Yes"`, color: RESULT_COLORS.green },
];

export const valveFittingsSpec: CalculatorExcelSpec<Api570ValveFittingsInputSnapshot, Api570ValveFittingsResultSI> = {
  id: "api570:valve-fittings",
  sheetName: "Valves and Fittings",
  title: "API 574 VALVES AND FLANGED FITTINGS",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const basis = (r: Ref) => r("basis");
    return [
      ...idColumns(),
      { key: "basis", header: "Assessment basis", group: "input", width: 20, options: VALVE_BASIS_OPTIONS },
      materialColumn, temperatureColumn(u),
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "rated", header: "Listed component pressure rating", unit: u.pressure, group: "input", width: 15, numFmt: P2 },
      { key: "codeT", header: "Code-derived minimum thickness", unit: u.length, group: "input", width: 15, numFmt: L },
      { key: "D", header: "D, outside diameter", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "E", header: "E, quality factor (blank or ≤ 0 = 1)", group: "input", width: 14, numFmt: P2 },
      { key: "c", header: "Allowance", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "t", header: "Available wall thickness", unit: u.length, group: "input", width: 13, numFmt: L },
      { key: "status", header: "Assessment status", group: "result", width: 12, formula: (r) => `IF(${basis(r)}="screening-only","screening","complete")` },
      { key: "Eused", header: "E used", group: "result", width: 9, numFmt: P2, formula: (r) => `IF(N(${r("E")})>0,N(${r("E")}),1)` },
      { key: "cUsed", header: "Allowance used", unit: u.length, group: "result", width: 11, numFmt: L, formula: (r) => `MAX(N(${r("c")}),0)` },
      { key: "net", header: "Net available thickness", equation: "t − allowance", unit: u.length, group: "result", width: 13, numFmt: L,
        formula: (r) => `MAX(N(${r("t")})-${r("cUsed")},0)` },
      { key: "tpd", header: "Screening pressure design thickness", equation: "1.5 · P·D / (2SE)", unit: u.length, group: "result", width: 16, numFmt: L,
        formula: (r) => `IF(AND(N(${r("P")})>0,N(${r("D")})>0,N(${r("S")})>0),1.5*(N(${r("P")})*N(${r("D")})/(2*N(${r("S")})*${r("Eused")})),0)` },
      { key: "tminReq", header: "Minimum required thickness", equation: "by assessment basis", unit: u.length, group: "result", width: 14, numFmt: L,
        formula: (r) => `IF(${basis(r)}="code-derived-thickness",MAX(N(${r("codeT")}),0),IF(${basis(r)}="screening-only",IF(${r("tpd")}>0,${r("tpd")}+${r("cUsed")},0),0))` },
      { key: "awp", header: "Allowable working pressure", equation: "rating, or 2SE·net / (1.5D)", unit: u.pressure, group: "result", width: 15, numFmt: P2,
        formula: (r) => `IF(${basis(r)}="listed-rating",MAX(N(${r("rated")}),0),IF(${basis(r)}="screening-only",IF(AND(N(${r("D")})>0,N(${r("S")})>0,N(${r("t")})>=0,N(${r("t")})>${r("cUsed")}),2*N(${r("S")})*${r("Eused")}*${r("net")}/(1.5*N(${r("D")})),0),0))` },
      { key: "adequate", header: "Component adequate", group: "result", width: 12,
        formula: (r) => `IF(${basis(r)}="listed-rating",IF(MAX(N(${r("rated")}),0)>0,IF(MAX(N(${r("rated")}),0)>=N(${r("P")}),"Yes","No"),"N/A"),IF(${basis(r)}="code-derived-thickness",IF(MAX(N(${r("codeT")}),0)>0,IF(N(${r("t")})>=MAX(N(${r("codeT")}),0),"Yes","No"),"N/A"),"N/A"))` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      basis: input.assessmentBasis,
      material: materialLabel(snapshot),
      temp: fieldInDisplay(snapshot.fields.designTemperature as FieldSnapshot | undefined, "temperature", system),
      P: c.pressure(input.designPressureMpa), rated: optionalNumber(input.componentRatedPressureMpa, c.pressure),
      codeT: optionalNumber(input.codeRequiredThicknessMm, c.length), D: c.length(input.outsideDiameterMm), S: c.pressure(input.allowableStressMpa),
      E: optionalNumber(input.qualityFactor), c: optionalNumber(input.allowanceMm, c.length), t: c.length(input.availableWallThicknessMm),
      status: result.assessmentStatus, Eused: result.qualityFactorUsed, cUsed: c.length(result.allowanceUsedMm), net: c.length(result.netAvailableThicknessMm),
      tpd: c.length(result.pressureDesignThicknessMm), tminReq: c.length(result.minimumRequiredThicknessMm),
      awp: c.pressure(result.allowableWorkingPressureMpa), adequate: yesNo(result.componentAdequate),
    };
  },
  conditional: adequacyRules("adequate"),
};

export const hydroTestSpec: CalculatorExcelSpec<Api570HydroTestInputSnapshot, Api570HydroTestResultSI> = {
  id: "api570:hydro-test",
  sheetName: "Hydro Test",
  title: "B31.3 HYDROSTATIC TEST PRESSURE",
  columns: (system) => {
    const u = displayUnits(system);
    return [
      ...idColumns(),
      materialColumn, temperatureColumn(u), temperatureColumn(u, "testTemp", "Test temperature"),
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "S", header: "S, allowable stress at design temperature", unit: u.pressure, group: "input", width: 15, numFmt: P2 },
      { key: "ST", header: "ST, allowable stress at test temperature", unit: u.pressure, group: "input", width: 15, numFmt: P2 },
      { key: "Rm", header: "Manual stress ratio (blank = ST / S)", group: "input", width: 14, numFmt: "0.000" },
      { key: "ratio", header: "Calculated stress ratio", equation: "ST / S", group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(AND(N(${r("S")})>0,N(${r("ST")})>0),N(${r("ST")})/N(${r("S")}),0)` },
      { key: "ratioUsed", header: "Stress ratio used", equation: "manual, ST/S or 1; max 6.5", group: "result", width: 14, numFmt: "0.000",
        formula: (r) => `MIN(MAX(IF(N(${r("Rm")})>0,N(${r("Rm")}),IF(${r("ratio")}>0,${r("ratio")},1)),0),6.5)` },
      { key: "source", header: "Ratio source", group: "result", width: 12,
        formula: (r) => `IF(N(${r("Rm")})>0,"manual",IF(${r("ratio")}>0,"stress-ratio","default"))` },
      { key: "PT", header: "Minimum hydro test pressure", equation: "1.5 × P × ratio", unit: u.pressure, group: "result", width: 15, numFmt: P2,
        formula: (r) => `IF(N(${r("P")})>0,1.5*N(${r("P")})*${r("ratioUsed")},0)` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      material: materialLabel(snapshot, snapshot.designStressMode === "manual" && snapshot.testStressMode === "manual"),
      temp: fieldInDisplay(snapshot.fields.designTemperature as FieldSnapshot | undefined, "temperature", system),
      testTemp: fieldInDisplay(snapshot.fields.testTemperature as FieldSnapshot | undefined, "temperature", system),
      P: c.pressure(input.designPressureMpa), S: optionalNumber(input.allowableStressDesignMpa, c.pressure),
      ST: optionalNumber(input.allowableStressTestMpa, c.pressure), Rm: optionalNumber(input.manualStressRatio),
      ratio: result.calculatedStressRatio, ratioUsed: result.stressRatioUsed, source: result.stressRatioSource,
      PT: c.pressure(result.minimumHydroTestPressureMpa),
    };
  },
};

/** B16.5 flange test: ratings are entered in bar (38 °C) and psi (100 °F) in both unit systems, as in the app. */
export const flangeHydroTestSpec: CalculatorExcelSpec<Api570FlangeHydroTestInputSnapshot, Api570FlangeHydroTestResultSI> = {
  id: "api570:flange-hydro-test",
  sheetName: "Flange Hydro Test",
  title: "B16.5 FLANGE HYDROSTATIC TEST",
  columns: () => [
    ...idColumns(),
    { key: "bar", header: "Pressure rating at 38 °C", unit: "bar", group: "input", width: 13, numFmt: P2 },
    { key: "psi", header: "Pressure rating at 100 °F", unit: "psi", group: "input", width: 13, numFmt: P2 },
    { key: "nps", header: "Nominal pipe size", unit: "in", group: "input", width: 11, numFmt: P2 },
    { key: "testBar", header: "Metric hydro test pressure", equation: "⌈1.5 × rating⌉", unit: "bar", group: "result", width: 14,
      formula: (r) => `IF(N(${r("bar")})>0,ROUNDUP(1.5*N(${r("bar")}),0),0)` },
    { key: "testPsi", header: "US hydro test pressure", equation: "1.5 × rating, up to next 25 psi", unit: "psi", group: "result", width: 14,
      formula: (r) => `IF(N(${r("psi")})>0,ROUNDUP(1.5*N(${r("psi")})/25,0)*25,0)` },
    { key: "duration", header: "Minimum test duration", equation: "≤2 in 60 s · ≤8 in 120 s · >8 in 180 s", unit: "s", group: "result", width: 15,
      formula: (r) => `IF(AND(N(${r("nps")})>0,N(${r("nps")})<=2),60,IF(AND(N(${r("nps")})>2,N(${r("nps")})<=8),120,IF(N(${r("nps")})>8,180,0)))` },
  ],
  row: (entry, index) => {
    const { result } = entry;
    return {
      ...idValues(entry, index),
      // Write clean ratings (unit-conversion residue removed) so Excel ROUNDUP matches the app.
      bar: result.pressureRating38CBarUsed ? Number(result.pressureRating38CBarUsed.toFixed(9)) : null,
      psi: result.pressureRating100FPsiUsed ? Number(result.pressureRating100FPsiUsed.toFixed(9)) : null, nps: result.nominalPipeSizeInUsed || null,
      testBar: result.hydroTestPressureBar, testPsi: result.hydroTestPressurePsi, duration: result.minimumTestDurationSeconds,
    };
  },
};

export const PNEUMATIC_CODE_OPTIONS = ["asme-b31.3", "asme-b31.1", "manual-controlled"] as const;

export const pneumaticTestSpec: CalculatorExcelSpec<Api570PneumaticTestInputSnapshot, Api570PneumaticTestResultSI> = {
  id: "api570:pneumatic-test",
  sheetName: "Pneumatic Test",
  title: "PNEUMATIC TEST PRESSURE",
  columns: (system) => {
    const u = displayUnits(system);
    const code = (r: Ref) => r("code");
    const minF = (r: Ref) => `IF(${code(r)}="asme-b31.3",1.1,IF(${code(r)}="asme-b31.1",1.2,IF(${code(r)}="manual-controlled",N(${r("f")}),0)))`;
    const maxF = (r: Ref) => `IF(${code(r)}="asme-b31.3",1.1,IF(${code(r)}="asme-b31.1",1.5,IF(${code(r)}="manual-controlled",N(${r("f")}),0)))`;
    const valid = (r: Ref) => `AND(N(${r("P")})>0,OR(${code(r)}="asme-b31.3",${code(r)}="asme-b31.1",${code(r)}="manual-controlled"),${r("fUsed")}>0,NOT(AND(${code(r)}="asme-b31.1",OR(${r("fUsed")}<1.2,${r("fUsed")}>1.5))))`;
    return [
      ...idColumns(),
      { key: "code", header: "Piping code basis", group: "input", width: 18, options: PNEUMATIC_CODE_OPTIONS },
      { key: "P", header: "P, design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "f", header: "Test factor (B31.1: blank = 1.2, range 1.2–1.5)", group: "input", width: 15, numFmt: "0.000" },
      { key: "fUsed", header: "Test factor used", equation: "B31.3 = 1.1", group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${code(r)}="asme-b31.3",1.1,IF(${code(r)}="asme-b31.1",IF(N(${r("f")})<>0,N(${r("f")}),1.2),IF(${code(r)}="manual-controlled",N(${r("f")}),0)))` },
      { key: "pMin", header: "Minimum test pressure", equation: "min factor × P", unit: u.pressure, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(${valid(r)},${minF(r)}*N(${r("P")}),0)` },
      { key: "pMax", header: "Maximum test pressure", equation: "max factor × P", unit: u.pressure, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(${valid(r)},${maxF(r)}*N(${r("P")}),0)` },
      { key: "pTest", header: "Pneumatic test pressure", equation: "factor × P", unit: u.pressure, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(${valid(r)},${r("fUsed")}*N(${r("P")}),0)` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      code: input.pipingCode, P: c.pressure(input.designPressureMpa), f: optionalNumber(input.testFactor),
      fUsed: result.testFactorUsed, pMin: c.pressure(result.minimumPneumaticTestPressureMpa),
      pMax: c.pressure(result.maximumPneumaticTestPressureMpa), pTest: c.pressure(result.pneumaticTestPressureMpa),
    };
  },
};

export const filletWeldSpec: CalculatorExcelSpec<Api570FilletWeldInputSnapshot, Api570FilletWeldResultSI> = {
  id: "api570:fillet-weld",
  sheetName: "Fillet Weld",
  title: "B31.3 FILLET WELD SIZING",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const pos = (r: Ref, key: string) => `MAX(N(${r(key)}),0)`;
    const six = `6${u.mmToLength}`;
    return [
      ...idColumns(),
      { key: "throat", header: "Known throat", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "leg", header: "Known leg", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "tp", header: "Pipe thickness", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "th", header: "Hub thickness", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "tb", header: "Branch thickness", unit: u.length, group: "input", width: 11, numFmt: L },
      { key: "legOut", header: "Leg from throat", equation: "1.414 × throat", unit: u.length, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${pos(r, "throat")}>0,1.414*${pos(r, "throat")},0)` },
      { key: "throatOut", header: "Throat from leg", equation: "0.707 × leg", unit: u.length, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${pos(r, "leg")}>0,0.707*${pos(r, "leg")},0)` },
      { key: "cand", header: "Pipe thickness candidate", equation: "1.4 × pipe t", unit: u.length, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${pos(r, "tp")}>0,1.4*${pos(r, "tp")},0)` },
      { key: "xmin", header: "Slip-on flange Xmin", equation: "min(1.4 t, hub t)", unit: u.length, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(AND(${r("cand")}>0,${pos(r, "th")}>0),MIN(${r("cand")},${pos(r, "th")}),IF(${r("cand")}>0,${r("cand")},IF(${pos(r, "th")}>0,${pos(r, "th")},0)))` },
      { key: "xminSource", header: "Xmin source", group: "result", width: 14,
        formula: (r) => `IF(AND(${r("cand")}<=0,${pos(r, "th")}<=0),"none",IF(${pos(r, "th")}<=0,"pipe-thickness",IF(${r("cand")}<=0,"hub-thickness",IF(${r("cand")}=${pos(r, "th")},"equal",IF(${r("cand")}<${pos(r, "th")},"pipe-thickness","hub-thickness")))))` },
      { key: "unc", header: "Branch throat (uncapped)", equation: "0.7 × branch t", unit: u.length, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${pos(r, "tb")}>0,0.7*${pos(r, "tb")},0)` },
      { key: "tc", header: "Branch throat tc", equation: "min(0.7 t, 6 mm)", unit: u.length, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("unc")}>0,MIN(${r("unc")},${six}),0)` },
      { key: "capped", header: "6 mm cap applied", group: "result", width: 10, formula: (r) => `IF(${r("unc")}>${six},"Yes","No")` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      throat: optionalNumber(input.knownThroatMm, c.length), leg: optionalNumber(input.knownLegMm, c.length),
      tp: optionalNumber(input.pipeThicknessMm, c.length), th: optionalNumber(input.hubThicknessMm, c.length), tb: optionalNumber(input.branchThicknessMm, c.length),
      legOut: c.length(result.legFromThroatMm), throatOut: c.length(result.throatFromLegMm), cand: c.length(result.pipeThicknessCandidateMm),
      xmin: c.length(result.slipOnFlangeXminMm), xminSource: result.slipOnFlangeXminSource, unc: c.length(result.uncappedBranchThroatMm),
      tc: c.length(result.branchThroatTcMm), capped: result.branchThroatCappedAt6Mm ? "Yes" : "No",
    };
  },
};

export const TENSION_AREA_OPTIONS = ["auto", "tsa", "rsa", "manual"] as const;

export const tensionTestSpec: CalculatorExcelSpec<Api570TensionTestInputSnapshot, Api570TensionTestResultSI> = {
  id: "api570:tension-test",
  sheetName: "Tension Test",
  title: "ASME IX TENSION TEST",
  columns: (system) => {
    const u = displayUnits(system);
    const L = lengthFmt(system);
    const pos = (r: Ref, key: string) => `MAX(N(${r(key)}),0)`;
    // kN·1000 / mm² = MPa; lbf / in² = psi.
    const k = system === "us-customary" ? "" : "*1000";
    const kDiv = system === "us-customary" ? "" : "/1000";
    return [
      ...idColumns(),
      { key: "radius", header: "Turned specimen radius", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "diameter", header: "Turned specimen diameter", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "width", header: "Reduced specimen width", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "thick", header: "Reduced specimen thickness", unit: u.length, group: "input", width: 12, numFmt: L },
      { key: "manualArea", header: "Manual area", unit: u.area, group: "input", width: 11, numFmt: P2 },
      { key: "source", header: "Area source", group: "input", width: 10, options: TENSION_AREA_OPTIONS },
      { key: "load", header: "Test load", unit: u.force, group: "input", width: 11, numFmt: P2 },
      { key: "target", header: "Target tensile strength", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
      { key: "rEff", header: "Effective radius", equation: "radius, else diameter / 2", unit: u.length, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${pos(r, "radius")}>0,${pos(r, "radius")},IF(${pos(r, "diameter")}>0,${pos(r, "diameter")}/2,0))` },
      { key: "tsa", header: "Turned specimen area", equation: "π r²", unit: u.area, group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${r("rEff")}>0,PI()*${r("rEff")}*${r("rEff")},0)` },
      { key: "rsa", header: "Reduced specimen area", equation: "width × thickness", unit: u.area, group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(AND(${pos(r, "width")}>0,${pos(r, "thick")}>0),${pos(r, "width")}*${pos(r, "thick")},0)` },
      { key: "area", header: "Selected area", equation: "auto: manual › RSA › TSA", unit: u.area, group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(${r("source")}="tsa",${r("tsa")},IF(${r("source")}="rsa",${r("rsa")},IF(${r("source")}="manual",${pos(r, "manualArea")},IF(${pos(r, "manualArea")}>0,${pos(r, "manualArea")},IF(${r("rsa")}>0,${r("rsa")},IF(${r("tsa")}>0,${r("tsa")},0))))))` },
      { key: "areaUsed", header: "Area used", group: "result", width: 10,
        formula: (r) => `IF(${r("source")}="tsa",IF(${r("tsa")}>0,"tsa","none"),IF(${r("source")}="rsa",IF(${r("rsa")}>0,"rsa","none"),IF(${r("source")}="manual",IF(${pos(r, "manualArea")}>0,"manual","none"),IF(${pos(r, "manualArea")}>0,"manual",IF(${r("rsa")}>0,"rsa",IF(${r("tsa")}>0,"tsa","none"))))))` },
      { key: "strength", header: "Tensile strength", equation: "load / area", unit: u.pressure, group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(AND(${pos(r, "load")}>0,${r("area")}>0),${pos(r, "load")}${k}/${r("area")},0)` },
      { key: "reqLoad", header: "Required load for target", equation: "target × area", unit: u.force, group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(AND(${pos(r, "target")}>0,${r("area")}>0),${pos(r, "target")}*${r("area")}${kDiv},0)` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const c = converters(system);
    return {
      ...idValues(entry, index),
      radius: optionalNumber(input.turnedSpecimenRadiusMm, c.length), diameter: optionalNumber(input.turnedSpecimenDiameterMm, c.length),
      width: optionalNumber(input.reducedSpecimenWidthMm, c.length), thick: optionalNumber(input.reducedSpecimenThicknessMm, c.length),
      manualArea: optionalNumber(input.manualAreaMm2, c.area), source: input.areaSource,
      load: optionalNumber(input.testLoadKn, c.force), target: optionalNumber(input.targetTensileStrengthMpa, c.pressure),
      rEff: c.length(result.effectiveTurnedRadiusMm), tsa: c.area(result.turnedSpecimenAreaMm2), rsa: c.area(result.reducedSpecimenAreaMm2),
      area: c.area(result.selectedAreaMm2), areaUsed: result.resolvedAreaSource,
      strength: c.pressure(result.tensileStrengthMpa), reqLoad: c.force(result.requiredLoadKn),
    };
  },
};

export const soilResistivitySpec: CalculatorExcelSpec<Api570SoilResistivityInputSnapshot, Api570SoilResistivityResultSI> = {
  id: "api570:soil-resistivity",
  sheetName: "Soil Resistivity",
  title: "SOIL RESISTIVITY (WENNER FOUR-PIN)",
  columns: (system) => {
    const us = system === "us-customary";
    const toM = us ? "*0.3048" : "";
    return [
      ...idColumns(),
      { key: "a", header: "Pin spacing a", unit: us ? "ft" : "m", group: "input", width: 11, numFmt: P2 },
      { key: "R", header: "Measured resistance R", unit: "Ω", group: "input", width: 12, numFmt: P2 },
      { key: "rhoM", header: "Soil resistivity", equation: "ρ = 2π·a·R", unit: "Ω·m", group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(AND(N(${r("a")})>0,N(${r("R")})>0),2*PI()*N(${r("a")})${toM}*N(${r("R")}),0)` },
      { key: "rhoCm", header: "Soil resistivity", equation: "ρ × 100", unit: "Ω·cm", group: "result", width: 13, numFmt: "0.0",
        formula: (r) => `${r("rhoM")}*100` },
    ];
  },
  row: (entry, index, system) => {
    const { snapshot, result } = entry;
    const input = snapshot.engineInput;
    const us = system === "us-customary";
    const spacing = Number.isFinite(input.pinSpacingM) ? (us ? input.pinSpacingM / 0.3048 : input.pinSpacingM) : null;
    return {
      ...idValues(entry, index),
      a: spacing, R: Number.isFinite(input.resistanceOhm) ? input.resistanceOhm : null,
      rhoM: result.soilResistivityOhmM, rhoCm: result.soilResistivityOhmCm,
    };
  },
};

export const API570_TOOL_SPECS = [
  tubeSpec, headerSpec, pressureDesignSpec, valveFittingsSpec, hydroTestSpec,
  flangeHydroTestSpec, pneumaticTestSpec, filletWeldSpec, tensionTestSpec, soilResistivitySpec,
] as const;

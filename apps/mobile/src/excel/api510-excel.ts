/**
 * Excel export definitions for the API 510 shells and heads.
 * Formulas mirror packages/calc-engine/src/api510/*.ts. The saved API 510 record
 * keeps the entered text and units, so the engine input is rebuilt here exactly
 * as App.tsx builds it (same unit resolution, same Number() parsing).
 */
import {
  convertUnitToSI, defaultUnitForSystem, deriveYearsInService, deriveYearsSincePreviousInspection,
  isEngineeringUnitForQuantity, listPressureVesselMaterialGrades, resolvePressureVesselAllowableStress,
} from "@api-calc-pro/calc-engine";
import type { EngineeringQuantity, EngineeringUnit, UnitSystem } from "@api-calc-pro/calc-engine";
import type { Api510InputSnapshot, Api510ResultSnapshot, PressureVesselComponent } from "../local-data/models.ts";
import type { CellValue, ExcelColumn } from "./excel-sheet.ts";
import type { CalculatorExcelSpec } from "./calculator-spec.ts";
import {
  cmlColumn, converters, corrosionColumns, displayUnits, idColumns, idValues, lifeConditionalRules,
  readingColumns, readingValues, tactFromReadingsColumn, yearInputColumns, yearResultColumns, yearValues,
} from "./calc-helpers.ts";
import type { DisplayUnits, ExportEntry, Ref } from "./calc-helpers.ts";

const P2 = "0.00";

function unitFor(value: unknown, quantity: EngineeringQuantity, system: UnitSystem): EngineeringUnit {
  return isEngineeringUnitForQuantity(value, quantity) ? value : defaultUnitForSystem(quantity, system);
}

export interface Api510EngineInput {
  insideDiameterMm: number; designPressureMpa: number; allowableStressMpa: number; jointEfficiency: number;
  originalThicknessMm: number; previousThicknessMm: number; actualThicknessMm: number;
  yearsInService: number; yearsSincePreviousInspection: number; nextInspectionYears: number; minimumThicknessMm?: number;
  crownRadiusMm: number; sphericalRadiusMm: number; halfApexAngleDeg: number; diameterOrShortSpanMm: number; attachmentFactor: number;
  designTemperatureC: number;
}

const numberOrNaN = (value: number | null | undefined) => (typeof value === "number" ? value : Number.NaN);

/** The SI input App.tsx passed to the engine for this snapshot. */
export function api510EngineInput(s: Api510InputSnapshot, asOf: { year: number; month: number }): Api510EngineInput {
  const system = s.unitSystem;
  const si = (text: string | undefined, quantity: EngineeringQuantity, unit: unknown) => convertUnitToSI(Number(text ?? ""), quantity, unitFor(unit, quantity, system));
  const designTemperatureC = si(s.designTemperature, "temperature", s.designTemperatureUnit);
  const stressUnit = unitFor(s.allowableStressUnit, "pressure", system);
  const allowableStressMpa = s.resolvedAllowableStressMpa !== undefined
    ? numberOrNaN(s.resolvedAllowableStressMpa)
    : s.stressMode === "manual"
      ? convertUnitToSI(s.manualStress.trim() ? Number(s.manualStress) : Number.NaN, "pressure", stressUnit)
      : numberOrNaN(resolvePressureVesselAllowableStress(s.materialSpec, s.gradeKey, designTemperatureC).allowableStressMpa);
  const buildMonth = s.buildMonth ? Number(s.buildMonth) : undefined;
  const yearsInService = s.resolvedYearsInService !== undefined
    ? numberOrNaN(s.resolvedYearsInService)
    : s.serviceYearsMode === "manual"
      ? (s.manualServiceYears.trim() ? Number(s.manualServiceYears) : Number.NaN)
      : numberOrNaN(deriveYearsInService(Number(s.buildYear), asOf.year, buildMonth, asOf.month).yearsInService);
  const yearsSincePreviousInspection = s.resolvedYearsSincePreviousInspection !== undefined
    ? numberOrNaN(s.resolvedYearsSincePreviousInspection)
    : s.inspectionYearsMode === "manual"
      ? (s.manualInspectionYears.trim() ? Number(s.manualInspectionYears) : Number.NaN)
      : numberOrNaN(deriveYearsSincePreviousInspection(Number(s.previousInspectionYear), Number(s.buildYear), asOf.year, { buildMonth, previousInspectionMonth: s.previousInspectionMonth ? Number(s.previousInspectionMonth) : undefined, asOfMonth: asOf.month }).yearsSincePreviousInspection);
  const input: Api510EngineInput = {
    insideDiameterMm: si(s.diameter, "length", s.diameterUnit),
    designPressureMpa: si(s.pressure, "pressure", s.pressureUnit),
    allowableStressMpa,
    jointEfficiency: Number(s.efficiency),
    originalThicknessMm: si(s.originalThickness, "length", s.originalThicknessUnit),
    previousThicknessMm: si(s.previousThickness, "length", s.previousThicknessUnit),
    actualThicknessMm: si(s.actualThickness, "length", s.actualThicknessUnit),
    yearsInService,
    yearsSincePreviousInspection,
    nextInspectionYears: Number(s.nextInspectionYears),
    crownRadiusMm: si(s.crownRadius, "length", s.crownRadiusUnit),
    sphericalRadiusMm: si(s.sphericalRadius, "length", s.sphericalRadiusUnit),
    halfApexAngleDeg: Number(s.halfApexAngle),
    diameterOrShortSpanMm: si(s.diameterOrShortSpan, "length", s.diameterOrShortSpanUnit),
    attachmentFactor: Number(s.attachmentFactor),
    designTemperatureC,
  };
  if (s.minimumMode === "manual") {
    const text = s.manualMinimumThickness ?? "";
    input.minimumThicknessMm = convertUnitToSI(text.trim() ? Number(text) : Number.NaN, "length", unitFor(s.minimumThicknessUnit, "length", system));
  }
  return input;
}

export function api510MaterialLabel(s: Api510InputSnapshot): string | null {
  if (s.stressMode === "manual") return "Manual allowable stress";
  const grade = listPressureVesselMaterialGrades(s.materialSpec).find((option) => option.key === s.gradeKey);
  return [s.materialSpec, grade?.label].filter(Boolean).join(" ") || null;
}

/* Geometry per component: input columns, required thickness and MAWP(t). */
interface Geometry {
  title: string;
  sheetName: string;
  inputs: (u: DisplayUnits, L: string) => ExcelColumn[];
  inputValues: (input: Api510EngineInput, system: UnitSystem) => Record<string, CellValue>;
  /** Extra validity terms beyond P > 0, S > 0 and 0 < E ≤ 1 (E above 1 is an engine error). */
  valid: (r: Ref) => string[];
  /** Cylindrical shell only: circumferential and longitudinal required thickness. */
  splitTreq?: (valid: (r: Ref) => string) => ExcelColumn[];
  treqEquation: string;
  mawp: (r: Ref, t: string) => string;
  mawpEquation: string;
  /** Automatic t min is the required thickness rounded to 0.01 mm (all heads except hemispherical, and the spherical shell). */
  roundedMinimum: boolean;
}

const n = (r: Ref, key: string) => `N(${r(key)})`;
const SE = (r: Ref) => `${n(r, "S")}*${n(r, "E")}`;
const lengthInput = (key: string, header: string, u: DisplayUnits, L: string): ExcelColumn => ({ key, header, unit: u.length, group: "input", width: 12, numFmt: L });

const GEOMETRY: Record<PressureVesselComponent, Geometry> = {
  cylindrical: {
    title: "API 510 CYLINDRICAL SHELL — INSPECTION CALCULATION", sheetName: "Cylindrical Shell",
    inputs: (u, L) => [lengthInput("D", "D, inside diameter", u, L)],
    inputValues: (i, system) => ({ D: converters(system).length(i.insideDiameterMm) }),
    valid: (r) => [`${n(r, "D")}>0`],
    treqEquation: "max(circumferential, longitudinal)",
    splitTreq: (valid) => [
      { key: "treqC", header: "t req circumferential", equation: "P·R / (SE − 0.6P)", group: "result", width: 14,
        formula: (r) => `IF(AND(${valid(r)},${SE(r)}-0.6*${n(r, "P")}>0),${n(r, "P")}*(${n(r, "D")}/2)/(${SE(r)}-0.6*${n(r, "P")}),0)` },
      { key: "treqL", header: "t req longitudinal", equation: "P·R / (2SE + 0.4P)", group: "result", width: 14,
        formula: (r) => `IF(AND(${valid(r)},2*${SE(r)}+0.4*${n(r, "P")}>0),${n(r, "P")}*(${n(r, "D")}/2)/(2*${SE(r)}+0.4*${n(r, "P")}),0)` },
    ],
    mawpEquation: "min(SEt / (R + 0.6t), 2SEt / (R − 0.4t))",
    mawp: (r, t) => {
      const R = `(${n(r, "D")}/2)`;
      const c = `IF(${R}+0.6*${t}>0,${SE(r)}*${t}/(${R}+0.6*${t}),0)`;
      const l = `IF(${R}-0.4*${t}>0,2*${SE(r)}*${t}/(${R}-0.4*${t}),0)`;
      return `IF(AND(${t}>0,${R}>0,${n(r, "S")}>0,${n(r, "E")}>0),IF(AND(${c}>0,${l}>0),MIN(${c},${l}),IF(${c}>0,${c},IF(${l}>0,${l},0))),0)`;
    },
    roundedMinimum: false,
  },
  spherical: {
    title: "API 510 SPHERICAL SHELL — INSPECTION CALCULATION", sheetName: "Spherical Shell",
    inputs: (u, L) => [lengthInput("D", "D, inside diameter", u, L)],
    inputValues: (i, system) => ({ D: converters(system).length(i.insideDiameterMm) }),
    valid: (r) => [`${n(r, "D")}>0`],
    treqEquation: "P·R / (SE − 0.6P), R = D/2",
    mawpEquation: "SEt / (R + 0.6t)",
    mawp: (r, t) => `IF(AND(${t}>0,${n(r, "D")}/2>0,${n(r, "D")}/2+0.6*${t}>0),${SE(r)}*${t}/(${n(r, "D")}/2+0.6*${t}),0)`,
    roundedMinimum: true,
  },
  ellipsoidal: {
    title: "API 510 2:1 ELLIPSOIDAL HEAD — INSPECTION CALCULATION", sheetName: "Ellipsoidal Head",
    inputs: (u, L) => [lengthInput("D", "D, inside diameter", u, L)],
    inputValues: (i, system) => ({ D: converters(system).length(i.insideDiameterMm) }),
    valid: (r) => [`${n(r, "D")}>0`],
    treqEquation: "P·D / (2SE − 0.2P)",
    mawpEquation: "2SEt / (D + 0.2t)",
    mawp: (r, t) => `IF(AND(${t}>0,${n(r, "D")}>0,${n(r, "D")}+0.2*${t}>0),2*${SE(r)}*${t}/(${n(r, "D")}+0.2*${t}),0)`,
    roundedMinimum: true,
  },
  torispherical: {
    title: "API 510 TORISPHERICAL HEAD — INSPECTION CALCULATION", sheetName: "Torispherical Head",
    inputs: (u, L) => [lengthInput("Lc", "L, inside crown radius", u, L)],
    inputValues: (i, system) => ({ Lc: converters(system).length(i.crownRadiusMm) }),
    valid: (r) => [`${n(r, "Lc")}>0`],
    treqEquation: "0.885·P·L / (SE − 0.1P)",
    mawpEquation: "SEt / (0.885L + 0.1t)",
    mawp: (r, t) => `IF(AND(${t}>0,${n(r, "Lc")}>0,0.885*${n(r, "Lc")}+0.1*${t}>0),${SE(r)}*${t}/(0.885*${n(r, "Lc")}+0.1*${t}),0)`,
    roundedMinimum: true,
  },
  hemispherical: {
    title: "API 510 HEMISPHERICAL HEAD — INSPECTION CALCULATION", sheetName: "Hemispherical Head",
    inputs: (u, L) => [lengthInput("Rs", "R, inside spherical radius", u, L)],
    inputValues: (i, system) => ({ Rs: converters(system).length(i.sphericalRadiusMm) }),
    valid: (r) => [`${n(r, "Rs")}>0`],
    treqEquation: "P·R / (2SE − 0.2P)",
    mawpEquation: "2SEt / (R + 0.2t)",
    mawp: (r, t) => `IF(AND(${t}>0,${n(r, "Rs")}>0,${n(r, "Rs")}+0.2*${t}>0),2*${SE(r)}*${t}/(${n(r, "Rs")}+0.2*${t}),0)`,
    roundedMinimum: false,
  },
  conical: {
    title: "API 510 CONICAL HEAD — INSPECTION CALCULATION", sheetName: "Conical Head",
    inputs: (u, L) => [lengthInput("D", "D, diameter", u, L), { key: "alpha", header: "α, half apex angle", unit: "°", group: "input", width: 11, numFmt: "0.0" }],
    inputValues: (i, system) => ({ D: converters(system).length(i.insideDiameterMm), alpha: Number.isFinite(i.halfApexAngleDeg) ? i.halfApexAngleDeg : null }),
    valid: (r) => [`${n(r, "D")}>0`, `${n(r, "alpha")}>=0`, `${n(r, "alpha")}<90`],
    treqEquation: "P·D / [2cos α (SE − 0.6P)]",
    mawpEquation: "2SEt·cos α / (D + 1.2t·cos α)",
    mawp: (r, t) => {
      const c = `COS(RADIANS(${n(r, "alpha")}))`;
      return `IF(AND(${t}>0,${n(r, "D")}>0,${c}>0,${n(r, "D")}+1.2*${t}*${c}>0),2*${SE(r)}*${t}*${c}/(${n(r, "D")}+1.2*${t}*${c}),0)`;
    },
    roundedMinimum: true,
  },
  "flat-circular": {
    title: "API 510 FLAT CIRCULAR HEAD — INSPECTION CALCULATION", sheetName: "Flat Circular Head",
    inputs: (u, L) => [lengthInput("d", "d, diameter or short span", u, L), { key: "C", header: "C, attachment factor", group: "input", width: 11, numFmt: "0.00" }],
    inputValues: (i, system) => ({ d: converters(system).length(i.diameterOrShortSpanMm), C: Number.isFinite(i.attachmentFactor) ? i.attachmentFactor : null }),
    valid: (r) => [`${n(r, "d")}>0`, `${n(r, "C")}>0`],
    treqEquation: "d·√(CP / SE)",
    mawpEquation: "SE·t² / (C·d²)",
    mawp: (r, t) => `IF(AND(${t}>0,${n(r, "d")}>0,${n(r, "C")}*${n(r, "d")}^2>0),${SE(r)}*${t}^2/(${n(r, "C")}*${n(r, "d")}^2),0)`,
    roundedMinimum: true,
  },
};

/** Required thickness for the components without split cases. */
function singleTreq(component: PressureVesselComponent, r: Ref, valid: string): string {
  const P = n(r, "P");
  switch (component) {
    case "spherical": return `IF(AND(${valid},${SE(r)}-0.6*${P}>0),${P}*(${n(r, "D")}/2)/(${SE(r)}-0.6*${P}),0)`;
    case "ellipsoidal": return `IF(AND(${valid},2*${SE(r)}-0.2*${P}>0),${P}*${n(r, "D")}/(2*${SE(r)}-0.2*${P}),0)`;
    case "torispherical": return `IF(AND(${valid},${SE(r)}-0.1*${P}>0),0.885*${P}*${n(r, "Lc")}/(${SE(r)}-0.1*${P}),0)`;
    case "hemispherical": return `IF(AND(${valid},2*${SE(r)}-0.2*${P}>0),${P}*${n(r, "Rs")}/(2*${SE(r)}-0.2*${P}),0)`;
    case "conical": {
      const c = `COS(RADIANS(${n(r, "alpha")}))`;
      return `IF(AND(${valid},${c}>0,2*${c}*(${SE(r)}-0.6*${P})>0),${P}*${n(r, "D")}/(2*${c}*(${SE(r)}-0.6*${P})),0)`;
    }
    case "flat-circular": return `IF(${valid},IF(${n(r, "C")}*${P}/(${SE(r)})>0,${n(r, "d")}*SQRT(${n(r, "C")}*${P}/(${SE(r)})),0),0)`;
    default: return `MAX(${r("treqC")},${r("treqL")})`;
  }
}

function api510Spec(component: PressureVesselComponent): CalculatorExcelSpec<Api510InputSnapshot, Api510ResultSnapshot> {
  const g = GEOMETRY[component];
  return {
    id: `api510:${component}`,
    sheetName: g.sheetName,
    title: g.title,
    columns: (system) => {
      const u = displayUnits(system);
      const L = system === "us-customary" ? "0.000" : "0.00";
      const valid = (r: Ref) => `AND(${[...g.valid(r), `${n(r, "P")}>0`, `${n(r, "S")}>0`, `${n(r, "E")}>0`, `${n(r, "E")}<=1`].join(",")})`;
      const mawpAt = (r: Ref, t: string) => `IF(${valid(r)},${g.mawp(r, t)},0)`;
      const roundedTreq = (r: Ref) => (system === "us-customary" ? `ROUND(${r("treq")}*25.4,2)/25.4` : `ROUND(${r("treq")},2)`);
      return [
        ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
        ...readingColumns(u),
        { key: "material", header: "Material", group: "input", width: 22 },
        { key: "temp", header: "Design temperature", unit: u.temperature, group: "input", width: 12, numFmt: "0.0" },
        { key: "P", header: "P, internal design pressure", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
        ...g.inputs(u, L),
        { key: "S", header: "S, allowable stress", unit: u.pressure, group: "input", width: 12, numFmt: P2 },
        { key: "E", header: "E, joint efficiency", group: "input", width: 11, numFmt: P2 },
        { key: "torg", header: "t org / nominal thickness", unit: u.length, group: "input", width: 13, numFmt: L },
        { key: "tprev", header: "t prev", unit: u.length, group: "input", width: 11, numFmt: L },
        ...yearInputColumns(),
        { key: "interval", header: "Next inspection interval", unit: "yr", group: "input", width: 12 },
        { key: "minManual", header: "Manual t min (blank = automatic)", unit: u.length, group: "input", width: 14, numFmt: L },
        tactFromReadingsColumn(u, L),
        ...yearResultColumns(),
        { key: "intervalUsed", header: "Interval used", equation: "whole 1–10, else 5", unit: "yr", group: "result", width: 11,
          formula: (r) => `IF(ISTEXT(${r("interval")}),5,IF(INT(N(${r("interval")}))=N(${r("interval")}),MIN(MAX(N(${r("interval")}),1),10),5))` },
        ...(g.splitTreq?.(valid) ?? []).map((column) => ({ ...column, unit: u.length, numFmt: L })),
        { key: "treq", header: "Pressure required thickness", equation: g.treqEquation, unit: u.length, group: "result", width: 16, numFmt: L,
          formula: (r) => singleTreq(component, r, valid(r)) },
        { key: "tmin", header: "t min used", equation: g.roundedMinimum ? "manual, or t req to 0.01 mm" : "manual or t req", unit: u.length, group: "result", width: 13, numFmt: L,
          formula: (r) => `IF(${r("minManual")}<>"",MAX(N(${r("minManual")}),0),${g.roundedMinimum ? roundedTreq(r) : r("treq")})` },
        ...corrosionColumns(u),
        { key: "mawp", header: "MAWP from t act", equation: g.mawpEquation, unit: u.pressure, group: "result", width: 16, numFmt: P2,
          formula: (r) => mawpAt(r, `MAX(N(${r("tact")}),0)`) },
        // Cylindrical shell follows API 510: measured thickness minus twice the interval loss (matches the engine).
        component === "cylindrical"
          ? { key: "mawpFuture", header: "Future MAWP", equation: "at t act − 2 × Cr × interval", unit: u.pressure, group: "result", width: 13, numFmt: P2,
            formula: (r) => mawpAt(r, `IF(MAX(N(${r("tact")}),0)>0,MAX(MAX(N(${r("tact")}),0)-2*${r("crGov")}*${r("intervalUsed")},0),0)`) }
          : { key: "mawpFuture", header: "Future MAWP", equation: "at projected thickness", unit: u.pressure, group: "result", width: 13, numFmt: P2,
            formula: (r) => mawpAt(r, r("tproj")) },
        { key: "hydro", header: "Hydrostatic test pressure", equation: "1.3 × MAWP", unit: u.pressure, group: "result", width: 13, numFmt: P2,
          formula: (r) => `IF(${r("mawp")}>0,1.3*${r("mawp")},0)` },
        { key: "pneumatic", header: "Pneumatic test pressure", equation: "1.1 × MAWP", unit: u.pressure, group: "result", width: 13, numFmt: P2,
          formula: (r) => `IF(${r("mawp")}>0,1.1*${r("mawp")},0)` },
      ];
    },
    row: (entry: ExportEntry<Api510InputSnapshot, Api510ResultSnapshot>, index, system) => {
      const { snapshot, result } = entry;
      const input = api510EngineInput(snapshot, entry.asOf);
      const c = converters(system);
      const res = result as Api510ResultSnapshot & { circumferentialRequiredThicknessMm?: number; longitudinalRequiredThicknessMm?: number };
      const finiteOr0 = (value: number) => (Number.isFinite(value) ? value : 0);
      return {
        ...idValues(entry, index),
        ...readingValues(c.length(input.actualThicknessMm)),
        material: api510MaterialLabel(snapshot),
        temp: c.temperature(input.designTemperatureC),
        P: c.pressure(input.designPressureMpa),
        ...g.inputValues(input, system),
        S: c.pressure(input.allowableStressMpa),
        E: Number.isFinite(input.jointEfficiency) ? input.jointEfficiency : null,
        torg: c.length(input.originalThicknessMm),
        tprev: c.length(input.previousThicknessMm),
        ...yearValues(snapshot, { yearsInService: finiteOr0(input.yearsInService), yearsSincePreviousInspection: finiteOr0(input.yearsSincePreviousInspection) }, entry.asOf),
        interval: Number.isFinite(input.nextInspectionYears) ? input.nextInspectionYears : null,
        minManual: input.minimumThicknessMm === undefined ? null : Number.isFinite(input.minimumThicknessMm) ? c.length(input.minimumThicknessMm) : 0,
        intervalUsed: result.intervalYears,
        treqC: c.length(res.circumferentialRequiredThicknessMm),
        treqL: c.length(res.longitudinalRequiredThicknessMm),
        treq: c.length(result.requiredThicknessMm),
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
    },
    conditional: lifeConditionalRules(),
  };
}

export const API510_COMPONENTS: PressureVesselComponent[] = ["cylindrical", "spherical", "ellipsoidal", "torispherical", "hemispherical", "conical", "flat-circular"];
export const API510_SPECS = Object.fromEntries(API510_COMPONENTS.map((component) => [component, api510Spec(component)])) as Record<PressureVesselComponent, CalculatorExcelSpec<Api510InputSnapshot, Api510ResultSnapshot>>;

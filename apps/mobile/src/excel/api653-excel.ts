/**
 * Excel export definitions for the API 653 calculators. Formulas mirror
 * packages/calc-engine/src/api653/*.ts. Values the app reads from code tables
 * (shell allowable stresses, nozzle and annular minimum thickness) are written as
 * input columns holding the value the app selected; the tables are not copied.
 *
 * Display units follow the app: tank dimensions m / ft, thickness mm / in,
 * stress MPa / psi. Formulas convert to the engine's SI units where a formula is
 * not unit-consistent (constants in mm or m, the 4.9 shell factor, √ terms).
 */
import type {
  Api653AnnularPlateInputSI, Api653AnnularPlateResultSI, Api653BottomPlateInputSI, Api653BottomPlateResultSI,
  Api653NozzleAssessmentInputSI, Api653NozzleAssessmentResultSI, Api653Other432InputSI, Api653Other432ResultSI,
  Api653RoofPlateInputSI, Api653RoofPlateResultSI, Api653ShellAssessmentInputSI, Api653ShellAssessmentResultSI, UnitSystem,
} from "@api-calc-pro/calc-engine";
import type { Api653InputSnapshot } from "../local-data/models.ts";
import type { CellValue, ExcelColumn } from "./excel-sheet.ts";
import { RESULT_COLORS } from "./excel-sheet.ts";
import type { CalculatorExcelSpec } from "./calculator-spec.ts";
import { cmlColumn, converters, displayUnits, idColumns, idValues, readingColumns, readingValues, tactFromReadingsColumn } from "./calc-helpers.ts";
import type { ExportEntry, Ref } from "./calc-helpers.ts";

const PSI_PER_MPA = 145.0377377;
const P2 = "0.00";
const OPEN = "Open-ended";

interface Units653 {
  us: boolean;
  thick: string; tank: string; stress: string; rate: string; L: string;
  /** display thickness ⇄ mm */
  toMm: (e: string) => string; fromMm: (e: string) => string;
  /** display tank length ⇄ m */
  toM: (e: string) => string; fromM: (e: string) => string;
  /** display stress ⇄ MPa */
  toMpa: (e: string) => string;
  /** a constant given in mm, as a display-unit literal */
  mm: (value: number) => string;
  m: (value: number) => string;
}

function units653(system: UnitSystem): Units653 {
  const us = system === "us-customary";
  return {
    us,
    thick: us ? "in" : "mm", tank: us ? "ft" : "m", stress: us ? "psi" : "MPa", rate: us ? "in/yr" : "mm/yr", L: us ? "0.000" : "0.00",
    toMm: (e) => (us ? `(${e})*25.4` : e), fromMm: (e) => (us ? `(${e})/25.4` : e),
    toM: (e) => (us ? `(${e})*0.3048` : e), fromM: (e) => (us ? `(${e})/0.3048` : e),
    toMpa: (e) => (us ? `(${e})/${PSI_PER_MPA}` : e),
    mm: (value) => (us ? `(${value}/25.4)` : `${value}`),
    m: (value) => (us ? `(${value}/0.3048)` : `${value}`),
  };
}

/** Value converters for row cells. */
function values653(system: UnitSystem) {
  const us = system === "us-customary";
  const c = converters(system);
  const finite = (v: number | null | undefined) => typeof v === "number" && Number.isFinite(v);
  return {
    thick: (mm: number | null | undefined): CellValue => (finite(mm) ? c.length(mm as number) : null),
    tank: (m: number | null | undefined): CellValue => (finite(m) ? (us ? (m as number) / 0.3048 : (m as number)) : null),
    stress: (mpa: number | null | undefined): CellValue => (finite(mpa) ? c.pressure(mpa as number) : null),
    num: (v: number | null | undefined): CellValue => (finite(v) ? (v as number) : null),
    /** Present but not a finite number → 0 (the engine's safe()); absent → blank. */
    thickOr0: (mm: number | null | undefined): CellValue => (mm === null || mm === undefined ? null : Number.isFinite(mm) ? c.length(mm) : 0),
    life: (years: number | null | undefined): CellValue => (years === null || years === undefined ? "N/A" : years === Number.POSITIVE_INFINITY ? OPEN : Number.isFinite(years) ? years : null),
  };
}

const safe = (r: Ref, key: string) => `MAX(N(${r(key)}),0)`;
const yesNo = (expr: string) => `IF(${expr},"Yes","No")`;
const boolText = (value: boolean) => (value ? "Yes" : "No");
const MODES = ["auto", "manual"] as const;

function engineOf<T>(entry: ExportEntry<Api653InputSnapshot, unknown>): T {
  return entry.snapshot.engineInput as unknown as T;
}

const lifeRules = (key = "life") => [
  { key, expression: (r: Ref) => `AND(ISNUMBER(${r(key)}),${r(key)}<=5.2)`, color: RESULT_COLORS.red },
  { key, expression: (r: Ref) => `AND(ISNUMBER(${r(key)}),${r(key)}>5.2,${r(key)}<=10)`, color: RESULT_COLORS.orange },
  { key, expression: (r: Ref) => `OR(${r(key)}="${OPEN}",AND(ISNUMBER(${r(key)}),${r(key)}>10))`, color: RESULT_COLORS.green },
];
const passFailRules = (key: string) => [
  { key, expression: (r: Ref) => `OR(${r(key)}="No",${r(key)}="fail")`, color: RESULT_COLORS.red },
  { key, expression: (r: Ref) => `OR(${r(key)}="Yes",${r(key)}="pass")`, color: RESULT_COLORS.green },
];

const yearsInputs = (): ExcelColumn[] => [
  { key: "yrs", header: "Years in service", unit: "yr", group: "input", width: 11, numFmt: "0.00" },
  { key: "prevYrs", header: "Years since previous inspection", unit: "yr", group: "input", width: 13, numFmt: "0.00" },
];

/* ------------------------------------------------------------------ Shell course */

type Shell = CalculatorExcelSpec<Api653InputSnapshot, Api653ShellAssessmentResultSI>;
export const shellCourseSpec: Shell = {
  id: "api653:shell-course",
  sheetName: "Shell Course",
  title: "API 653 SHELL COURSE — MINIMUM THICKNESS AND FILL HEIGHT",
  columns: (system) => {
    const u = units653(system);
    const du = displayUnits(system);
    const L = u.L;
    const Dm = (r: Ref) => u.toM(safe(r, "D"));
    const Hm = (r: Ref) => u.toM(safe(r, "H"));
    const G = (r: Ref) => safe(r, "G");
    const E = (r: Ref) => safe(r, "E");
    const base = (r: Ref) => `AND(${Dm(r)}>0,${Hm(r)}>0,${G(r)}>0,${E(r)}>0,${E(r)}<=1)`;
    const t = (r: Ref) => `MAX(N(${r("tact")}),0)`;
    const tol = u.us ? "(0.000001/0.3048)" : "0.000001";
    return [
      ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
      ...readingColumns(du),
      { key: "D", header: "D, tank diameter", unit: u.tank, group: "input", width: 11, numFmt: P2 },
      { key: "H", header: "H, tank shell height", unit: u.tank, group: "input", width: 11, numFmt: P2 },
      { key: "G", header: "G, specific gravity", group: "input", width: 10, numFmt: "0.000" },
      { key: "E", header: "E, joint efficiency", group: "input", width: 10, numFmt: P2 },
      ...yearsInputs(),
      { key: "course", header: "Course no. (1 = bottom)", group: "input", width: 9 },
      { key: "courseH", header: "Course height", unit: u.tank, group: "input", width: 10, numFmt: P2 },
      { key: "below", header: "Height of courses below this course", unit: u.tank, group: "input", width: 13, numFmt: P2 },
      { key: "material", header: "Material", group: "input", width: 16 },
      { key: "S", header: "S, product allowable stress (app table or manual)", unit: u.stress, group: "input", width: 15, numFmt: P2 },
      { key: "St", header: "St, hydro-test allowable stress (app table or manual)", unit: u.stress, group: "input", width: 15, numFmt: P2 },
      { key: "torg", header: "t org / as-built thickness", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "tprev", header: "t prev", unit: u.thick, group: "input", width: 11, numFmt: L },
      tactFromReadingsColumn(du, L),
      { key: "htop", header: "Height to top of shell", equation: "H − courses below", unit: u.tank, group: "result", width: 12, numFmt: P2,
        formula: (r) => `MAX(${safe(r, "H")}-${safe(r, "below")},0)` },
      { key: "heff", header: "Design liquid height", equation: "height to top − 0.3 m", unit: u.tank, group: "result", width: 12, numFmt: P2,
        formula: (r) => `MAX(${r("htop")}-${u.m(0.3)},0)` },
      { key: "tcalc", header: "Calculated t min", equation: "4.9·H·D·G / (S·E)", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(AND(${base(r)},${safe(r, "S")}>0),${u.fromMm(`4.9*${u.toM(r("heff"))}*${Dm(r)}*${G(r)}/(${u.toMpa(safe(r, "S"))}*${E(r)})`)},0)` },
      { key: "tmin", header: "t min", equation: "max(calculated, 2.5 mm)", unit: u.thick, group: "result", width: 11, numFmt: L,
        formula: (r) => `IF(AND(${base(r)},${safe(r, "S")}>0),MAX(${r("tcalc")},${u.mm(2.5)}),0)` },
      { key: "floor", header: "2.5 mm floor applied", group: "result", width: 10,
        formula: (r) => yesNo(`AND(${r("tcalc")}>0,${r("tcalc")}<${u.mm(2.5)})`) },
      { key: "hydroH", header: "Hydro-test height", equation: "St·E·t / (4.9·D) + 0.3 m", unit: u.tank, group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(AND(${base(r)},${safe(r, "St")}>0,${t(r)}>0,4.9*${Dm(r)}>0),${u.fromM(`${u.toMpa(safe(r, "St"))}*${E(r)}*${u.toMm(t(r))}/(4.9*${Dm(r)})+0.3`)},0)` },
      { key: "hydroOk", header: "Hydro-test height adequate", group: "result", width: 11,
        formula: (r) => yesNo(`AND(${r("hydroH")}>0,${r("hydroH")}+${tol}>=${r("htop")})`) },
      { key: "fillH", header: "Max. operating fill height", equation: "S·E·t / (4.9·D·G) + 0.3 m", unit: u.tank, group: "result", width: 13, numFmt: P2,
        formula: (r) => `IF(AND(${base(r)},${safe(r, "S")}>0,${t(r)}>0,4.9*${Dm(r)}*${G(r)}>0),${u.fromM(`${u.toMpa(safe(r, "S"))}*${E(r)}*${u.toMm(t(r))}/(4.9*${Dm(r)}*${G(r)})+0.3`)},0)` },
      { key: "fillOk", header: "Operating fill height adequate", group: "result", width: 11,
        formula: (r) => yesNo(`AND(${r("fillH")}>0,${r("fillH")}+${tol}>=${r("htop")})`) },
      { key: "ca", header: "Corrosion allowance", equation: "t act − t min", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(AND(${t(r)}>0,${r("tmin")}>0),${t(r)}-${r("tmin")},0)` },
      { key: "crLong", header: "Cr long term", equation: "(t org − t act) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(AND(${safe(r, "yrs")}>0,${safe(r, "torg")}>0,${t(r)}>0),MAX((${safe(r, "torg")}-${t(r)})/${safe(r, "yrs")},0),0)` },
      { key: "crShort", header: "Cr short term", equation: "(t prev − t act) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(AND(${safe(r, "prevYrs")}>0,${safe(r, "tprev")}>0,${t(r)}>0),MAX((${safe(r, "tprev")}-${t(r)})/${safe(r, "prevYrs")},0),0)` },
      { key: "crGov", header: "Cr governing", equation: "max(long, short)", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `MAX(${r("crLong")},${r("crShort")})` },
      { key: "life", header: "Remaining life", equation: "CA / Cr", unit: "yr", group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${r("ca")}>0,IF(${r("crGov")}>0,${r("ca")}/${r("crGov")},"${OPEN}"),0)` },
    ];
  },
  row: () => ({}),
  rows: (entry, system) => {
    const input = engineOf<Api653ShellAssessmentInputSI>(entry);
    const v = values653(system);
    let below = 0;
    return entry.result.courses.map((course, position) => {
      const source = input.courses[position];
      const row: Record<string, CellValue> = {
        ...idValues(entry, 0),
        ...readingValues(v.thick(source?.actualThicknessMm)),
        D: v.tank(input.diameterM), H: v.tank(input.totalHeightM), G: v.num(input.specificGravity), E: v.num(input.jointEfficiency),
        yrs: v.num(input.yearsInService), prevYrs: v.num(input.yearsSincePreviousInspection),
        course: course.courseIndex, courseH: v.tank(source?.courseHeightM), below: v.tank(below), material: course.materialLabel,
        S: v.stress(course.productStressMpaUsed), St: v.stress(course.hydroStressMpaUsed),
        torg: v.thick(source?.asBuiltThicknessMm), tprev: v.thick(source?.previousThicknessMm),
        htop: v.tank(course.heightToTopM), heff: v.tank(course.effectiveCourseHeightM),
        tcalc: v.thick(course.calculatedMinimumThicknessMm), tmin: v.thick(course.minimumThicknessMm), floor: boolText(course.minimumThicknessFloorApplied),
        hydroH: v.tank(course.hydrostaticTestHeightM), hydroOk: boolText(course.hydrostaticHeightAdequate),
        fillH: v.tank(course.operatingFillHeightM), fillOk: boolText(course.operatingFillHeightAdequate),
        ca: v.thick(course.corrosionAllowanceMm), crLong: v.thick(course.longTermCorrosionRateMmPerYear),
        crShort: v.thick(course.shortTermCorrosionRateMmPerYear), crGov: v.thick(course.governingCorrosionRateMmPerYear),
        life: v.life(course.remainingLifeYears),
      };
      below += Number.isFinite(source?.courseHeightM) ? Math.max(source!.courseHeightM, 0) : 0;
      return row;
    });
  },
  conditional: [...lifeRules(), ...passFailRules("hydroOk"), ...passFailRules("fillOk"),
    { key: "tact", expression: (r) => `AND(ISNUMBER(${r("tact")}),ISNUMBER(${r("tmin")}),${r("tmin")}>0,${r("tact")}<${r("tmin")})`, color: RESULT_COLORS.red }],
};

/* ------------------------------------------------------------------ Nozzle */

export const NOZZLE_CLASS_OPTIONS = ["150", "300", "600", "900", "1500", "2500"] as const;
type Nozzle = CalculatorExcelSpec<Api653InputSnapshot, Api653NozzleAssessmentResultSI>;
export const nozzleSpec: Nozzle = {
  id: "api653:nozzle",
  sheetName: "Nozzle",
  title: "API 653 TANK NOZZLES — REMAINING LIFE",
  columns: (system) => {
    const u = units653(system);
    const du = displayUnits(system);
    const L = u.L;
    const t = (r: Ref) => `N(${r("tact")})`;
    return [
      ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
      ...readingColumns(du),
      { key: "material", header: "Material", group: "input", width: 14 },
      { key: "temp", header: "Operating temperature", unit: du.temperature, group: "input", width: 11, numFmt: "0.0" },
      { key: "class", header: "Pressure class", group: "input", width: 9, options: NOZZLE_CLASS_OPTIONS },
      ...yearsInputs(),
      { key: "nozzle", header: "Nozzle no.", group: "input", width: 8 },
      { key: "detail", header: "Nozzle detail", group: "input", width: 16 },
      { key: "nps", header: "NPS (text, e.g. 1 1/2)", unit: "in", group: "input", width: 10 },
      { key: "mode", header: "Structural minimum mode", group: "input", width: 11, options: MODES },
      { key: "tTable", header: "Structural minimum from app table (auto)", unit: u.thick, group: "input", width: 15, numFmt: L },
      { key: "tManual", header: "Manual structural minimum", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "tPressure", header: "Pressure-design minimum", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "torg", header: "t org", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "tprev", header: "t prev", unit: u.thick, group: "input", width: 10, numFmt: L },
      tactFromReadingsColumn(du, L),
      { key: "tStruct", header: "Structural minimum used", equation: "auto table or manual", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${r("mode")}="manual",N(${r("tManual")}),N(${r("tTable")}))` },
      { key: "tPressUsed", header: "Pressure minimum used", unit: u.thick, group: "result", width: 12, numFmt: L, formula: (r) => safe(r, "tPressure") },
      { key: "tmin", header: "t min used", equation: "max(structural, pressure)", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `MAX(${r("tStruct")},${r("tPressUsed")})` },
      { key: "basis", header: "Governing basis", group: "result", width: 11,
        formula: (r) => `IF(${r("tPressUsed")}>${r("tStruct")},"pressure","structural")` },
      { key: "ca", header: "Corrosion allowance", equation: "t act − t min", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(AND(${t(r)}>0,${r("tmin")}>0),${t(r)}-${r("tmin")},0)` },
      { key: "crLong", header: "Cr long term", equation: "(t org − t act) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(AND(N(${r("torg")})>0,${t(r)}>0,N(${r("yrs")})>0),MAX((N(${r("torg")})-${t(r)})/N(${r("yrs")}),0),0)` },
      { key: "crShort", header: "Cr short term", equation: "(t prev − t act) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(AND(N(${r("tprev")})>0,${t(r)}>0,N(${r("prevYrs")})>0),MAX((N(${r("tprev")})-${t(r)})/N(${r("prevYrs")}),0),0)` },
      { key: "crGov", header: "Cr governing", equation: "max(long, short)", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `MAX(${r("crLong")},${r("crShort")})` },
      { key: "life", header: "Remaining life", equation: "CA / Cr", unit: "yr", group: "result", width: 12, numFmt: P2,
        formula: (r) => {
          const active = `OR(TRIM(${r("nps")}&"")<>"",N(${r("torg")})>0,N(${r("tprev")})>0,${t(r)}>0,N(${r("tManual")})>0,N(${r("tPressure")})>0)`;
          return `IF(OR(NOT(${active}),NOT(${t(r)}>0),NOT(${r("tmin")}>0)),"N/A",IF(${r("ca")}<=0,0,IF(${r("crGov")}>0,${r("ca")}/${r("crGov")},"${OPEN}")))`;
        } },
    ];
  },
  row: () => ({}),
  rows: (entry, system) => {
    const input = engineOf<Api653NozzleAssessmentInputSI>(entry);
    const v = values653(system);
    const c = converters(system);
    return entry.result.nozzles.map((nozzle, position) => {
      const source = input.nozzles[position];
      return {
        ...idValues(entry, 0),
        ...readingValues(v.thick(source?.actualThicknessMm)),
        material: entry.result.materialLabel, temp: v.num(input.operatingTemperatureC) === null ? null : c.temperature(input.operatingTemperatureC),
        class: input.pressureClass, yrs: v.num(input.yearsInService), prevYrs: v.num(input.yearsSincePreviousInspection),
        nozzle: nozzle.nozzleIndex, detail: nozzle.detail || null, nps: nozzle.nominalPipeSizeIn || null, mode: nozzle.minimumThicknessMode,
        tTable: v.thick(nozzle.automaticMinimumThicknessMm), tManual: v.thickOr0(source?.manualMinimumThicknessMm),
        tPressure: v.thickOr0(source?.pressureMinimumThicknessMm), torg: v.thick(source?.originalThicknessMm), tprev: v.thick(source?.previousThicknessMm),
        tStruct: v.thick(nozzle.structuralMinimumThicknessMmUsed), tPressUsed: v.thick(nozzle.pressureMinimumThicknessMmUsed),
        tmin: v.thick(nozzle.minimumThicknessMmUsed), basis: nozzle.governingMinimumBasis, ca: v.thick(nozzle.corrosionAllowanceMm),
        crLong: v.thick(nozzle.longTermCorrosionRateMmPerYear), crShort: v.thick(nozzle.shortTermCorrosionRateMmPerYear),
        crGov: v.thick(nozzle.governingCorrosionRateMmPerYear), life: v.life(nozzle.remainingLifeYears),
      };
    });
  },
  conditional: [...lifeRules(),
    { key: "tact", expression: (r) => `AND(ISNUMBER(${r("tact")}),ISNUMBER(${r("tmin")}),${r("tmin")}>0,${r("tact")}<${r("tmin")})`, color: RESULT_COLORS.red }],
};

/* ------------------------------------------------------------------ Roof plate */

export const ROOF_BASIS_OPTIONS = ["api653-2.2mm-area-average", "manual-controlled"] as const;
type Roof = CalculatorExcelSpec<Api653InputSnapshot, Api653RoofPlateResultSI>;
export const roofPlateSpec: Roof = {
  id: "api653:roof-plate",
  sheetName: "Roof Plate",
  title: "API 653 ROOF PLATE — REMAINING LIFE",
  columns: (system) => {
    const u = units653(system);
    const du = displayUnits(system);
    const L = u.L;
    const t = (r: Ref) => safe(r, "tact");
    const longOk = (r: Ref) => `AND(${safe(r, "yrs")}>0,${safe(r, "torg")}>0,${t(r)}>0)`;
    const shortOk = (r: Ref) => `AND(${safe(r, "prevYrs")}>0,${safe(r, "tprev")}>0,${t(r)}>0)`;
    const open = (r: Ref) => `AND(${r("ca")}>0,${r("crGov")}=0,${t(r)}>${r("tmin")})`;
    return [
      ...idColumns().slice(0, 3), cmlColumn, idColumns()[3]!,
      ...readingColumns(du),
      { key: "roofType", header: "Roof type", group: "input", width: 14, options: ["supported-cone", "self-supporting", "other"] },
      { key: "basis", header: "Minimum thickness basis", group: "input", width: 20, options: ROOF_BASIS_OPTIONS },
      { key: "manualMin", header: "Controlled minimum (manual basis)", unit: u.thick, group: "input", width: 13, numFmt: L },
      ...yearsInputs(),
      { key: "torg", header: "t org", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "tprev", header: "t prev", unit: u.thick, group: "input", width: 10, numFmt: L },
      tactFromReadingsColumn(du, L),
      { key: "tmin", header: "t min used", equation: "2.2 mm area average, or manual", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${r("basis")}="api653-2.2mm-area-average",${u.mm(2.2)},${safe(r, "manualMin")})` },
      { key: "lossLong", header: "Metal loss since original", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${longOk(r)},MAX(${safe(r, "torg")}-${t(r)},0),0)` },
      { key: "lossShort", header: "Metal loss since previous", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${shortOk(r)},MAX(${safe(r, "tprev")}-${t(r)},0),0)` },
      { key: "ca", header: "Corrosion allowance", equation: "t act − t min", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(AND(${t(r)}>0,${r("tmin")}>0),${t(r)}-${r("tmin")},0)` },
      { key: "crLong", header: "Cr long term", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${longOk(r)},${r("lossLong")}/${safe(r, "yrs")},0)` },
      { key: "crShort", header: "Cr short term", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${shortOk(r)},${r("lossShort")}/${safe(r, "prevYrs")},0)` },
      { key: "crGov", header: "Cr governing", equation: "max(long, short)", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `MAX(${r("crLong")},${r("crShort")})` },
      { key: "life", header: "Remaining life", equation: "CA / Cr", unit: "yr", group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${open(r)},"${OPEN}",IF(AND(${r("ca")}>0,${r("crGov")}>0),${r("ca")}/${r("crGov")},0))` },
      { key: "alert", header: "Below 11-year alert", group: "result", width: 10,
        formula: (r) => yesNo(`AND(NOT(${open(r)}),N(${r("life")})<11,OR(N(${r("life")})>0,${r("crGov")}>0))`) },
    ];
  },
  row: (entry, index, system) => {
    const input = engineOf<Api653RoofPlateInputSI>(entry);
    const result = entry.result;
    const v = values653(system);
    return {
      ...idValues(entry, index),
      ...readingValues(v.thick(input.actualThicknessMm)),
      roofType: input.roofType, basis: input.minimumThicknessBasis,
      manualMin: input.minimumThicknessBasis === "manual-controlled" ? v.thickOr0(input.minimumThicknessMm) : null,
      yrs: v.num(input.yearsInService), prevYrs: v.num(input.yearsSincePreviousInspection),
      torg: v.thick(input.originalThicknessMm), tprev: v.thick(input.previousThicknessMm),
      tmin: v.thick(result.minimumThicknessMmUsed), lossLong: v.thick(result.longTermMetalLossMm), lossShort: v.thick(result.thicknessLossSincePreviousMm),
      ca: v.thick(result.corrosionAllowanceMm), crLong: v.thick(result.longTermCorrosionRateMmPerYear), crShort: v.thick(result.shortTermCorrosionRateMmPerYear),
      crGov: v.thick(result.governingCorrosionRateMmPerYear), life: result.remainingLifeOpenEnded ? OPEN : result.remainingLifeYears,
      alert: boolText(result.belowProtectedAlertThreshold),
    };
  },
  conditional: [...lifeRules(), ...passFailRules("alert").map((rule) => ({ ...rule, color: rule.color === RESULT_COLORS.red ? RESULT_COLORS.green : RESULT_COLORS.red })),
    { key: "tact", expression: (r) => `AND(ISNUMBER(${r("tact")}),ISNUMBER(${r("tmin")}),${r("tmin")}>0,${r("tact")}<${r("tmin")})`, color: RESULT_COLORS.red }],
};

/* ------------------------------------------------------------------ Bottom plate */

export const BOTTOM_BASIS_OPTIONS = ["table-4.4-standard", "table-4.4-reduced", "manual-controlled"] as const;
type Bottom = CalculatorExcelSpec<Api653InputSnapshot, Api653BottomPlateResultSI>;
export const bottomPlateSpec: Bottom = {
  id: "api653:bottom-plate",
  sheetName: "Bottom Plate",
  title: "API 653 TANK BOTTOM PLATE — REMAINING LIFE",
  columns: (system) => {
    const u = units653(system);
    const L = u.L;
    const s = (r: Ref, key: string) => safe(r, key);
    const prevValid = (r: Ref) => `AND(${s(r, "torg")}>0,ISNUMBER(${r("pitPrev")}),${r("pitPrev")}>=0,${r("pitPrev")}<=${s(r, "torg")})`;
    const curValid = (r: Ref) => `AND(${s(r, "torg")}>0,ISNUMBER(${r("pitCur")}),${r("pitCur")}>=0,${r("pitCur")}<=${s(r, "torg")})`;
    const uLongAvail = (r: Ref) => `AND(${s(r, "torg")}>0,${s(r, "rt")}>0,${s(r, "yrs")}>0)`;
    const uShortAvail = (r: Ref) => `AND(${s(r, "tprev")}>0,${s(r, "rt")}>0,${s(r, "prevYrs")}>0)`;
    const tLongAvail = (r: Ref) => `AND(${curValid(r)},${r("curRem")}>0,${s(r, "yrs")}>0)`;
    const tShortAvail = (r: Ref) => `AND(${prevValid(r)},${curValid(r)},${r("curRem")}>0,${s(r, "prevYrs")}>0)`;
    const manualOk = (r: Ref, mode: string, value: string) => `OR(${r(mode)}<>"manual",AND(ISNUMBER(${r(value)}),${r(value)}>=0))`;
    const ready = (r: Ref) => `AND(${s(r, "torg")}>0,${s(r, "rt")}>0,${r("curRem")}>0,${curValid(r)},ISNUMBER(${r("proj")}),${r("proj")}>=0,`
      + `${r("tmin")}>0,OR(${r("basis")}<>"table-4.4-reduced",${r("reduced")}="Yes"),`
      + `IF(${r("uMode")}="manual",${manualOk(r, "uMode", "uManual")},OR(${uLongAvail(r)},${uShortAvail(r)})),`
      + `IF(${r("tMode")}="manual",${manualOk(r, "tMode", "tManual")},OR(${tLongAvail(r)},${tShortAvail(r)})))`;
    const czDone = (r: Ref) => `AND(ISNUMBER(${r("ls")}),${r("ls")}>0,ISNUMBER(${r("cz")}),${r("cz")}>0)`;
    return [
      ...idColumns(),
      { key: "torg", header: "t org, original bottom thickness", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "tprev", header: "t prev", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "rt", header: "RTbc, bottom remaining thickness", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "pitPrev", header: "Previous internal pit depth", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "pitCur", header: "Current internal pit depth", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "basis", header: "Minimum thickness basis", group: "input", width: 18, options: BOTTOM_BASIS_OPTIONS },
      { key: "reduced", header: "Reduced-minimum criteria confirmed", group: "input", width: 12, options: ["Yes", "No"] },
      { key: "manualMin", header: "Controlled minimum (manual basis)", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "proj", header: "Or, projection interval", unit: "yr", group: "input", width: 10, numFmt: P2 },
      { key: "uMode", header: "UPr underside rate mode", group: "input", width: 10, options: MODES },
      { key: "uManual", header: "UPr manual rate", unit: u.rate, group: "input", width: 11, numFmt: "0.000" },
      { key: "tMode", header: "StPr top-side rate mode", group: "input", width: 10, options: MODES },
      { key: "tManual", header: "StPr manual rate", unit: u.rate, group: "input", width: 11, numFmt: "0.000" },
      { key: "ls", header: "Lower shell course t min", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "cz", header: "Critical zone actual thickness", unit: u.thick, group: "input", width: 12, numFmt: L },
      ...yearsInputs(),
      { key: "prevRem", header: "Previous remaining at pits", equation: "t org − previous pit", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${prevValid(r)},${s(r, "torg")}-${s(r, "pitPrev")},0)` },
      { key: "curRem", header: "Current remaining at pits", equation: "t org − current pit", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${curValid(r)},${s(r, "torg")}-${s(r, "pitCur")},0)` },
      { key: "uLong", header: "Underside Cr long", equation: "(t org − RTbc) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${uLongAvail(r)},MAX(${s(r, "torg")}-${s(r, "rt")},0)/${s(r, "yrs")},0)` },
      { key: "uShort", header: "Underside Cr short", equation: "(t prev − RTbc) / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${uShortAvail(r)},MAX(${s(r, "tprev")}-${s(r, "rt")},0)/${s(r, "prevYrs")},0)` },
      { key: "tLong", header: "Top-side Cr long", equation: "pit depth / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${tLongAvail(r)},${s(r, "pitCur")}/${s(r, "yrs")},0)` },
      { key: "tShort", header: "Top-side Cr short", equation: "pit growth / yrs", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${tShortAvail(r)},MAX(${s(r, "pitCur")}-${s(r, "pitPrev")},0)/${s(r, "prevYrs")},0)` },
      { key: "uRate", header: "UPr used", unit: u.rate, group: "result", width: 11, numFmt: "0.000",
        formula: (r) => `IF(${r("uMode")}="manual",${s(r, "uManual")},MAX(${r("uLong")},${r("uShort")}))` },
      { key: "tRate", header: "StPr used", unit: u.rate, group: "result", width: 11, numFmt: "0.000",
        formula: (r) => `IF(${r("tMode")}="manual",${s(r, "tManual")},MAX(${r("tLong")},${r("tShort")}))` },
      { key: "rate", header: "Combined rate", equation: "UPr + StPr", unit: u.rate, group: "result", width: 11, numFmt: "0.000",
        formula: (r) => `${r("uRate")}+${r("tRate")}` },
      { key: "tmin", header: "t min used", equation: "2.54 / 1.27 mm or manual", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("basis")}="table-4.4-standard",${u.mm(2.54)},IF(${r("basis")}="table-4.4-reduced",${u.mm(1.27)},IF(${r("basis")}="manual-controlled",${s(r, "manualMin")},0)))` },
      { key: "ready", header: "Assessment complete", group: "result", width: 10, formula: (r) => yesNo(ready(r)) },
      { key: "govT", header: "Governing thickness", equation: "min(RTbc, remaining at pits)", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${r("ready")}="Yes",MIN(${s(r, "rt")},${r("curRem")}),0)` },
      { key: "mrt", header: "Projected MRT", equation: "governing − Or × rate", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("ready")}="Yes",${r("govT")}-${s(r, "proj")}*${r("rate")},0)` },
      { key: "mrtOk", header: "Projected MRT ≥ t min", group: "result", width: 10,
        formula: (r) => yesNo(`AND(${r("ready")}="Yes",${r("mrt")}>=${r("tmin")})`) },
      { key: "avail", header: "Available thickness", equation: "governing − t min", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("ready")}="Yes",MAX(${r("govT")}-${r("tmin")},0),0)` },
      { key: "life", header: "Remaining life", equation: "available / rate", unit: "yr", group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(OR(${r("ready")}<>"Yes",${r("avail")}<=0),0,IF(${r("rate")}=0,"${OPEN}",${r("avail")}/${r("rate")}))` },
      { key: "czMin", header: "Critical zone t min", equation: "max(2.5, min(0.5 × shell t min, 3)) mm", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `IF(${czDone(r)},MAX(${u.mm(2.5)},MIN(0.5*${s(r, "ls")},${u.mm(3)})),0)` },
      { key: "czOk", header: "Critical zone adequate", group: "result", width: 10,
        formula: (r) => yesNo(`AND(${czDone(r)},${s(r, "cz")}>=${r("czMin")})`) },
    ];
  },
  row: (entry, index, system) => {
    const input = engineOf<Api653BottomPlateInputSI>(entry);
    const res = entry.result;
    const v = values653(system);
    return {
      ...idValues(entry, index),
      torg: v.thick(input.originalThicknessMm), tprev: v.thick(input.previousThicknessMm), rt: v.thick(input.bottomRemainingThicknessMm),
      pitPrev: v.thick(input.previousInternalPittingDepthMm), pitCur: v.thick(input.currentInternalPittingDepthMm),
      basis: input.minimumThicknessBasis, reduced: boolText(input.reducedMinimumCriteriaConfirmed),
      manualMin: input.minimumThicknessBasis === "manual-controlled" ? v.thickOr0(input.manualMinimumThicknessMm) : null,
      proj: v.num(input.projectionYears), uMode: input.undersideCorrosionRateMode,
      uManual: input.undersideCorrosionRateMode === "manual" ? v.thick(input.manualUndersideCorrosionRateMmPerYear) : null,
      tMode: input.topSideCorrosionRateMode,
      tManual: input.topSideCorrosionRateMode === "manual" ? v.thick(input.manualTopSideCorrosionRateMmPerYear) : null,
      ls: v.thick(input.lowerShellMinimumThicknessMm), cz: v.thick(input.criticalZoneActualThicknessMm),
      yrs: v.num(input.yearsInService), prevYrs: v.num(input.yearsSincePreviousInspection),
      prevRem: v.thick(res.previousInternalPittingRemainingThicknessMmUsed), curRem: v.thick(res.internalPittingRemainingThicknessMmUsed),
      uLong: v.thick(res.undersideLongTermCorrosionRateMmPerYear), uShort: v.thick(res.undersideShortTermCorrosionRateMmPerYear),
      tLong: v.thick(res.topSideLongTermCorrosionRateMmPerYear), tShort: v.thick(res.topSideShortTermCorrosionRateMmPerYear),
      uRate: v.thick(res.undersideCorrosionRateMmPerYear), tRate: v.thick(res.topSideCorrosionRateMmPerYear), rate: v.thick(res.combinedCorrosionRateMmPerYear),
      tmin: v.thick(res.minimumThicknessMmUsed), ready: boolText(res.generalBottomAssessmentReady), govT: v.thick(res.governingThicknessMm),
      mrt: v.thick(res.projectedMinimumRemainingThicknessMm), mrtOk: boolText(res.projectedMrtAdequate), avail: v.thick(res.availableThicknessMm),
      life: res.remainingLifeOpenEnded ? OPEN : res.remainingLifeYears, czMin: v.thick(res.criticalZoneMinimumThicknessMm), czOk: boolText(res.criticalZoneAdequate),
    };
  },
  conditional: [...lifeRules(), ...passFailRules("mrtOk"), ...passFailRules("czOk")],
};

/* ------------------------------------------------------------------ Annular plate */

type Annular = CalculatorExcelSpec<Api653InputSnapshot, Api653AnnularPlateResultSI>;
export const annularPlateSpec: Annular = {
  id: "api653:annular-plate",
  sheetName: "Annular Plate",
  title: "API 653 ANNULAR PLATE — REMAINING LIFE",
  columns: (system) => {
    const u = units653(system);
    const L = u.L;
    const s = (r: Ref, key: string) => safe(r, key);
    const pos = (r: Ref, key: string) => `AND(ISNUMBER(${r(key)}),${r(key)}>0)`;
    // Stress is computed in US units as the engine does: 2.34·D(ft)·(H(ft) − 1) / t(in).
    const dFt = (r: Ref) => (u.us ? s(r, "D") : `(${s(r, "D")}*1000/304.8)`);
    const hFt = (r: Ref) => (u.us ? s(r, "H") : `(${s(r, "H")}*1000/304.8)`);
    const tIn = (r: Ref) => (u.us ? s(r, "t1") : `(${s(r, "t1")}/25.4)`);
    const psiToDisplay = (e: string) => (u.us ? e : `(${e})/${PSI_PER_MPA}`);
    return [
      ...idColumns(),
      { key: "D", header: "D, tank diameter", unit: u.tank, group: "input", width: 11, numFmt: P2 },
      { key: "H", header: "H, maximum liquid height", unit: u.tank, group: "input", width: 11, numFmt: P2 },
      { key: "t1", header: "First shell course thickness", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "G", header: "G, specific gravity", group: "input", width: 10, numFmt: "0.000" },
      { key: "sMode", header: "Shell stress mode", group: "input", width: 10, options: MODES },
      { key: "sManual", header: "Manual shell stress", unit: u.stress, group: "input", width: 12, numFmt: P2 },
      { key: "mMode", header: "Annular t min mode", group: "input", width: 10, options: MODES },
      { key: "tTable", header: "Annular t min from app table (auto)", unit: u.thick, group: "input", width: 14, numFmt: L },
      { key: "tManual", header: "Manual annular t min", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "torg", header: "t org", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "tprev", header: "t prev", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "tact", header: "t act", unit: u.thick, group: "input", width: 10, numFmt: L },
      { key: "pitPrev", header: "Previous internal pit depth", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "pitCur", header: "Current internal pit depth", unit: u.thick, group: "input", width: 12, numFmt: L },
      ...yearsInputs(),
      { key: "heff", header: "Effective height", equation: "H − 1 ft", unit: "ft", group: "result", width: 10, numFmt: P2,
        formula: (r) => `MAX(${hFt(r)}-1,0)` },
      { key: "sAuto", header: "Calculated shell stress", equation: "2.34·D·(H − 1) / t (ft, in → psi)", unit: u.stress, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(AND(${pos(r, "D")},${pos(r, "H")},${pos(r, "t1")},${tIn(r)}>0),${psiToDisplay(`2.34*${dFt(r)}*${r("heff")}/${tIn(r)}`)},0)` },
      { key: "sUsed", header: "Shell stress used", unit: u.stress, group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${r("sMode")}="auto",${r("sAuto")},${s(r, "sManual")})` },
      { key: "tmin", header: "Annular t min used", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("mMode")}="auto",N(${r("tTable")}),${s(r, "tManual")})` },
      { key: "curRem", header: "Remaining at internal pits", equation: "t org − pit depth", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `MAX(${s(r, "torg")}-${s(r, "pitCur")},0)` },
      { key: "bLong", header: "Bottom-side Cr long", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${s(r, "yrs")}>0,MAX(${s(r, "torg")}-${s(r, "tact")},0)/${s(r, "yrs")},0)` },
      { key: "bShort", header: "Bottom-side Cr short", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${s(r, "prevYrs")}>0,MAX(${s(r, "tprev")}-${s(r, "tact")},0)/${s(r, "prevYrs")},0)` },
      { key: "tLong", header: "Top-side Cr long", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${s(r, "yrs")}>0,${s(r, "pitCur")}/${s(r, "yrs")},0)` },
      { key: "tShort", header: "Top-side Cr short", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `IF(${s(r, "prevYrs")}>0,MAX(${s(r, "pitCur")}-${s(r, "pitPrev")},0)/${s(r, "prevYrs")},0)` },
      { key: "crGov", header: "Cr governing", equation: "max of all four", unit: u.rate, group: "result", width: 12, numFmt: "0.000",
        formula: (r) => `MAX(${r("bLong")},${r("tLong")},${r("bShort")},${r("tShort")})` },
      { key: "govT", header: "Governing thickness", equation: "min(t act, remaining at pits)", unit: u.thick, group: "result", width: 13, numFmt: L,
        formula: (r) => `MIN(${s(r, "tact")},${r("curRem")})` },
      { key: "avail", header: "Available thickness", equation: "governing − t min", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `MAX(${r("govT")}-${r("tmin")},0)` },
      { key: "life", header: "Remaining life", equation: "available / Cr", unit: "yr", group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${r("crGov")}>0,${r("avail")}/${r("crGov")},0)` },
    ];
  },
  row: (entry, index, system) => {
    const input = engineOf<Api653AnnularPlateInputSI>(entry);
    const res = entry.result;
    const v = values653(system);
    return {
      ...idValues(entry, index),
      D: v.tank(input.diameterM), H: v.tank(input.liquidHeightM), t1: v.thick(input.firstShellThicknessMm), G: v.num(input.specificGravity),
      sMode: input.calculatedStressMode, sManual: input.calculatedStressMode === "manual" ? v.stress(input.manualCalculatedStressMpa) : null,
      mMode: input.minimumThicknessMode, tTable: v.thick(res.automaticMinimumThicknessMm),
      tManual: input.minimumThicknessMode === "manual" ? v.thick(input.manualMinimumThicknessMm) : null,
      torg: v.thick(input.originalThicknessMm), tprev: v.thick(input.previousThicknessMm), tact: v.thick(input.actualThicknessMm),
      pitPrev: v.thick(input.previousInternalPittingDepthMm), pitCur: v.thick(input.currentInternalPittingDepthMm),
      yrs: v.num(input.yearsInService), prevYrs: v.num(input.yearsSincePreviousInspection),
      heff: res.effectiveHeightFt, sAuto: v.stress(res.automaticCalculatedStressMpa), sUsed: v.stress(res.calculatedStressMpa),
      tmin: v.thick(res.minimumThicknessMmUsed), curRem: v.thick(res.internalPittingRemainingThicknessMmUsed),
      bLong: v.thick(res.bottomSideLongTermCorrosionRateMmPerYear), bShort: v.thick(res.bottomSideShortTermCorrosionRateMmPerYear),
      tLong: v.thick(res.topSideLongTermCorrosionRateMmPerYear), tShort: v.thick(res.topSideShortTermCorrosionRateMmPerYear),
      crGov: v.thick(res.governingCorrosionRateMmPerYear), govT: v.thick(res.governingThicknessMm), avail: v.thick(res.availableThicknessMm),
      life: res.remainingLifeYears,
    };
  },
  conditional: lifeRules(),
};

/* ------------------------------------------------------------------ 4.3.2 local thin area */

type Other = CalculatorExcelSpec<Api653InputSnapshot, Api653Other432ResultSI>;
const PROFILE = ["p1", "p2", "p3", "p4", "p5"] as const;
export const other432Spec: Other = {
  id: "api653:other-4-3-2",
  sheetName: "Shell 4.3.2 LTA",
  title: "API 653 4.3.2 — SHELL LOCALLY THINNED AREA",
  columns: (system) => {
    const u = units653(system);
    const L = u.L;
    const s = (r: Ref, key: string) => safe(r, key);
    const status = (ready: string, pass: string) => `IF(NOT(${ready}),"pending",IF(${pass},"pass","fail"))`;
    const allProfile = (r: Ref) => `AND(${PROFILE.map((key) => `ISNUMBER(${r(key)}),${r(key)}>0`).join(",")})`;
    const pitAReady = (r: Ref) => `AND(${r("pit")}<>"",${s(r, "tmin")}>0)`;
    const pitBReady = (r: Ref) => `${r("pitSum")}<>""`;
    return [
      ...idColumns(),
      { key: "D", header: "D, tank diameter", unit: u.tank, group: "input", width: 11, numFmt: P2 },
      { key: "t2", header: "t2, least thickness in area", unit: u.thick, group: "input", width: 12, numFmt: L },
      { key: "tmin", header: "t min required", unit: u.thick, group: "input", width: 11, numFmt: L },
      { key: "ca", header: "Corrosion allowance", unit: u.thick, group: "input", width: 11, numFmt: L },
      ...PROFILE.map((key, index): ExcelColumn => ({ key, header: `Profile point ${index + 1}`, band: "Thickness profile", unit: u.thick, group: "input", width: 9, numFmt: L })),
      { key: "pit", header: "Deepest pit remaining thickness (blank = not checked)", unit: u.thick, group: "input", width: 15, numFmt: L },
      { key: "pitSum", header: "Pit dimension sum (blank = not checked)", unit: u.thick, group: "input", width: 13, numFmt: L },
      { key: "lMode", header: "Critical length mode", group: "input", width: 10, options: MODES },
      { key: "lManual", header: "Manual critical length", unit: u.thick, group: "input", width: 11, numFmt: P2 },
      { key: "aMode", header: "Average thickness mode", group: "input", width: 10, options: MODES },
      { key: "aManual", header: "Manual average thickness", unit: u.thick, group: "input", width: 11, numFmt: L },
      { key: "mMode", header: "Adjusted minimum mode", group: "input", width: 10, options: MODES },
      { key: "mManual", header: "Manual adjusted minimum", unit: u.thick, group: "input", width: 11, numFmt: L },
      { key: "sMode", header: "Adjusted 60% mode", group: "input", width: 10, options: MODES },
      { key: "sManual", header: "Manual adjusted 60%", unit: u.thick, group: "input", width: 11, numFmt: L },
      { key: "lRaw", header: "Critical length (uncapped)", equation: "3.7·√(D·t2) → 34·√(D[m]·t2[mm])", unit: u.thick, group: "result", width: 14, numFmt: P2,
        formula: (r) => `IF(AND(${u.toM(s(r, "D"))}>0,${u.toMm(s(r, "t2"))}>0),${u.fromMm(`34*SQRT(${u.toM(s(r, "D"))}*${u.toMm(s(r, "t2"))})`)},0)` },
      { key: "lAuto", header: "Critical length", equation: "capped at 1000 mm", unit: u.thick, group: "result", width: 12, numFmt: P2,
        formula: (r) => `MIN(${r("lRaw")},${u.mm(1000)})` },
      { key: "lUsed", header: "Critical length used", unit: u.thick, group: "result", width: 12, numFmt: P2,
        formula: (r) => `IF(${r("lMode")}="manual",${s(r, "lManual")},${r("lAuto")})` },
      { key: "aAuto", header: "Average of 5 profile points", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${allProfile(r)},(${PROFILE.map((key) => s(r, key)).join("+")})/5,0)` },
      { key: "aUsed", header: "Average thickness used", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("aMode")}="manual",${s(r, "aManual")},${r("aAuto")})` },
      { key: "mAuto", header: "Adjusted minimum", equation: "t min + CA", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${s(r, "tmin")}>0,${s(r, "tmin")}+${s(r, "ca")},0)` },
      { key: "mUsed", header: "Adjusted minimum used", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("mMode")}="manual",${s(r, "mManual")},${r("mAuto")})` },
      { key: "sAuto", header: "Adjusted 60% minimum", equation: "0.6 t min + CA", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${s(r, "tmin")}>0,0.6*${s(r, "tmin")}+${s(r, "ca")},0)` },
      { key: "sUsed", header: "Adjusted 60% used", unit: u.thick, group: "result", width: 12, numFmt: L,
        formula: (r) => `IF(${r("sMode")}="manual",${s(r, "sManual")},${r("sAuto")})` },
      { key: "check1", header: "Check 1: average ≥ adjusted minimum", group: "result", width: 12,
        formula: (r) => status(`AND(${r("aUsed")}>0,${r("mUsed")}>0,OR(${r("aMode")}="manual",${allProfile(r)}))`, `${r("aUsed")}>=${r("mUsed")}`) },
      { key: "check2", header: "Check 2: t2 ≥ adjusted 60%", group: "result", width: 12,
        formula: (r) => status(`AND(${s(r, "t2")}>0,${r("sUsed")}>0)`, `${s(r, "t2")}>=${r("sUsed")}`) },
      { key: "pitStatus", header: "Pitting check", equation: "pit ≥ ½ t min and sum ≤ 50 mm", group: "result", width: 12,
        formula: (r) => `IF(AND(${pitAReady(r)},${pitBReady(r)}),IF(AND(${s(r, "pit")}>=0.5*${s(r, "tmin")},${s(r, "pitSum")}<=${u.mm(50)}),"pass","fail"),IF(OR(${r("pit")}<>"",${r("pitSum")}<>""),"pending","optional"))` },
      { key: "overall", header: "Overall", group: "result", width: 10,
        formula: (r) => `IF(AND(${r("check1")}<>"pending",${r("check2")}<>"pending"),IF(OR(${r("check1")}="fail",${r("check2")}="fail",${r("pitStatus")}="fail"),"fail","pass"),"pending")` },
    ];
  },
  row: (entry, index, system) => {
    const input = engineOf<Api653Other432InputSI>(entry);
    const res = entry.result;
    const v = values653(system);
    const profile = Object.fromEntries(PROFILE.map((key, i) => [key, input.profileThicknessesMm.length === 5 ? v.thickOr0(input.profileThicknessesMm[i]) : i < input.profileThicknessesMm.length ? v.thickOr0(input.profileThicknessesMm[i]) : null]));
    return {
      ...idValues(entry, index),
      D: v.tank(input.diameterM), t2: v.thick(input.leastThicknessMm), tmin: v.thick(input.minimumRequiredThicknessMm), ca: v.thick(input.corrosionAllowanceMm),
      ...profile,
      pit: v.thickOr0(input.deepestPitRemainingThicknessMm), pitSum: v.thickOr0(input.pitDimensionSumMm),
      lMode: input.criticalLengthMode, lManual: input.criticalLengthMode === "manual" ? v.thickOr0(input.manualCriticalLengthMm) : null,
      aMode: input.averageThicknessMode, aManual: input.averageThicknessMode === "manual" ? v.thickOr0(input.manualAverageThicknessMm) : null,
      mMode: input.adjustedMinimumMode, mManual: input.adjustedMinimumMode === "manual" ? v.thickOr0(input.manualAdjustedMinimumMm) : null,
      sMode: input.adjustedSixtyPercentMode, sManual: input.adjustedSixtyPercentMode === "manual" ? v.thickOr0(input.manualAdjustedSixtyPercentMm) : null,
      lRaw: v.thick(res.automaticCriticalLengthRawMm), lAuto: v.thick(res.automaticCriticalLengthMm), lUsed: v.thick(res.criticalLengthMmUsed),
      aAuto: v.thick(res.automaticAverageThicknessMm), aUsed: v.thick(res.averageThicknessMmUsed),
      mAuto: v.thick(res.automaticAdjustedMinimumMm), mUsed: v.thick(res.adjustedMinimumMmUsed),
      sAuto: v.thick(res.automaticAdjustedSixtyPercentMm), sUsed: v.thick(res.adjustedSixtyPercentMmUsed),
      check1: res.check1Status, check2: res.check2Status, pitStatus: res.pitStatus, overall: res.overallStatus,
    };
  },
  conditional: [...passFailRules("check1"), ...passFailRules("check2"), ...passFailRules("pitStatus"), ...passFailRules("overall")],
};

export const API653_SPECS = {
  "shell-course": shellCourseSpec,
  nozzle: nozzleSpec,
  "roof-plate": roofPlateSpec,
  "bottom-plate": bottomPlateSpec,
  "annular-plate": annularPlateSpec,
  "other-4-3-2": other432Spec,
} as const;

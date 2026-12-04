/**
 * Proves the API 570 Tube / Header / Other-piping Excel formulas reproduce the engine.
 * Random engine inputs in both unit systems; every row is written as a formula row
 * without cached results, recalculated by LibreOffice and compared with the engine.
 *
 * Usage: node tools/verify-excel-tools.ts [cases]   (needs `soffice` on PATH)
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  calculateApi570FilletWeld, calculateApi570FlangeHydroTest, calculateApi570Header, calculateApi570HydroTest, calculateApi570PneumaticTest,
  calculateApi570PressureDesign, calculateApi570SoilResistivity, calculateApi570TensionTest, calculateApi570Tube, calculateApi570ValveFittings,
  deriveYearsInService, deriveYearsSincePreviousInspection,
} from "@api-calc-pro/calc-engine";
import { calculateConicalHead, calculateCylindricalShell, calculateEllipsoidalHead, calculateFlatCircularHead, calculateHemisphericalHead, calculateSphericalShell, calculateTorisphericalHead } from "@api-calc-pro/calc-engine";
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import { API510_COMPONENTS, API510_SPECS, api510EngineInput } from "../src/excel/api510-excel.ts";
import { calculateApi653AnnularPlate, calculateApi653BottomPlate, calculateApi653NozzleAssessment, calculateApi653Other432, calculateApi653RoofPlate, calculateApi653ShellAssessment } from "@api-calc-pro/calc-engine";
import { annularPlateSpec, bottomPlateSpec, nozzleSpec, other432Spec, roofPlateSpec, shellCourseSpec } from "../src/excel/api653-excel.ts";
import type { Api510InputSnapshot, PressureVesselComponent } from "../src/local-data/models.ts";
import { addTableSheet, createWorkbook, FIRST_DATA_ROW } from "../src/excel/excel-sheet.ts";
import { specTable } from "../src/excel/calculator-spec.ts";
import type { CalculatorExcelSpec } from "../src/excel/calculator-spec.ts";
import type { ExportEntry } from "../src/excel/calc-helpers.ts";
import {
  filletWeldSpec, flangeHydroTestSpec, headerSpec, hydroTestSpec, pneumaticTestSpec, pressureDesignSpec, soilResistivitySpec,
  tensionTestSpec, tubeSpec, valveFittingsSpec,
} from "../src/excel/api570-tools-excel.ts";

const CASES = Number(process.argv[2] ?? 300);
let seed = 20261204;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T,>(values: readonly T[]): T => values[Math.floor(rand() * values.length)]!;
const between = (low: number, high: number, digits = 2) => Number((low + rand() * (high - low)).toFixed(digits));
const maybe = <T,>(p: number, value: T): T | undefined => (rand() < p ? value : undefined);
const AS_OF = { year: 2026, month: 12 };
const fields = { designTemperature: { value: String(between(20, 400, 1)), unit: "C", quantity: "temperature" }, testTemperature: { value: "20", unit: "C", quantity: "temperature" } };

function history() {
  const buildYear = String(Math.floor(between(1985, 2026, 0)));
  const buildMonth = rand() < 0.5 ? String(Math.floor(between(1, 12, 0))) : "";
  const previousInspectionYear = String(Math.min(Number(buildYear) + Math.floor(between(0, 20, 0)), 2026));
  const previousInspectionMonth = rand() < 0.5 ? String(Math.floor(between(1, 12, 0))) : "";
  const serviceYearsMode = rand() < 0.15 ? "manual" : "auto";
  const inspectionYearsMode = rand() < 0.15 ? "manual" : "auto";
  const service = deriveYearsInService(Number(buildYear), AS_OF.year, buildMonth ? Number(buildMonth) : undefined, AS_OF.month);
  const inspection = deriveYearsSincePreviousInspection(Number(previousInspectionYear), Number(buildYear), AS_OF.year, { buildMonth: buildMonth ? Number(buildMonth) : undefined, previousInspectionMonth: previousInspectionMonth ? Number(previousInspectionMonth) : undefined, asOfMonth: AS_OF.month });
  const torg = between(3, 30);
  const tprev = Math.max(torg - between(0, 3), 0.5);
  const tact = rand() < 0.1 ? tprev + 0.4 : Math.max(tprev - between(0, 3), 0.3);
  return {
    snapshot: { buildYear, buildMonth, previousInspectionYear, previousInspectionMonth, serviceYearsMode, inspectionYearsMode },
    input: {
      originalThicknessMm: torg, previousThicknessMm: tprev, actualThicknessMm: tact,
      structuralMinimumThicknessMm: maybe(0.4, between(0, 4)), minimumThicknessMm: maybe(0.15, between(1, 10)),
      yearsInService: serviceYearsMode === "auto" ? service.yearsInService ?? 0 : between(1, 30),
      yearsSincePreviousInspection: inspectionYearsMode === "auto" ? inspection.yearsSincePreviousInspection ?? 0 : between(1, 10),
      nextInspectionYears: pick([5, 10, 3, 3.5, 25, 0, 1, 20]),
    },
  };
}

type Maker = () => { snapshot: object; result: object };
const makers: [CalculatorExcelSpec, Maker][] = [
  [tubeSpec, () => {
    const h = history();
    const input = { ...h.input, outsideDiameterMm: between(20, 80), designPressureMpa: between(0.5, 20), allowableStressMpa: between(80, 200), weldStrengthReductionFactor: pick([1, 0.9, 0.75, 0]), endCondition: pick(["welded", "expanded"] as const), expandedEndThicknessFactorMm: pick([0, 0.5, 1, -0.2]) };
    return { snapshot: { ...h.snapshot, fields, engineInput: input }, result: calculateApi570Tube(input) };
  }],
  [headerSpec, () => {
    const h = history();
    const input = { ...h.input, outsideDiameterMm: between(150, 900), designPressureMpa: between(0.5, 20), allowableStressMpa: between(80, 200), jointEfficiency: pick([1, 0.85, 0.6, 0]), yCoefficient: pick([0.4, 0.5, 0.7, undefined, -0.1]) };
    return { snapshot: { ...h.snapshot, fields, engineInput: input }, result: calculateApi570Header(input) };
  }],
  [pressureDesignSpec, () => {
    const input = { outsideDiameterMm: pick([between(20, 900), 0]), designPressureMpa: between(-1, 20), allowableStressMpa: between(50, 200), qualityFactor: pick([1, 0.85, 0, -1, undefined]), availableCorrodedThicknessMm: pick([between(0, 20), -1, 0]) };
    return { snapshot: { fields, engineInput: input }, result: calculateApi570PressureDesign(input) };
  }],
  [valveFittingsSpec, () => {
    const input = { assessmentBasis: pick(["listed-rating", "code-derived-thickness", "screening-only"] as const), componentRatedPressureMpa: maybe(0.8, between(0, 30)), codeRequiredThicknessMm: maybe(0.8, between(0, 15)), outsideDiameterMm: between(20, 600), designPressureMpa: between(0, 20), allowableStressMpa: pick([between(50, 200), 0]), qualityFactor: pick([1, 0.85, 0, undefined]), allowanceMm: pick([0, 1.5, 3, -1, undefined]), availableWallThicknessMm: pick([between(0, 20), 2, -1]) };
    return { snapshot: { fields, engineInput: input }, result: calculateApi570ValveFittings(input) };
  }],
  [hydroTestSpec, () => {
    const input = { designPressureMpa: between(-1, 20), allowableStressDesignMpa: maybe(0.85, between(50, 200)), allowableStressTestMpa: maybe(0.85, between(50, 250)), manualStressRatio: maybe(0.3, pick([1.2, 0, 7, 2.5])) };
    return { snapshot: { fields, engineInput: input }, result: calculateApi570HydroTest(input) };
  }],
  [flangeHydroTestSpec, () => {
    const input = { pressureRating38CMpa: maybe(0.9, between(0.5, 40)), pressureRating100FMpa: maybe(0.9, between(0.5, 40)), nominalPipeSizeMm: maybe(0.9, pick([12.7, 50.8, 76.2, 203.2, 304.8, 609.6])) };
    return { snapshot: { fields, engineInput: input }, result: calculateApi570FlangeHydroTest(input) };
  }],
  [pneumaticTestSpec, () => {
    const input = { pipingCode: pick(["asme-b31.3", "asme-b31.1", "manual-controlled"] as const), designPressureMpa: between(-1, 10), testFactor: pick([undefined, 1.2, 1.35, 1.5, 1.6, 1.1, 0]) };
    return { snapshot: { engineInput: input }, result: calculateApi570PneumaticTest(input) };
  }],
  [filletWeldSpec, () => {
    const input = { knownThroatMm: maybe(0.8, between(0, 12)), knownLegMm: maybe(0.8, between(0, 15)), pipeThicknessMm: maybe(0.8, between(0, 15)), hubThicknessMm: maybe(0.8, between(0, 20)), branchThicknessMm: maybe(0.8, between(0, 15)) };
    return { snapshot: { engineInput: input }, result: calculateApi570FilletWeld(input) };
  }],
  [tensionTestSpec, () => {
    const input = { turnedSpecimenRadiusMm: maybe(0.6, between(0, 8)), turnedSpecimenDiameterMm: maybe(0.6, between(0, 16)), reducedSpecimenWidthMm: maybe(0.7, between(0, 25)), reducedSpecimenThicknessMm: maybe(0.7, between(0, 12)), manualAreaMm2: maybe(0.3, between(0, 300)), areaSource: pick(["auto", "tsa", "rsa", "manual"] as const), testLoadKn: maybe(0.9, between(0, 150)), targetTensileStrengthMpa: maybe(0.8, between(0, 600)) };
    return { snapshot: { engineInput: input }, result: calculateApi570TensionTest(input) };
  }],
  [soilResistivitySpec, () => {
    const input = { pinSpacingM: pick([between(0.5, 10), 0]), resistanceOhm: pick([between(0.1, 500), 0]) };
    return { snapshot: { engineInput: input }, result: calculateApi570SoilResistivity(input) };
  }],
];

/** API 510: random entered text and units, engine called exactly as App.tsx calls it. */
function api510Engine(component: PressureVesselComponent, snapshot: Api510InputSnapshot) {
  const i = api510EngineInput(snapshot, AS_OF);
  const input = { insideDiameterMm: i.insideDiameterMm, designPressureMpa: i.designPressureMpa, allowableStressMpa: i.allowableStressMpa, jointEfficiency: i.jointEfficiency, originalThicknessMm: i.originalThicknessMm, previousThicknessMm: i.previousThicknessMm, actualThicknessMm: i.actualThicknessMm, yearsInService: i.yearsInService, yearsSincePreviousInspection: i.yearsSincePreviousInspection, nextInspectionYears: i.nextInspectionYears, ...(i.minimumThicknessMm === undefined ? {} : { minimumThicknessMm: i.minimumThicknessMm }) };
  if (component === "spherical") return calculateSphericalShell(input);
  if (component === "ellipsoidal") return calculateEllipsoidalHead(input);
  if (component === "torispherical") return calculateTorisphericalHead({ ...input, crownRadiusMm: i.crownRadiusMm });
  if (component === "hemispherical") return calculateHemisphericalHead({ ...input, sphericalRadiusMm: i.sphericalRadiusMm });
  if (component === "conical") return calculateConicalHead({ ...input, outsideDiameterMm: i.insideDiameterMm, halfApexAngleDeg: i.halfApexAngleDeg });
  if (component === "flat-circular") return calculateFlatCircularHead({ ...input, diameterOrShortSpanMm: i.diameterOrShortSpanMm, attachmentFactor: i.attachmentFactor });
  return calculateCylindricalShell(input);
}
for (const component of API510_COMPONENTS) {
  makers.push([API510_SPECS[component] as CalculatorExcelSpec, () => {
    const us = rand() < 0.5;
    const L = us ? "in" : "mm"; const k = us ? 1 / 25.4 : 1;
    const f = (v: number) => String(Number(v.toFixed(3)));
    const h = history();
    const manualMin = rand() < 0.15;
    const snapshot = {
      component, unitSystem: us ? "us-customary" : "metric",
      pressureUnit: pick(["MPa", "psi", "Bar", "kPa"]), diameterUnit: L, crownRadiusUnit: L, sphericalRadiusUnit: L, diameterOrShortSpanUnit: L,
      designTemperatureUnit: pick(["C", "F"]), allowableStressUnit: pick(["MPa", "psi"]), originalThicknessUnit: L, previousThicknessUnit: L, actualThicknessUnit: L, minimumThicknessUnit: L,
      pressure: "", diameter: f(between(300, 3000) * k), crownRadius: f(between(300, 3000) * k), sphericalRadius: f(between(150, 1500) * k),
      halfApexAngle: pick(["15", "30", "45", "60", "", "95"]), diameterOrShortSpan: f(between(100, 1200) * k), attachmentFactor: pick(["0.3", "0.17", "0.33", "", "0"]),
      efficiency: pick(["1", "0.85", "0.7", "", "1.1"]), designTemperature: String(between(20, 400, 0)), materialSpec: "SA-516", gradeKey: "SA-516|55|50",
      stressMode: rand() < 0.3 ? "auto" : "manual", manualStress: String(between(80, 200)),
      originalThickness: f(h.input.originalThicknessMm * k), previousThickness: f(h.input.previousThicknessMm * k), actualThickness: f(h.input.actualThicknessMm * k),
      minimumMode: manualMin ? "manual" : "auto", manualMinimumThickness: manualMin ? f(between(1, 10) * k) : "",
      ...h.snapshot, manualServiceYears: String(between(1, 30)), manualInspectionYears: String(between(1, 10)),
      nextInspectionYears: pick(["5", "10", "3", "", "3.5", "12", "0", "1"]),
    } as unknown as Api510InputSnapshot;
    const pressureValue = { MPa: between(0.2, 10), psi: between(30, 1500), Bar: between(2, 100), kPa: between(200, 10000) }[snapshot.pressureUnit as "MPa"];
    snapshot.pressure = String(pressureValue);
    if (snapshot.allowableStressUnit === "psi") snapshot.manualStress = String(between(12000, 29000, 0));
    return { snapshot, result: api510Engine(component, snapshot) };
  }]);
}

/** API 653: random engine inputs (the saved record keeps engineInput). */
const n653 = (low: number, high: number, blankChance = 0) => (rand() < blankChance ? Number.NaN : between(low, high));
const mode = () => pick(["auto", "manual"] as const);
makers.push(
  [shellCourseSpec as CalculatorExcelSpec, () => {
    const count = 1 + Math.floor(rand() * 6);
    const totalHeightM = between(5, 20);
    const input = {
      diameterM: pick([between(5, 80), 0]), totalHeightM, specificGravity: pick([between(0.6, 1.2, 3), 0]), jointEfficiency: pick([1, 0.85, 0.7, 1.1, 0]),
      yearsInService: between(0, 40), yearsSincePreviousInspection: between(0, 10),
      courses: Array.from({ length: count }, (_, i) => {
        const asBuilt = between(5, 30);
        const prev = Math.max(asBuilt - between(0, 3), 1);
        return {
          courseIndex: i + 1, courseHeightM: pick([between(1.5, 2.5), 2.44, 0]), materialId: pick(["A36", "A516-70", "A283-C", "Known", "A7-A9-A10-riveted", "G40.21 44W h"]),
          productStressMode: mode(), manualProductStressMpa: between(100, 250), hydroStressMode: mode(), manualHydroStressMpa: between(100, 260),
          asBuiltThicknessMm: asBuilt, previousThicknessMm: pick([prev, 0]), actualThicknessMm: Math.max(prev - between(-0.3, 3), 0.5),
        };
      }),
    };
    return { snapshot: { engineInput: input }, result: calculateApi653ShellAssessment(input) };
  }],
  [nozzleSpec as CalculatorExcelSpec, () => {
    const input = {
      material: pick(["carbon steel", "stainless steel", "1-1/4cr-1/2mo"] as const), operatingTemperatureC: pick([between(20, 600), 150]),
      pressureClass: pick(["150", "300", "600", "900", "1500", "2500"] as const), yearsInService: pick([between(1, 40), 0]), yearsSincePreviousInspection: pick([between(1, 10), 0]),
      nozzles: Array.from({ length: 1 + Math.floor(rand() * 4) }, (_, i) => {
        const org = between(3, 20);
        return {
          nozzleIndex: i + 1, detail: pick(["Inlet", "", "Drain"]), nominalPipeSizeIn: pick(["2", "1 1/2", "6", "24", "1/8", "5", ""]),
          minimumThicknessMode: mode(), manualMinimumThicknessMm: pick([between(1, 8), 0, -1]), pressureMinimumThicknessMm: pick([between(1, 10), 0]),
          originalThicknessMm: pick([org, 0]), previousThicknessMm: pick([org - between(0, 2), 0]), actualThicknessMm: pick([org - between(0, 5), 0]),
        };
      }),
    };
    return { snapshot: { engineInput: input }, result: calculateApi653NozzleAssessment(input) };
  }],
  [roofPlateSpec as CalculatorExcelSpec, () => {
    const org = between(3, 8);
    const input = { roofType: pick(["supported-cone", "self-supporting", "other"] as const), minimumThicknessBasis: pick(["api653-2.2mm-area-average", "manual-controlled"] as const), areaAverageConfirmed: rand() < 0.5, holesPresent: false,
      originalThicknessMm: org, previousThicknessMm: pick([org - between(0, 1), 0]), actualThicknessMm: pick([org - between(0, 4), org]), minimumThicknessMm: pick([between(1, 4), 0]),
      yearsInService: pick([between(1, 40), 0]), yearsSincePreviousInspection: pick([between(1, 10), 0]) };
    return { snapshot: { engineInput: input }, result: calculateApi653RoofPlate(input) };
  }],
  [bottomPlateSpec as CalculatorExcelSpec, () => {
    const org = between(5, 10);
    const input = { originalThicknessMm: org, previousThicknessMm: pick([org - between(0, 1), 0]), bottomRemainingThicknessMm: org - between(0, 4),
      previousInternalPittingDepthMm: n653(0, 1, 0.1), currentInternalPittingDepthMm: n653(0, 2.5, 0.1),
      minimumThicknessBasis: pick(["table-4.4-standard", "table-4.4-reduced", "manual-controlled"] as const), reducedMinimumCriteriaConfirmed: rand() < 0.5,
      manualMinimumThicknessMm: between(1, 3), projectionYears: n653(0, 15, 0.1),
      undersideCorrosionRateMode: mode(), manualUndersideCorrosionRateMmPerYear: n653(0, 0.3, 0.1), topSideCorrosionRateMode: mode(), manualTopSideCorrosionRateMmPerYear: pick([between(0, 0.2), 0]),
      lowerShellMinimumThicknessMm: n653(3, 12, 0.3), criticalZoneActualThicknessMm: n653(2, 8, 0.3), yearsInService: pick([between(1, 40), 0]), yearsSincePreviousInspection: pick([between(1, 10), 0]) };
    return { snapshot: { engineInput: input }, result: calculateApi653BottomPlate(input) };
  }],
  [annularPlateSpec as CalculatorExcelSpec, () => {
    const org = between(6, 14);
    const input = { diameterM: between(10, 90), liquidHeightM: between(5, 20), firstShellThicknessMm: between(8, 45), specificGravity: between(0.6, 1.3, 3), highSpecificGravityBasisConfirmed: rand() < 0.5,
      calculatedStressMode: mode(), manualCalculatedStressMpa: between(100, 250), minimumThicknessMode: mode(), manualMinimumThicknessMm: between(3, 8),
      originalThicknessMm: org, previousThicknessMm: org - between(0, 1), actualThicknessMm: org - between(0, 4), previousInternalPittingDepthMm: between(0, 1), currentInternalPittingDepthMm: between(0, 3),
      yearsInService: pick([between(1, 40), 0]), yearsSincePreviousInspection: pick([between(1, 10), 0]) };
    return { snapshot: { engineInput: input }, result: calculateApi653AnnularPlate(input) };
  }],
  [other432Spec as CalculatorExcelSpec, () => {
    const t = between(4, 20);
    const input = { diameterM: between(5, 90), leastThicknessMm: t, minimumRequiredThicknessMm: pick([between(3, 15), 0]), corrosionAllowanceMm: between(0, 3),
      profileThicknessesMm: rand() < 0.8 ? Array.from({ length: 5 }, () => between(t, t + 5)) : [t, t, t],
      deepestPitRemainingThicknessMm: rand() < 0.5 ? between(1, 10) : null, pitDimensionSumMm: rand() < 0.5 ? between(10, 80) : null,
      criticalLengthMode: mode(), manualCriticalLengthMm: between(100, 900), averageThicknessMode: mode(), manualAverageThicknessMm: between(4, 20),
      adjustedMinimumMode: mode(), manualAdjustedMinimumMm: between(3, 15), adjustedSixtyPercentMode: mode(), manualAdjustedSixtyPercentMm: between(2, 10) };
    return { snapshot: { engineInput: input }, result: calculateApi653Other432(input) };
  }],
);

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false; } else cell += ch; continue; }
    if (ch === '"') quoted = true; else if (ch === ",") { row.push(cell); cell = ""; } else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

let failures = 0; let checked = 0;
for (const [spec, make] of makers) {
  for (const system of ["metric", "us-customary"] as UnitSystem[]) {
    const entries: ExportEntry[] = Array.from({ length: CASES }, (_, index) => {
      const { snapshot, result } = make();
      return { equipment: `Item ${index}`, component: spec.id, date: new Date(Date.UTC(2026, 11, 4)), asOf: AS_OF, snapshot: { unitSystem: system, ...snapshot }, result };
    });
    const table = specTable(spec, entries, system, "Verification");
    table.formulaRows = entries.length; table.omitCachedResults = true; table.spareRows = 0;
    // Spread t act over readings A–D (minimum = saved t act).
    if (table.columns.some((column) => column.key === "rA")) {
      table.rows.forEach((row) => {
        const tact = row.tact as number;
        ["rA", "rB", "rC", "rD"].sort(() => rand() - 0.5).forEach((key, i) => { row[key] = i === 0 ? tact : rand() < 0.3 ? null : tact + between(0, 2); });
      });
    }
    const { excel, workbook } = await createWorkbook();
    addTableSheet(excel, workbook, table);
    const dir = mkdtempSync(join(tmpdir(), "xlsx-tools-"));
    const file = join(dir, "sheet.xlsx");
    writeFileSync(file, Buffer.from(await workbook.xlsx.writeBuffer()));
    execFileSync("soffice", ["--headless", "--calc", "--convert-to", "csv:Text - txt - csv (StarCalc):44,34,76,1,,1033,false,true,false,false,false", "--outdir", dir, file], { stdio: "ignore" });
    const rows = parseCsv(readFileSync(join(dir, "sheet.csv"), "utf8"));
    let specFailures = 0; let specChecked = 0;
    table.columns.forEach((column, columnIndex) => {
      if (!column.formula) return;
      table.rows.forEach((_, rowIndex) => {
        const expected = table.rows[rowIndex]![column.key];
        const actual = rows[FIRST_DATA_ROW - 1 + rowIndex]?.[columnIndex] ?? "";
        specChecked += 1;
        const bad = typeof expected === "number"
          ? !(Math.abs(Number(actual) - expected) <= 1e-7 * Math.max(1, Math.abs(expected)))
          : String(expected ?? "") !== actual;
        if (bad) { specFailures += 1; if (specFailures <= 8) console.log(`MISMATCH ${spec.id} ${system} row ${rowIndex} ${column.key}: excel=${actual} app=${expected}`); }
      });
    });
    console.log(`${spec.id.padEnd(26)} ${system.padEnd(13)} ${specChecked} cells, ${specFailures} mismatches`);
    failures += specFailures; checked += specChecked;
  }
}
console.log(`Checked ${checked} calculated cells: ${failures} mismatches.`);
process.exit(failures ? 1 : 0);

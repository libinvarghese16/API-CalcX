import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import { calculateApi570Piping } from "@api-calc-pro/calc-engine";
import type { Api570PipingInputSI } from "@api-calc-pro/calc-engine";
import { addTableSheet, columnLetter, createWorkbook, FIRST_DATA_ROW, HEADER_ROW, UNITS_ROW } from "../src/excel/excel-sheet.ts";
import { equationModeFor, pipingTable } from "../src/excel/api570-piping-excel.ts";
import type { PipingExportEntry } from "../src/excel/api570-piping-excel.ts";
import type { Api570PipingInputSnapshot } from "../src/local-data/models.ts";

const directory = dirname(fileURLToPath(import.meta.url));
const input: Api570PipingInputSI = {
  pipingCode: "b31.3", nominalPipeSizeIn: 12, designTemperatureC: 150, api574ThicknessBasis: "structural", outsideDiameterMm: 323.85,
  designPressureMpa: 2, allowableStressMpa: 138, longitudinalQualityFactor: 0.85, weldStrengthReductionFactor: 1, yCoefficient: 0.4,
  allowanceMm: 3, designFactor: 1, temperatureDeratingFactor: 1, hydrogenMaterialFactor: 1, hydrogenFactor: 1, originalThicknessMm: 18,
  previousThicknessMm: 16.5, actualThicknessMm: 15.8, yearsInService: 20, yearsSincePreviousInspection: 5, nextInspectionYears: 5,
};
const snapshot = {
  calculatorId: "piping", unitSystem: "metric", pipingCode: "b31.3", buildYear: "2006", buildMonth: "", previousInspectionMonth: "", previousInspectionYear: "2021",
  serviceYearsMode: "auto", inspectionYearsMode: "auto", manualServiceYears: "20", manualInspectionYears: "5", nominalPipeSizeIn: "12", api574ThicknessBasis: "structural",
  structuralMinimumMode: "auto", minimumMode: "auto", qualityFactor: "0.85", weldFactor: "1", yCoefficient: "0.4", designFactor: "1", temperatureFactor: "1",
  hydrogenMaterialFactor: "1", hydrogenFactor: "1", intervalYears: "5", fields: {} as Api570PipingInputSnapshot["fields"], engineInput: input,
} as Api570PipingInputSnapshot;
const entry = (title: string): PipingExportEntry => ({ equipment: "HRSG-1", component: title, date: new Date(Date.UTC(2026, 11, 4)), asOf: { year: 2026, month: 12 }, snapshot, result: calculateApi570Piping(input) });

async function roundTrip(entries: PipingExportEntry[], system: "metric" | "us-customary" = "metric") {
  const table = pipingTable(entries, system, entries.map(() => "A106 B"), "Test");
  const { excel, workbook } = await createWorkbook();
  addTableSheet(excel, workbook, table);
  const reread = new ExcelJS.Workbook();
  await reread.xlsx.load(await workbook.xlsx.writeBuffer() as ArrayBuffer);
  return { table, sheet: reread.worksheets[0]! };
}

test("first data row carries live formulas with the app's results; later rows carry values only", async () => {
  const { table, sheet } = await roundTrip([entry("Line 1"), entry("Line 2")]);
  const life = table.columns.findIndex((column) => column.key === "life") + 1;
  const first = sheet.getCell(FIRST_DATA_ROW, life).value as { formula: string; result: number };
  assert.match(first.formula, /^IF\(/);
  assert.ok(Math.abs(first.result - calculateApi570Piping(input).remainingLifeYears) < 1e-9);
  assert.equal(typeof sheet.getCell(FIRST_DATA_ROW + 1, life).value, "number");
  for (const [index, column] of table.columns.entries()) {
    const cell = sheet.getCell(FIRST_DATA_ROW, index + 1).value;
    if (column.group === "result") assert.ok(cell && typeof cell === "object" && "formula" in cell, `${column.key} has a formula`);
    else assert.ok(!(cell && typeof cell === "object" && "formula" in cell), `${column.key} is an input value`);
  }
});

test("sheet follows the sample layout: title, coloured two-row header with equations and units, frozen header", async () => {
  const { table, sheet } = await roundTrip([entry("Line 1")]);
  assert.equal(sheet.views[0]?.ySplit, UNITS_ROW);
  assert.match(String((sheet.getCell("A1").value as { richText: { text: string }[] }).richText[0]!.text), /API 570 PIPING/);
  const tpd = table.columns.findIndex((column) => column.key === "tpd") + 1;
  assert.match(String(sheet.getCell(HEADER_ROW, tpd).value), /Pressure design thickness\nP·D \/ \[2\(S·E·W \+ P·Y\)\]/);
  assert.equal(sheet.getCell(UNITS_ROW, tpd).value, "(mm)");
  const fills = (key: string) => ((sheet.getCell(HEADER_ROW, table.columns.findIndex((column) => column.key === key) + 1).fill as ExcelJS.FillPattern).fgColor?.argb);
  assert.equal(fills("sl"), "FFDBEAFE");
  assert.equal(fills("P"), "FFECD5E9");
  assert.equal(fills("life"), "FFCFEAF5");
  assert.equal(sheet.getCell(FIRST_DATA_ROW, 1).font?.size, 12);
  assert.equal(columnLetter(0), "A"); assert.equal(columnLetter(26), "AA");
});

test("US customary export labels inches/psi and converts the API 574 table and temperature limit", async () => {
  const { table, sheet } = await roundTrip([entry("Line 1")], "us-customary");
  const s574 = table.columns.find((column) => column.key === "s574")!;
  const formula = (sheet.getCell(FIRST_DATA_ROW, table.columns.indexOf(s574) + 1).value as { formula: string }).formula;
  assert.match(formula, /\/25\.4/);
  assert.match(formula, /-32\)\*5\/9<=205/);
  assert.equal(sheet.getCell(UNITS_ROW, table.columns.findIndex((column) => column.key === "P") + 1).value, "(psi)");
});

test("every piping code routes to the same equation family as the app", () => {
  assert.equal(equationModeFor("B31.6"), "B31.3");
  assert.equal(equationModeFor("B31.10"), "B31.3");
  assert.equal(equationModeFor("B31.11"), "B31.4");
  assert.equal(equationModeFor("B31.8S"), "B31.8");
  assert.equal(equationModeFor("B31.2"), "NONE");
  assert.equal(equationModeFor("B31.7"), "NONE");
});

test("the Piping calculator and project page offer the Excel download", () => {
  assert.match(readFileSync(resolve(directory, "../src/api570/Api570PipingCalculator.tsx"), "utf8"), /Download Excel/);
  assert.match(readFileSync(resolve(directory, "../src/projects/ProjectsPage.tsx"), "utf8"), /downloadProjectExcel/);
});

test("piping export takes t act as the minimum of readings A–D", async () => {
  const { readingColumns, tactFromReadingsColumn, displayUnits, readingValues } = await import("../src/excel/calc-helpers.ts");
  const u = displayUnits("metric");
  const columns = [...readingColumns(u), tactFromReadingsColumn(u, "0.00")];
  assert.deepEqual(columns.slice(0, 4).map((c) => [c.header, c.band]), [["A (0°)", "Readings"], ["B (90°)", "Readings"], ["C (180°)", "Readings"], ["D (270°)", "Readings"]]);
  const ref = (key: string) => `${key}9`;
  assert.equal(columns[4]!.formula!(ref), "MIN(rA9,rB9,rC9,rD9)");
  assert.deepEqual(readingValues(12.5), { cml: null, rA: 12.5, rB: null, rC: null, rD: null, tact: 12.5 });
});

test("every API 570 tool has an Excel definition, a download button and a project sheet", async () => {
  const { API570_TOOL_SPECS } = await import("../src/excel/api570-tools-excel.ts");
  const { API570_EXCEL_CALCULATOR_IDS } = await import("../src/excel/excel-calculators.ts");
  assert.deepEqual(["piping", ...API570_TOOL_SPECS.map((spec) => spec.id.replace("api570:", ""))], [...API570_EXCEL_CALCULATOR_IDS]);
  const directory = dirname(fileURLToPath(import.meta.url));
  for (const name of ["Tube", "Header", "PressureDesign", "ValveFittings", "HydroTest", "FlangeHydroTest", "PneumaticTest", "FilletWeld", "TensionTest", "SoilResistivity"]) {
    const source = readFileSync(resolve(directory, `../src/api570/Api570${name}Calculator.tsx`), "utf8");
    assert.match(source, /<ExcelDownloadButton spec="[a-zA-Z]+Spec"/, name);
  }
});

test("tool sheets: formulas on the first row only, readings A–D for Tube and Header only", async () => {
  const { API570_TOOL_SPECS, tubeSpec } = await import("../src/excel/api570-tools-excel.ts");
  const { specTable } = await import("../src/excel/calculator-spec.ts");
  const { addTableSheet, createWorkbook, FIRST_DATA_ROW } = await import("../src/excel/excel-sheet.ts");
  for (const spec of API570_TOOL_SPECS) {
    const keys = spec.columns("metric", undefined).map((column) => column.key);
    assert.equal(keys.includes("rA") && keys.includes("rD") && keys.includes("cml"), spec.id === "api570:tube" || spec.id === "api570:header", spec.id);
    assert.equal(new Set(keys).size, keys.length, `${spec.id} has duplicate column keys`);
  }
  const { calculateApi570Tube } = await import("@api-calc-pro/calc-engine");
  const input = { outsideDiameterMm: 50.8, designPressureMpa: 10, allowableStressMpa: 118, endCondition: "welded" as const, originalThicknessMm: 4, previousThicknessMm: 3.6, actualThicknessMm: 3.3, yearsInService: 12, yearsSincePreviousInspection: 4, nextInspectionYears: 5 };
  const entry = { equipment: "HRSG", component: "Tube", date: new Date(), asOf: { year: 2026, month: 12 }, snapshot: { unitSystem: "metric", fields: {}, engineInput: input, serviceYearsMode: "manual", inspectionYearsMode: "manual" }, result: calculateApi570Tube(input) };
  const table = specTable(tubeSpec as never, [entry, entry] as never, "metric", "Test");
  const { excel, workbook } = await createWorkbook();
  const sheet = addTableSheet(excel, workbook, table);
  const tactColumn = table.columns.findIndex((column) => column.key === "tact") + 1;
  assert.match(String((sheet.getCell(FIRST_DATA_ROW, tactColumn).value as { formula: string }).formula), /^MIN\(/);
  assert.equal(sheet.getCell(FIRST_DATA_ROW + 1, tactColumn).value, 3.3);
});

test("API 510 export rebuilds the engine input from the saved text and units", async () => {
  const { api510EngineInput, API510_SPECS, API510_COMPONENTS } = await import("../src/excel/api510-excel.ts");
  const snapshot = {
    component: "cylindrical", unitSystem: "metric", pressureUnit: "psi", diameterUnit: "in", actualThicknessUnit: "mm",
    pressure: "150", diameter: "60", crownRadius: "", sphericalRadius: "", halfApexAngle: "", diameterOrShortSpan: "", attachmentFactor: "",
    efficiency: "0.85", designTemperature: "150", materialSpec: "SA-516", gradeKey: "", stressMode: "manual", manualStress: "138",
    originalThickness: "18", previousThickness: "16.5", actualThickness: "15.8", buildYear: "2006", serviceYearsMode: "auto", manualServiceYears: "",
    previousInspectionYear: "2021", inspectionYearsMode: "manual", manualInspectionYears: "4.5", nextInspectionYears: "5",
  } as never;
  const input = api510EngineInput(snapshot, { year: 2026, month: 12 });
  assert.ok(Math.abs(input.designPressureMpa - 150 * 0.0068947572931783) < 1e-9);
  assert.ok(Math.abs(input.insideDiameterMm - 1524) < 1e-9);
  assert.equal(input.allowableStressMpa, 138);
  assert.equal(input.yearsInService, 20);
  assert.equal(input.yearsSincePreviousInspection, 4.5);
  assert.equal(input.minimumThicknessMm, undefined);
  for (const component of API510_COMPONENTS) {
    const keys = API510_SPECS[component].columns("metric", undefined).map((column) => column.key);
    assert.ok(keys.includes("cml") && keys.includes("rA") && keys.includes("tact"), component);
  }
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../src/App.tsx"), "utf8");
  assert.match(app, /<ExcelDownloadButton spec=\{`api510:\$\{component\}`\}/);
});

test("API 653 sheets: one row per shell course / nozzle, readings only where they apply", async () => {
  const { API653_SPECS } = await import("../src/excel/api653-excel.ts");
  const { specTable } = await import("../src/excel/calculator-spec.ts");
  const { calculateApi653ShellAssessment } = await import("@api-calc-pro/calc-engine");
  const withReadings = ["shell-course", "nozzle", "roof-plate"];
  for (const [id, spec] of Object.entries(API653_SPECS)) {
    const keys = spec.columns("metric", undefined).map((column) => column.key);
    assert.equal(keys.includes("rA"), withReadings.includes(id), id);
    assert.equal(new Set(keys).size, keys.length, `${id} has duplicate column keys`);
  }
  const course = (i: number, t: number) => ({ courseIndex: i, courseHeightM: 2.4, materialId: "A36", productStressMode: "auto" as const, manualProductStressMpa: 0, hydroStressMode: "auto" as const, manualHydroStressMpa: 0, asBuiltThicknessMm: 12, previousThicknessMm: 11.5, actualThicknessMm: t });
  const input = { diameterM: 30, totalHeightM: 12, specificGravity: 0.9, jointEfficiency: 1, yearsInService: 20, yearsSincePreviousInspection: 5, courses: [course(1, 11), course(2, 10), course(3, 8)] };
  const entry = { equipment: "T-101", component: "Shell", date: new Date(), asOf: { year: 2026, month: 12 }, snapshot: { engineInput: input }, result: calculateApi653ShellAssessment(input) };
  const table = specTable(API653_SPECS["shell-course"] as never, [entry, entry] as never, "metric", "Test");
  assert.equal(table.rows.length, 6);
  assert.deepEqual(table.rows.map((row) => row.sl), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(table.rows.slice(0, 3).map((row) => row.below), [0, 2.4, 4.8]);
  for (const name of ["ShellCourse", "Nozzle", "RoofPlate", "BottomPlate", "Other432"]) {
    const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), `../src/api653/Api653${name}Calculator.tsx`), "utf8");
    assert.match(source, /<ExcelDownloadButton spec=/, name);
  }
});

/**
 * Proves the Excel export formulas reproduce the calculation engine.
 * Builds random calculations across every code and both unit systems, writes them
 * to a workbook WITHOUT cached results (every row a formula row), recalculates it
 * with LibreOffice, and compares every calculated cell with the engine result.
 *
 * Usage: node tools/verify-excel-formulas.ts [cases]   (needs `soffice` on PATH)
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { calculateApi570Piping, convertSIToUnit, convertUnitToSI, defaultUnitForSystem, deriveYearsInService, deriveYearsSincePreviousInspection } from "@api-calc-pro/calc-engine";
import type { Api570PipingCode, Api570PipingInputSI, UnitSystem } from "@api-calc-pro/calc-engine";
import { addTableSheet, createWorkbook, FIRST_DATA_ROW } from "../src/excel/excel-sheet.ts";
import { pipingTable } from "../src/excel/api570-piping-excel.ts";
import type { PipingExportEntry } from "../src/excel/api570-piping-excel.ts";
import type { Api570PipingInputSnapshot } from "../src/local-data/models.ts";

const CASES = Number(process.argv[2] ?? 400);
let seed = 20261204;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T,>(values: readonly T[]): T => values[Math.floor(rand() * values.length)]!;
const between = (low: number, high: number, digits = 2) => Number((low + rand() * (high - low)).toFixed(digits));
const numberFrom = (value: string, fallback = 0) => { if (!value.trim()) return fallback; const n = Number(value); return Number.isFinite(n) ? n : fallback; };

const CODES: Api570PipingCode[] = ["b31.1", "b31.3", "b31.4", "b31.5", "b31.8", "b31.9", "b31.12-ip", "b31.12-pl", "b31.2", "b31.6", "b31.7", "b31.8s", "b31.10", "b31.11"];
const NPS = ["0.5", "0.75", "1", "1.5", "2", "3", "4", "6", "8", "12", "18", "20", "24", "30", "2.5"];
const AS_OF = { year: 2026, month: 12 };

function makeCase(index: number, system: UnitSystem): PipingExportEntry {
  const code = CODES[index % CODES.length]!;
  const length = (mm: number) => String(Number(convertSIToUnit(mm, "length", defaultUnitForSystem("length", system)).toFixed(6)));
  const pressureText = (mpa: number) => String(Number(convertSIToUnit(mpa, "pressure", defaultUnitForSystem("pressure", system)).toFixed(6)));
  const temperatureText = String(Number(convertSIToUnit(between(-30, 450, 1), "temperature", defaultUnitForSystem("temperature", system)).toFixed(2)));
  const unitOf = (quantity: "length" | "pressure" | "temperature") => defaultUnitForSystem(quantity, system);
  const torg = between(4, 25);
  const tprev = Math.max(torg - between(0, 3), 0.5);
  const tact = rand() < 0.1 ? tprev + 0.4 : Math.max(tprev - between(0, 3), 0.3);
  const fields = {
    designPressure: { value: rand() < 0.03 ? "" : pressureText(between(0.2, 15)), unit: unitOf("pressure"), quantity: "pressure" },
    outsideDiameter: { value: length(between(20, 1100)), unit: unitOf("length"), quantity: "length" },
    designTemperature: { value: rand() < 0.05 ? "" : temperatureText, unit: unitOf("temperature"), quantity: "temperature" },
    allowableStress: { value: pressureText(between(60, 260)), unit: unitOf("pressure"), quantity: "pressure" },
    allowance: { value: rand() < 0.15 ? "" : length(pick([0, 1, 1.5, 3, 6])), unit: unitOf("length"), quantity: "length" },
    originalThickness: { value: length(torg), unit: unitOf("length"), quantity: "length" },
    previousThickness: { value: rand() < 0.05 ? "" : length(tprev), unit: unitOf("length"), quantity: "length" },
    actualThickness: { value: length(tact), unit: unitOf("length"), quantity: "length" },
    structuralMinimum: { value: rand() < 0.25 ? length(between(1, 6)) : "", unit: unitOf("length"), quantity: "length" },
    manualMinimum: { value: rand() < 0.15 ? length(between(2, 10)) : "", unit: unitOf("length"), quantity: "length" },
  } as Api570PipingInputSnapshot["fields"];
  const si = (id: keyof typeof fields) => convertUnitToSI(numberFrom(fields[id].value), fields[id].quantity, fields[id].unit);
  const buildYear = String(Math.floor(between(1985, 2026, 0)));
  const buildMonth = rand() < 0.5 ? String(Math.floor(between(1, 12, 0))) : "";
  const previousYear = String(Math.min(Number(buildYear) + Math.floor(between(0, 20, 0)), 2026));
  const previousMonth = rand() < 0.5 ? String(Math.floor(between(1, 12, 0))) : "";
  const serviceYearsMode = rand() < 0.15 ? "manual" : "auto";
  const inspectionYearsMode = rand() < 0.15 ? "manual" : "auto";
  const manualServiceYears = String(between(1, 30));
  const manualInspectionYears = String(between(1, 10));
  const service = deriveYearsInService(numberFrom(buildYear), AS_OF.year, buildMonth ? Number(buildMonth) : undefined, AS_OF.month);
  const inspection = deriveYearsSincePreviousInspection(numberFrom(previousYear), numberFrom(buildYear), AS_OF.year, { buildMonth: buildMonth ? Number(buildMonth) : undefined, previousInspectionMonth: previousMonth ? Number(previousMonth) : undefined, asOfMonth: AS_OF.month });
  const strings = {
    qualityFactor: pick(["1", "0.85", "0.8", "0.6", "", "0"]),
    weldFactor: pick(["1", "0.9", "", "0", "0.75"]),
    yCoefficient: pick(["0.4", "0.5", "0.7", "", "-0.1"]),
    designFactor: pick(["1", "0.72", "0.5", "", "0"]),
    temperatureFactor: pick(["1", "0.967", ""]),
    hydrogenMaterialFactor: pick(["1", "0.9", ""]),
    hydrogenFactor: pick(["1", "0.95", ""]),
    intervalYears: pick(["5", "10", "3", "", "3.5", "25", "0", "1", "20"]),
    nominalPipeSizeIn: pick(NPS),
  };
  const api574ThicknessBasis = rand() < 0.4 ? "alert" as const : "structural" as const;
  const minimumMode = fields.manualMinimum.value ? "manual" as const : "auto" as const;
  const structuralMinimumMode = fields.structuralMinimum.value ? "manual" as const : "auto" as const;
  const baseInput: Api570PipingInputSI = {
    pipingCode: code,
    nominalPipeSizeIn: numberFrom(strings.nominalPipeSizeIn),
    designTemperatureC: si("designTemperature"),
    api574ThicknessBasis,
    outsideDiameterMm: si("outsideDiameter"),
    designPressureMpa: si("designPressure"),
    allowableStressMpa: si("allowableStress"),
    longitudinalQualityFactor: numberFrom(strings.qualityFactor),
    weldStrengthReductionFactor: numberFrom(strings.weldFactor, 1),
    yCoefficient: numberFrom(strings.yCoefficient),
    allowanceMm: si("allowance"),
    designFactor: numberFrom(strings.designFactor, 1),
    temperatureDeratingFactor: numberFrom(strings.temperatureFactor, 1),
    hydrogenMaterialFactor: numberFrom(strings.hydrogenMaterialFactor, 1),
    hydrogenFactor: numberFrom(strings.hydrogenFactor, 1),
    originalThicknessMm: si("originalThickness"),
    previousThicknessMm: si("previousThickness"),
    actualThicknessMm: si("actualThickness"),
    structuralMinimumThicknessMm: structuralMinimumMode === "manual" ? si("structuralMinimum") : undefined,
    yearsInService: serviceYearsMode === "auto" ? service.yearsInService ?? 0 : numberFrom(manualServiceYears),
    yearsSincePreviousInspection: inspectionYearsMode === "auto" ? inspection.yearsSincePreviousInspection ?? 0 : numberFrom(manualInspectionYears),
    nextInspectionYears: numberFrom(strings.intervalYears, 5),
  };
  const engineInput = minimumMode === "manual" ? { ...baseInput, minimumThicknessMm: si("manualMinimum") } : baseInput;
  const snapshot: Api570PipingInputSnapshot = {
    calculatorId: "piping", unitSystem: system, fields, pipingCode: code, buildYear, buildMonth, previousInspectionMonth: previousMonth,
    previousInspectionYear: previousYear, serviceYearsMode, inspectionYearsMode, manualServiceYears, manualInspectionYears,
    nominalPipeSizeIn: strings.nominalPipeSizeIn, api574ThicknessBasis, structuralMinimumMode, minimumMode,
    qualityFactor: strings.qualityFactor, weldFactor: strings.weldFactor, yCoefficient: strings.yCoefficient, designFactor: strings.designFactor,
    temperatureFactor: strings.temperatureFactor, hydrogenMaterialFactor: strings.hydrogenMaterialFactor, hydrogenFactor: strings.hydrogenFactor,
    intervalYears: strings.intervalYears, engineInput,
  };
  return { equipment: `Line ${index}`, component: code, date: new Date(Date.UTC(2026, 11, 4)), asOf: AS_OF, snapshot, result: calculateApi570Piping(engineInput) };
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false; else cell += ch; continue; }
    if (ch === '"') quoted = true; else if (ch === ",") { row.push(cell); cell = ""; } else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

let failures = 0; let checked = 0;
for (const system of ["metric", "us-customary"] as const) {
  const entries = Array.from({ length: CASES }, (_, index) => makeCase(index, system));
  const table = pipingTable(entries, system, entries.map(() => "Test material"), "Verification");
  table.formulaRows = entries.length; table.omitCachedResults = true; table.spareRows = 0;
  // Spread each case over readings A–D: the saved t act is the minimum, other readings
  // are higher or blank, so the MIN formula must recover it.
  table.rows.forEach((row) => {
    const tact = row.tact as number;
    const slots = ["rA", "rB", "rC", "rD"].sort(() => rand() - 0.5);
    slots.forEach((key, i) => { row[key] = i === 0 ? tact : rand() < 0.3 ? null : tact + between(0, 2); });
  });
  const { excel, workbook } = await createWorkbook();
  addTableSheet(excel, workbook, table);
  const dir = mkdtempSync(join(tmpdir(), "xlsx-verify-"));
  const file = join(dir, "piping.xlsx");
  writeFileSync(file, Buffer.from(await workbook.xlsx.writeBuffer()));
  execFileSync("soffice", ["--headless", "--calc", "--convert-to", "csv:Text - txt - csv (StarCalc):44,34,76,1,,1033,false,true,false,false,false", "--outdir", dir, file], { stdio: "ignore" });
  const rows = parseCsv(readFileSync(join(dir, "piping.csv"), "utf8"));
  table.columns.forEach((column, columnIndex) => {
    if (!column.formula) return;
    entries.forEach((_, rowIndex) => {
      const expected = table.rows[rowIndex]![column.key];
      const actual = rows[FIRST_DATA_ROW - 1 + rowIndex]?.[columnIndex] ?? "";
      checked += 1;
      if (typeof expected === "number") {
        const value = Number(actual);
        const tolerance = 1e-7 * Math.max(1, Math.abs(expected));
        if (!(Math.abs(value - expected) <= tolerance)) { failures += 1; if (failures <= 25) console.log(`MISMATCH ${system} row ${rowIndex} ${column.key} [${entries[rowIndex]!.snapshot.pipingCode}]: excel=${actual} app=${expected}`); }
      } else if (String(expected ?? "") !== actual) {
        failures += 1; if (failures <= 25) console.log(`MISMATCH ${system} row ${rowIndex} ${column.key}: excel="${actual}" app="${expected}"`);
      }
    });
  });
}
console.log(`Checked ${checked} calculated cells: ${failures} mismatches.`);
process.exit(failures ? 1 : 0);

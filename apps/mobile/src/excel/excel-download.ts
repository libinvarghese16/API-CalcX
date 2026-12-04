/** Builds calculator Excel workbooks and hands them to the browser as a download. */
import { listApi570PipingMaterialGrades } from "@api-calc-pro/calc-engine";
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import type { Api510InputSnapshot, Api510ResultSnapshot, Api570PipingInputSnapshot } from "../local-data/models.ts";
import { addTableSheet, createWorkbook } from "./excel-sheet.ts";
import { pipingTable } from "./api570-piping-excel.ts";
import type { PipingExportEntry } from "./api570-piping-excel.ts";
import { specTable } from "./calculator-spec.ts";
import type { CalculatorExcelSpec } from "./calculator-spec.ts";
import type { ExportEntry } from "./calc-helpers.ts";
import { API570_TOOL_SPECS } from "./api570-tools-excel.ts";
import { API510_COMPONENTS, API510_SPECS } from "./api510-excel.ts";
export { API510_SPECS };
import { API653_SPECS } from "./api653-excel.ts";
export { API653_SPECS };
export { API570_TOOL_SPECS, filletWeldSpec, flangeHydroTestSpec, headerSpec, hydroTestSpec, pneumaticTestSpec, pressureDesignSpec, soilResistivitySpec, tensionTestSpec, tubeSpec, valveFittingsSpec } from "./api570-tools-excel.ts";

export function pipingMaterialLabel(snapshot: Api570PipingInputSnapshot): string {
  if (snapshot.stressMode === "manual") return "Manual allowable stress";
  const spec = snapshot.materialSpec ?? "";
  const grade = listApi570PipingMaterialGrades(spec).find((option) => option.key === snapshot.gradeKey);
  return [spec, grade?.label].filter(Boolean).join(" ");
}

/** Letters, digits, spaces and . _ - only. */
export function safeFileName(name: string): string {
  return name.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "ApicalCX export";
}

async function saveWorkbook(buffer: ArrayBuffer, fileName: string): Promise<void> {
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(fileName)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** One live calculation or a project's saved Piping calculations (first row formulas, the rest values). */
export async function downloadPipingExcel(entries: PipingExportEntry[], system: UnitSystem, scopeLabel: string, fileName: string): Promise<void> {
  if (!entries.length) throw new Error("There is no API 570 Piping calculation to export.");
  const { excel, workbook } = await createWorkbook();
  addTableSheet(excel, workbook, pipingTable(entries, system, entries.map((entry) => pipingMaterialLabel(entry.snapshot)), scopeLabel));
  await saveWorkbook(await workbook.xlsx.writeBuffer() as ArrayBuffer, fileName);
}

/** Any calculator with an Excel definition (first row formulas, the rest values). */
export async function downloadSpecExcel<S, R>(spec: CalculatorExcelSpec<S, R>, entries: ExportEntry<S, R>[], system: UnitSystem, scopeLabel: string, fileName: string): Promise<void> {
  if (!entries.length) throw new Error("There is no calculation to export.");
  const { excel, workbook } = await createWorkbook();
  addTableSheet(excel, workbook, specTable(spec, entries, system, scopeLabel));
  await saveWorkbook(await workbook.xlsx.writeBuffer() as ArrayBuffer, fileName);
}

export interface SavedApi510ForExcel { equipment: string; title: string; updatedAt: string; inputs: Api510InputSnapshot; result: Api510ResultSnapshot }

export interface SavedRecordForExcel { calculatorId: string; assetTag?: string; assetName?: string; title: string; updatedAt: string; inputs: unknown; result: unknown }

/**
 * A project's saved API 570, API 510 and API 653 calculations: one sheet per calculator type, newest first.
 * Each sheet's first row holds live formulas; the rest are saved results.
 */
export async function downloadProjectExcel(records: SavedRecordForExcel[], api510Records: SavedApi510ForExcel[], projectName: string, api653Records: SavedRecordForExcel[] = []): Promise<void> {
  const { excel, workbook } = await createWorkbook();
  const scope = `Project: ${projectName}`;
  const entriesFor = (calculatorId: string) => records
    .filter((record) => record.calculatorId === calculatorId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map((record) => {
      const saved = new Date(record.updatedAt);
      return {
        equipment: [record.assetTag, record.assetName].filter(Boolean).join(" · "),
        component: record.title,
        date: saved,
        asOf: { year: saved.getFullYear(), month: saved.getMonth() + 1 },
        snapshot: record.inputs,
        result: record.result,
      };
    });
  const systemOf = (entries: { snapshot: unknown }[]): UnitSystem => (entries[0]?.snapshot as { unitSystem?: UnitSystem } | undefined)?.unitSystem ?? "metric";
  let sheets = 0;
  const piping = entriesFor("piping") as PipingExportEntry[];
  if (piping.length) {
    addTableSheet(excel, workbook, pipingTable(piping, systemOf(piping), piping.map((entry) => pipingMaterialLabel(entry.snapshot)), scope));
    sheets += 1;
  }
  for (const spec of API570_TOOL_SPECS) {
    const entries = entriesFor(spec.id.replace("api570:", "")) as ExportEntry<never, never>[];
    if (!entries.length) continue;
    addTableSheet(excel, workbook, specTable(spec as CalculatorExcelSpec<never, never>, entries, systemOf(entries), scope));
    sheets += 1;
  }
  for (const component of API510_COMPONENTS) {
    const entries = api510Records
      .filter((record) => record.inputs.component === component)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map((record) => {
        const saved = new Date(record.updatedAt);
        return { equipment: record.equipment, component: record.title, date: saved, asOf: { year: saved.getFullYear(), month: saved.getMonth() + 1 }, snapshot: record.inputs, result: record.result };
      });
    if (!entries.length) continue;
    addTableSheet(excel, workbook, specTable(API510_SPECS[component], entries, entries[0]!.snapshot.unitSystem ?? "metric", scope));
    sheets += 1;
  }
  for (const [calculatorId, spec] of Object.entries(API653_SPECS)) {
    const entries = api653Records
      .filter((record) => record.calculatorId === calculatorId)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map((record) => {
        const saved = new Date(record.updatedAt);
        return { equipment: [record.assetTag, record.assetName].filter(Boolean).join(" · "), component: record.title, date: saved, asOf: { year: saved.getFullYear(), month: saved.getMonth() + 1 }, snapshot: record.inputs, result: record.result };
      }) as ExportEntry<never, never>[];
    if (!entries.length) continue;
    addTableSheet(excel, workbook, specTable(spec as CalculatorExcelSpec<never, never>, entries, systemOf(entries), scope));
    sheets += 1;
  }
  if (!sheets) throw new Error("This project has no calculations to export.");
  await saveWorkbook(await workbook.xlsx.writeBuffer() as ArrayBuffer, `ApicalCX ${projectName} calculations`);
}

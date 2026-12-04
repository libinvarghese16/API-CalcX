/** Builds calculator Excel workbooks and hands them to the browser as a download. */
import { listApi570PipingMaterialGrades } from "@api-calc-pro/calc-engine";
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import type { Api570PipingInputSnapshot } from "../local-data/models.ts";
import { addTableSheet, createWorkbook } from "./excel-sheet.ts";
import { pipingTable } from "./api570-piping-excel.ts";
import type { PipingExportEntry } from "./api570-piping-excel.ts";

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

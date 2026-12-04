/** Common shape of every calculator's Excel export. */
import type { UnitSystem } from "@api-calc-pro/calc-engine";
import type { CellValue, ConditionalRule, ExcelColumn, ExcelTable } from "./excel-sheet.ts";
import type { ExportEntry } from "./calc-helpers.ts";

export interface CalculatorExcelSpec<S = any, R = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  /** e.g. "api570:tube" — matches the saved record's standard + calculatorId. */
  id: string;
  sheetName: string;
  title: string;
  /** The first entry decides any equation text that depends on a chosen option. */
  columns: (system: UnitSystem, first: ExportEntry<S, R> | undefined) => ExcelColumn[];
  row: (entry: ExportEntry<S, R>, index: number, system: UnitSystem) => Record<string, CellValue>;
  /** For records holding several items (shell courses, nozzles): one sheet row per item. Overrides row. */
  rows?: (entry: ExportEntry<S, R>, system: UnitSystem) => Record<string, CellValue>[];
  conditional?: ConditionalRule[];
}

export function specTable<S, R>(spec: CalculatorExcelSpec<S, R>, entries: ExportEntry<S, R>[], system: UnitSystem, scopeLabel: string): ExcelTable {
  const units = system === "us-customary" ? "US customary" : "SI";
  return {
    sheetName: spec.sheetName,
    title: spec.title,
    subtitle: `${scopeLabel} · Units: ${units} · Row 1 holds live formulas (copy it down for more lines); rows below it are saved results · ApicalCX`,
    columns: spec.columns(system, entries[0]),
    rows: spec.rows
      ? entries.flatMap((entry) => spec.rows!(entry, system)).map((row, index) => ({ ...row, sl: index + 1 }))
      : entries.map((entry, index) => spec.row(entry, index, system)),
    conditional: spec.conditional,
    spareRows: 20,
  };
}

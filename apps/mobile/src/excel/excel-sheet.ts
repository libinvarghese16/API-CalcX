/**
 * Shared Excel table builder for calculator exports, styled after the approved
 * sample table: title row, two-row coloured header (name + equation, then units),
 * medium borders, Calibri 12 centred data rows, frozen header, A3 landscape.
 *
 * Row 1 of the data (sheet row 4) carries live Excel formulas for every
 * calculated column so it can be copied down; any further rows carry values only.
 * The builder is pure (no browser APIs) so it also runs in tests.
 */
import type ExcelJSNamespace from "exceljs";

type ExcelJS = typeof ExcelJSNamespace;
type Worksheet = ExcelJSNamespace.Worksheet;
type Cell = ExcelJSNamespace.Cell;

export type ColumnGroup = "id" | "input" | "result";
export type CellValue = string | number | null;

export interface ExcelColumn {
  key: string;
  /** Column title (first header row). */
  header: string;
  /** Equation shown under the title for calculated columns, e.g. "P·D / [2(SEW + PY)]". */
  equation?: string;
  /** Units row text, e.g. "mm"; blank for unitless values. */
  unit?: string;
  group: ColumnGroup;
  width?: number;
  /** Excel number format, e.g. "0.00". */
  numFmt?: string;
  /** For calculated columns: Excel formula for the given sheet row (no leading "="). */
  formula?: (ref: (key: string) => string) => string;
  /** Allowed values shown as an in-cell dropdown on the formula row and the rows below it. */
  options?: readonly string[];
  /**
   * Shared heading for consecutive columns (e.g. "Readings"): merged across them on the
   * first header row, with each column's own header (e.g. "A (0°)") on the second row.
   */
  band?: string;
}

export interface ConditionalRule {
  /** Column the rule colours. */
  key: string;
  /** Excel expression for the first data row; use ref() for cell references. */
  expression: (ref: (key: string) => string) => string;
  /** Font colour, ARGB. */
  color: string;
}

export interface ExcelTable {
  sheetName: string;
  title: string;
  subtitle: string;
  columns: ExcelColumn[];
  /** Data rows: values for every column key (inputs, and the app's results for calculated columns). */
  rows: Record<string, CellValue>[];
  conditional?: ConditionalRule[];
  /** Extra empty rows prepared with borders and dropdowns below the data, for copying formulas down. */
  spareRows?: number;
  /** Verification only: how many data rows get formulas (default 1) and whether to omit cached results. */
  formulaRows?: number;
  omitCachedResults?: boolean;
}

// Sample palette and fonts.
const FONT = "Calibri";
const TITLE_COLOR = "FF002060";
const HEADER_TEXT = "FF1F2937";
const FILLS: Record<ColumnGroup, string> = {
  id: "FFDBEAFE", // identification columns (sample A–H)
  input: "FFECD5E9", // input columns (sample theme accent 5, tint 80%)
  result: "FFCFEAF5", // calculated columns (sample V–AC)
};
const FORMULA_ROW_FILL = "FFFFFBEB"; // marks the live-formula row
export const HEADER_ROW = 2;
export const UNITS_ROW = 3;
export const FIRST_DATA_ROW = 4;

const medium = { style: "medium" as const, color: { argb: "FF1F2937" } };
const thin = { style: "thin" as const, color: { argb: "FF1F2937" } };

export function columnLetter(index: number): string {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

/** Cell reference helper for one sheet row: ref("P") → "F4". */
export function refsForRow(columns: ExcelColumn[], row: number): (key: string) => string {
  const positions = new Map(columns.map((column, index) => [column.key, columnLetter(index)]));
  return (key: string) => {
    const letter = positions.get(key);
    if (!letter) throw new Error(`Unknown Excel column key: ${key}`);
    return `${letter}${row}`;
  };
}

export function addTableSheet(excel: ExcelJS, workbook: ExcelJSNamespace.Workbook, table: ExcelTable): Worksheet {
  const sheet = workbook.addWorksheet(table.sheetName.slice(0, 31), {
    views: [{ state: "frozen", xSplit: 0, ySplit: UNITS_ROW, showGridLines: false, zoomScale: 85 }],
    pageSetup: { orientation: "landscape", paperSize: 8 as ExcelJSNamespace.PaperSize, fitToPage: true, fitToWidth: 2, fitToHeight: 0 },
  });
  void excel;
  const { columns } = table;
  columns.forEach((column, index) => {
    sheet.getColumn(index + 1).width = column.width ?? (column.group === "id" ? 16 : 14);
  });

  // Title (sample A1: Calibri 18 bold, dark blue, wrapped).
  const lastTitleColumn = columnLetter(Math.max(columns.length, 8) - 1);
  sheet.mergeCells(`A1:${lastTitleColumn}1`);
  const title = sheet.getCell("A1");
  title.value = {
    richText: [
      { text: `${table.title}\n`, font: { name: FONT, size: 18, bold: true, color: { argb: TITLE_COLOR } } },
      { text: table.subtitle, font: { name: FONT, size: 11, color: { argb: "FF475569" } } },
    ],
  };
  title.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
  sheet.getRow(1).height = 57.75;

  // Header rows: name (+ equation) and units.
  sheet.getRow(HEADER_ROW).height = 66;
  sheet.getRow(UNITS_ROW).height = 18;
  columns.forEach((column, index) => {
    const fill = { type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: FILLS[column.group] } };
    const header = sheet.getCell(HEADER_ROW, index + 1);
    header.value = column.equation ? `${column.header}\n${column.equation}` : column.header;
    header.font = { name: FONT, size: 11, bold: true, color: { argb: HEADER_TEXT } };
    header.fill = fill;
    header.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    header.border = { top: medium, left: medium, right: medium, bottom: thin };
    const unit = sheet.getCell(UNITS_ROW, index + 1);
    unit.value = column.band ? column.header : column.unit ? `(${column.unit})` : "";
    unit.font = { name: FONT, size: 11, color: { argb: HEADER_TEXT } };
    unit.fill = fill;
    unit.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    unit.border = { top: thin, left: medium, right: medium, bottom: medium };
  });

  // Banded columns: one merged heading over the group, sub-labels on the units row.
  for (let start = 0; start < columns.length; ) {
    const first = columns[start]!;
    const band = first.band;
    let end = start;
    while (band && end + 1 < columns.length && columns[end + 1]!.band === band) end += 1;
    if (band) {
      const unitText = first.unit ? ` (${first.unit})` : "";
      if (end > start) sheet.mergeCells(HEADER_ROW, start + 1, HEADER_ROW, end + 1);
      sheet.getCell(HEADER_ROW, start + 1).value = `${band}${unitText}`;
    }
    start = end + 1;
  }

  const styleDataCell = (cell: Cell, column: ExcelColumn, formulaRow: boolean) => {
    cell.font = { name: FONT, size: 12, color: { argb: HEADER_TEXT } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = { top: medium, left: medium, right: medium, bottom: medium };
    if (column.numFmt) cell.numFmt = column.numFmt;
    if (formulaRow && column.group === "result") cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: FORMULA_ROW_FILL } };
  };

  table.rows.forEach((values, rowIndex) => {
    const rowNumber = FIRST_DATA_ROW + rowIndex;
    const ref = refsForRow(columns, rowNumber);
    const formulaRow = rowIndex < (table.formulaRows ?? 1);
    sheet.getRow(rowNumber).height = 24;
    columns.forEach((column, index) => {
      const cell = sheet.getCell(rowNumber, index + 1);
      const value = values[column.key] ?? null;
      if (formulaRow && column.formula) {
        cell.value = (table.omitCachedResults ? { formula: column.formula(ref) } : { formula: column.formula(ref), result: value ?? undefined }) as ExcelJSNamespace.CellFormulaValue;
      } else {
        cell.value = value;
      }
      styleDataCell(cell, column, formulaRow);
    });
  });

  // Prepared rows for copying the formula row down (borders + dropdowns only).
  const spare = table.spareRows ?? 0;
  const lastRow = FIRST_DATA_ROW + table.rows.length - 1 + spare;
  for (let rowNumber = FIRST_DATA_ROW + table.rows.length; rowNumber <= lastRow; rowNumber += 1) {
    sheet.getRow(rowNumber).height = 24;
    columns.forEach((column, index) => styleDataCell(sheet.getCell(rowNumber, index + 1), column, false));
  }

  // Dropdowns for choice inputs on every prepared row.
  columns.forEach((column, index) => {
    if (!column.options?.length) return;
    for (let rowNumber = FIRST_DATA_ROW; rowNumber <= lastRow; rowNumber += 1) {
      sheet.getCell(rowNumber, index + 1).dataValidation = { type: "list", allowBlank: true, formulae: [`"${column.options.join(",")}"`] };
    }
  });

  // Colour coding (font colour), applied to every prepared row like the sample.
  const lastConditionalRow = Math.max(lastRow, FIRST_DATA_ROW);
  for (const rule of table.conditional ?? []) {
    const ref = refsForRow(columns, FIRST_DATA_ROW);
    const target = ref(rule.key).replace(/\d+$/, "");
    sheet.addConditionalFormatting({
      ref: `${target}${FIRST_DATA_ROW}:${target}${lastConditionalRow}`,
      rules: [{ type: "expression", priority: 1, formulae: [rule.expression(ref)], style: { font: { color: { argb: rule.color } } } }],
    });
  }
  return sheet;
}

export async function createWorkbook(): Promise<{ excel: ExcelJS; workbook: ExcelJSNamespace.Workbook }> {
  const module = await import("exceljs");
  const excel = ((module as unknown as { default?: ExcelJS }).default ?? module) as ExcelJS;
  const workbook = new excel.Workbook();
  workbook.creator = "ApicalCX";
  workbook.created = new Date();
  workbook.calcProperties = { fullCalcOnLoad: true };
  return { excel, workbook };
}

export const RESULT_COLORS = { red: "FFC00000", orange: "FFC65911", green: "FF006100" } as const;

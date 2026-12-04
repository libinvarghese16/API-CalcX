import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildReportPdf, lifeTone, pdfText, pickHighlights, toneRows } from "../src/reports/pdf-report.ts";
import { pdfFromWorkflow } from "../src/reports/report-pdf-adapters.ts";

test("remaining life in the PDF: ≤ 5 red, > 5 to ≤ 10 orange, above 10 green", () => {
  assert.equal(lifeTone("4.99 yr"), "red");
  assert.equal(lifeTone("5 yr"), "red");
  assert.equal(lifeTone("7.5 yr"), "orange");
  assert.equal(lifeTone("10 yr"), "orange");
  assert.equal(lifeTone("30.01 yr"), "good");
  assert.equal(lifeTone(">99"), "good");
  const rows = toneRows([{ label: "Governing MAWP", value: "2 MPa", tone: "primary" }, { label: "Remaining life", value: "3 yr" }]);
  assert.equal(rows[1]!.tone, "red");
  assert.deepEqual(pickHighlights(rows).map((row) => row.label), ["Remaining life", "Governing MAWP"]);
});

test("PDF text keeps to characters the built-in fonts can draw", () => {
  assert.equal(pdfText("t ≤ 19 mm · √(D·t) − 2α"), "t <= 19 mm · sqrt(D·t) - 2alpha");
});

test("a long report still fits on one A4 page", async () => {
  const rows = Array.from({ length: 16 }, (_, i) => ({ label: `Input value number ${i + 1} with a longer label`, value: `${i * 1.5} mm` }));
  const report = pdfFromWorkflow({
    standard: "API 570", calculatorLabel: "Piping", title: "Long report", assetTag: "P-1", assetName: "Line", reportNumber: "API570-TEST",
    preparedBy: "Tester", status: "draft", unitSystem: "metric",
    definition: { reportKind: "Piping calculation report", basisTitle: "Basis", inspectionTitle: "Inspection", basisRows: rows, inspectionRows: rows, resultRows: [...rows, { label: "Remaining life", value: "4 yr" }] },
    result: { ok: true, issues: Array.from({ length: 8 }, (_, i) => ({ severity: "warning", message: `Warning ${i + 1}: confirm the applicable controlled basis and the service conditions before issue.` })) },
  });
  const doc = await buildReportPdf(report, null);
  assert.equal(doc.getNumberOfPages(), 1);
  const size = doc.internal.pageSize;
  assert.equal(Math.round(size.getWidth()), 210);
  assert.equal(Math.round(size.getHeight()), 297);
});

test("every report preview offers Download PDF", () => {
  for (const file of ["../src/reports/Api510ReportPreview.tsx", "../src/api570/Api570PipingRecordWorkflow.tsx", "../src/api653/Api653RecordWorkflow.tsx"]) {
    assert.match(readFileSync(new URL(file, import.meta.url), "utf8"), /Download PDF/, file);
  }
});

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

test("sign-off is Prepared by and Reviewed by only, at the bottom of the page", async () => {
  const report = pdfFromWorkflow({
    standard: "API 653", calculatorLabel: "Roof plate", title: "Short report", assetTag: "T-1", assetName: "Tank", reportNumber: "API653-TEST",
    preparedBy: "Libin Varghese", status: "approved", unitSystem: "metric",
    workflow: { revision: 1, preparedBy: "Libin Varghese", reviewedBy: "A. Kumar", reviewedAt: "2026-12-04T10:00:00Z", approvedBy: "R. Menon", approvedAt: "2026-12-04T11:00:00Z", history: [] },
    definition: { reportKind: "Roof report", basisTitle: "Basis", inspectionTitle: "Inspection", basisRows: [], inspectionRows: [], resultRows: [{ label: "Remaining life", value: "12 yr" }] },
    result: { ok: true, issues: [] },
  });
  assert.deepEqual(report.signatures.map((item) => item.role), ["Prepared by", "Reviewed by"]);
  const doc = await buildReportPdf(report, null, { compress: false });
  const raw = String(doc.output());
  assert.match(raw, /PREPARED BY/);
  assert.match(raw, /REVIEWED BY/);
  assert.doesNotMatch(raw, /APPROVED BY/);
  // The sign-off text sits in the lowest part of the page (just above the footer at 284 mm).
  const positions = [...raw.matchAll(/([\d.]+) ([\d.]+) Td\s*\(REVIEWED BY\)/g)].map((m) => Number(m[2]));
  assert.ok(positions.length === 1 && positions[0]! < 100, `REVIEWED BY near the bottom (pt from bottom): ${positions}`);
});

test("the on-screen report uses the same one-page design as the PDF", () => {
  for (const file of ["../src/reports/Api510ReportPreview.tsx", "../src/api570/Api570PipingRecordWorkflow.tsx", "../src/api653/Api653RecordWorkflow.tsx"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.match(source, /<ReportSheet report=/, file);
    assert.doesNotMatch(source, /className="report-document"/, file);
  }
});

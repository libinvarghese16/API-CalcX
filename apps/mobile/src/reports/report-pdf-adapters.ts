/**
 * Turns the existing on-screen report data into the one-page PDF layout.
 * Uses the same rows the report preview shows; nothing is recalculated.
 */
import type { CalculationWorkflow, CalculationWorkflowStatus, LocalProject } from "../local-data/models.ts";
import type { Api510ReportModel, ReportRow } from "./api510-report.ts";
import type { PdfReport, PdfRow } from "./pdf-report.ts";

function formatDate(value?: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(parsed);
}

function issueNotes(issues: Array<{ severity: string; message: string }>): PdfReport["notes"] {
  return issues.map((issue) => ({ tone: issue.severity === "error" ? "error" as const : "warning" as const, text: issue.message }));
}

/* ------------------------------------------------------------------ API 510 */

const from510Row = (row: ReportRow): PdfRow => ({
  label: row.label,
  value: row.value,
  tone: row.emphasis === "primary" ? "primary" : row.emphasis === "warning" ? "warning" : undefined,
});

export function pdfFromApi510Model(model: Api510ReportModel): PdfReport {
  const project = (label: string) => model.projectRows.find((row) => row.label === label)?.value ?? "";
  const revision = model.workflowRows.find((row) => row.label === "Revision")?.value ?? "R1";
  const reviewedAt = model.workflowRows.find((row) => row.label === "Reviewed at")?.value;
  const approvedAt = model.workflowRows.find((row) => row.label === "Approved at")?.value;
  const units = model.basisRows.find((row) => row.label === "Output unit system")?.value ?? "";
  const hasWarnings = model.issues.some((issue) => issue.severity === "warning");
  return {
    standard: "API 510",
    reportKind: "Pressure vessel calculation report",
    title: model.title,
    subtitle: model.subtitle,
    reportNumber: model.reportNumber,
    status: model.workflowStatus,
    revision,
    meta: [
      { label: "Project", value: project("Project") },
      { label: "Client", value: project("Client") },
      { label: "Site / facility", value: project("Site / facility") },
      { label: "Equipment", value: project("Equipment") },
      { label: "Prepared by", value: model.preparedBy || "Not recorded" },
      { label: "Date", value: model.preparedAt },
      { label: "Units", value: units.split(" · ")[0] ?? units },
      { label: "Report", value: model.reportNumber },
    ],
    callout: {
      tone: !model.resultOk ? "error" : hasWarnings || model.overrides.length ? "warning" : "ok",
      title: !model.resultOk ? "Calculation requires input review" : hasWarnings || model.overrides.length ? "Engineering review required" : "Calculation completed",
      message: model.conclusion,
    },
    sections: [
      { eyebrow: "Calculation basis", title: "Design and geometry", rows: model.basisRows.filter((row) => row.label !== "Output unit system").map(from510Row), width: "half" },
      { eyebrow: "Inspection history", title: "Thickness and service inputs", rows: model.inspectionRows.map(from510Row), width: "half" },
      { eyebrow: "Calculation output", title: "Calculated results", rows: model.resultRows.map(from510Row), width: "full" },
      { eyebrow: "Future condition", title: "Inspection planning values", rows: model.planningRows.map(from510Row), width: "full" },
    ],
    notes: [
      ...model.overrides.map((item) => ({ tone: "warning" as const, text: `Manual override: ${item}` })),
      ...issueNotes(model.issues),
      ...(model.reviewNotes ? [{ tone: "info" as const, text: `Reviewer notes: ${model.reviewNotes}` }] : []),
      ...(model.approvalNotes ? [{ tone: "info" as const, text: `Approval notes: ${model.approvalNotes}` }] : []),
    ],
    signatures: [
      { role: "Prepared by", name: model.preparedBy, date: model.preparedAt },
      { role: "Reviewed by", name: model.reviewerName || "Pending qualified reviewer", date: reviewedAt && reviewedAt !== "Pending" ? reviewedAt : "" },
      { role: "Approved by", name: model.approverName || "Pending engineering approval", date: approvedAt && approvedAt !== "Pending" ? approvedAt : "" },
    ],
    fileName: `ApicalCX ${model.reportNumber} ${model.title}`,
  };
}

/* ------------------------------------------------------------------ API 570 / API 653 */

export interface WorkflowReportDefinitionLike {
  reportKind: string;
  basisTitle: string;
  inspectionTitle: string;
  basisRows: Array<{ label: string; value: string; primary?: boolean }>;
  inspectionRows: Array<{ label: string; value: string; primary?: boolean }>;
  resultRows: Array<{ label: string; value: string; primary?: boolean }>;
}

export interface WorkflowPdfContext {
  standard: "API 570" | "API 653";
  calculatorLabel: string;
  definition: WorkflowReportDefinitionLike;
  title: string;
  assetTag: string;
  assetName: string;
  reportNumber: string;
  project?: LocalProject;
  preparedBy: string;
  status: CalculationWorkflowStatus;
  workflow?: CalculationWorkflow;
  updatedAt?: string;
  unitSystem: "metric" | "us-customary";
  result: { ok: boolean; issues: Array<{ severity: string; message: string }> };
}

const fromWorkflowRow = (row: { label: string; value: string; primary?: boolean }): PdfRow => ({ label: row.label, value: row.value, tone: row.primary ? "primary" : undefined });

export function pdfFromWorkflow(context: WorkflowPdfContext): PdfReport {
  const warning = context.result.issues.find((issue) => issue.severity === "warning");
  const error = context.result.issues.find((issue) => issue.severity === "error");
  const workflow = context.workflow;
  const updated = formatDate(context.updatedAt) || formatDate(new Date().toISOString());
  return {
    standard: context.standard,
    reportKind: context.definition.reportKind,
    title: context.title,
    subtitle: `${context.assetTag} · ${context.assetName} · ${context.calculatorLabel}`,
    reportNumber: context.reportNumber,
    status: context.status,
    revision: `R${workflow?.revision ?? 0}`,
    meta: [
      { label: "Project", value: context.project?.name ?? "Unsaved live calculation" },
      { label: "Client", value: context.project?.client || "Not entered" },
      { label: "Site / facility", value: context.project?.site || "Not entered" },
      { label: "Equipment", value: `${context.assetTag} · ${context.assetName}` },
      { label: "Prepared by", value: context.preparedBy || "Not recorded" },
      { label: "Date", value: updated },
      { label: "Units", value: context.unitSystem === "metric" ? "Metric" : "U.S. customary" },
      { label: "Calculator", value: context.calculatorLabel },
    ],
    callout: {
      tone: !context.result.ok ? "error" : warning ? "warning" : "ok",
      title: !context.result.ok ? "Calculation requires input review" : warning ? "Engineering scope review required" : "Calculation completed",
      message: error?.message ?? warning?.message ?? "The report uses the same calculated results displayed by the calculator. A qualified engineer must confirm applicability and final disposition before issue.",
    },
    sections: [
      { eyebrow: "Calculation basis", title: context.definition.basisTitle, rows: context.definition.basisRows.map(fromWorkflowRow), width: "half" },
      { eyebrow: "Inspection history", title: context.definition.inspectionTitle, rows: context.definition.inspectionRows.map(fromWorkflowRow), width: "half" },
      { eyebrow: "Calculation output", title: "Calculated results", rows: context.definition.resultRows.map(fromWorkflowRow), width: "full" },
    ],
    notes: [
      ...issueNotes(context.result.issues),
      ...(workflow?.reviewNotes ? [{ tone: "info" as const, text: `Reviewer notes: ${workflow.reviewNotes}` }] : []),
      ...(workflow?.approvalNotes ? [{ tone: "info" as const, text: `Approval notes: ${workflow.approvalNotes}` }] : []),
    ],
    signatures: [
      { role: "Prepared by", name: context.preparedBy || "Not recorded", date: updated },
      { role: "Reviewed by", name: workflow?.reviewedBy || "Pending qualified reviewer", date: formatDate(workflow?.reviewedAt) },
      { role: "Approved by", name: workflow?.approvedBy || "Pending engineering approval", date: formatDate(workflow?.approvedAt) },
    ],
    fileName: `ApicalCX ${context.reportNumber} ${context.title}`,
  };
}

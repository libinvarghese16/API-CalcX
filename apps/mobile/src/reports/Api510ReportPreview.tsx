import { Calculator, Check, Clipboard, FileDown, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buildApi510ReportText } from "./api510-report.ts";
import type { Api510ReportModel } from "./api510-report.ts";
import { pdfFromApi510Model } from "./report-pdf-adapters.ts";
import { ReportSheet } from "./ReportSheet.tsx";


async function copyReportText(model: Api510ReportModel): Promise<void> {
  const text = buildApi510ReportText(model);
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Copy is unavailable in this browser.");
}

export function Api510ReportPreview({ model, onClose, onOpenCalculation, onApprove, notify }: {
  model: Api510ReportModel;
  onClose: () => void;
  onOpenCalculation?: () => void;
  onApprove?: (details: { approverName: string; approvalNotes: string }) => boolean | Promise<boolean>;
  notify: (message: string) => void;
}) {
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approverName, setApproverName] = useState(model.approverName);
  const [approvalNotes, setApprovalNotes] = useState(model.approvalNotes);
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const handlePdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadReportPdf } = await import("./pdf-report.ts");
      await downloadReportPdf(pdfFromApi510Model(model));
    } catch (error) {
      notify(error instanceof Error ? error.message : "The PDF report could not be created.");
    } finally {
      setPdfBusy(false);
    }
  };
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (approvalOpen) setApprovalOpen(false);
      else onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [approvalOpen, onClose]);
  const handleCopy = async () => {
    try {
      await copyReportText(model);
      notify("Report text copied. No PDF or copyrighted reference content was created.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Report text could not be copied.");
    }
  };
  const recordApproval = async () => {
    if (!onApprove) return;
    setSubmittingApproval(true);
    try {
      if (await onApprove({ approverName, approvalNotes })) setApprovalOpen(false);
    } finally {
      setSubmittingApproval(false);
    }
  };
  return (
    <div className="report-preview-backdrop" role="presentation">
      <section className="report-preview-shell" role="dialog" aria-modal="true" aria-labelledby="api510-report-title">
        <header className="report-preview-toolbar">
          <div><button className="icon-button" onClick={onClose} aria-label="Close report preview"><X size={19} /></button><div><span>Local text report</span><strong>{model.reportNumber}</strong></div></div>
          <div>{onOpenCalculation ? <button className="secondary-button" onClick={onOpenCalculation}><Calculator size={17} /> Open calculation</button> : null}{model.workflowStatus === "reviewed" && onApprove ? <button className="secondary-button approve-report-button" onClick={() => setApprovalOpen(true)}><ShieldCheck size={17} /> Approve</button> : null}<button className="secondary-button" onClick={handleCopy}><Clipboard size={17} /> Copy report text</button><button className="primary-button" disabled={pdfBusy} onClick={() => void handlePdf()}><FileDown size={17} /> {pdfBusy ? "Preparing…" : "Download PDF"}</button></div>
        </header>
        <div className="report-preview-scroll">
          <ReportSheet report={pdfFromApi510Model(model)} titleId="api510-report-title" />
        </div>
      </section>
      {approvalOpen ? <div className="modal-backdrop approval-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setApprovalOpen(false); }}><section className="modal-card approval-modal" role="dialog" aria-modal="true" aria-labelledby="approval-dialog-title"><div className="modal-heading"><div><p className="eyebrow">Controlled transition</p><h2 id="approval-dialog-title">Approve revision</h2><p>Record the local approver for {model.reportNumber}. This does not create an issued or certified document.</p></div><button className="icon-button" onClick={() => setApprovalOpen(false)} aria-label="Close approval form"><X size={19} /></button></div><div className="reviewer-form-grid"><label><span>Approver name *</span><input value={approverName} onChange={(event) => setApproverName(event.target.value)} placeholder="Qualified approver name" autoComplete="name" /></label><label className="full"><span>Approval notes</span><textarea value={approvalNotes} onChange={(event) => setApprovalNotes(event.target.value)} placeholder="Record approval conditions, limitations, or disposition." rows={4} /></label></div><label className={`review-confirmation ${approvalConfirmed ? "is-checked" : ""}`}><input type="checkbox" checked={approvalConfirmed} onChange={(event) => setApprovalConfirmed(event.target.checked)} /><span><b>{approvalConfirmed ? <Check size={17} /> : null}</b><strong>I confirm this reviewed revision is the intended local approval record.</strong><small>Approval is stored only on this device and remains subject to the organization’s engineering authority and document-control process.</small></span></label><div className="modal-actions"><button className="secondary-button" onClick={() => setApprovalOpen(false)}>Cancel</button><button className="primary-button" onClick={recordApproval} disabled={!approverName.trim() || !approvalConfirmed || submittingApproval}><ShieldCheck size={17} /> {submittingApproval ? "Recording approval…" : "Approve locally"}</button></div></section></div> : null}
    </div>
  );
}

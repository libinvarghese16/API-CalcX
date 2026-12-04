/**
 * On-screen calculation report in the same one-page A4 design as the PDF.
 * Renders the same PdfReport data that Download PDF uses, so screen and PDF match.
 */
import type { ReactElement } from "react";
import { pickHighlights, toneRows } from "./pdf-report.ts";
import type { PdfReport, PdfRow, PdfSection } from "./pdf-report.ts";

const NOTE: Record<string, string> = {
  red: "Critical: 5 years or less",
  orange: "Monitor: more than 5 to 10 years",
  good: "Above 10 years",
};

function Rows({ rows, columns }: { rows: PdfRow[]; columns: 1 | 2 }) {
  const perColumn = Math.ceil(rows.length / columns);
  const groups = columns === 1 ? [rows] : [rows.slice(0, perColumn), rows.slice(perColumn)];
  return (
    <div className={`rs-rows cols-${columns}`}>
      {groups.map((group, groupIndex) => (
        <div key={groupIndex} className="rs-row-col">
          {group.map((row, index) => (
            <div key={`${row.label}-${index}`} className={`rs-row ${row.tone ? `tone-${row.tone}` : index % 2 ? "is-zebra" : ""}`}>
              <span>{row.label}</span><strong>{row.value || "—"}</strong>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function SectionBlock({ section, index, columns }: { section: PdfSection; index: number; columns: 1 | 2 }) {
  return (
    <section className="rs-section">
      <div className="rs-section-title"><b>{String(index).padStart(2, "0")}</b><div><small>{section.eyebrow}</small><h3>{section.title}</h3></div></div>
      <Rows rows={section.rows} columns={columns} />
    </section>
  );
}

/** Pairs consecutive half-width sections side by side, as in the PDF. */
function Sections({ sections }: { sections: PdfSection[] }) {
  const blocks: ReactElement[] = [];
  let index = 1;
  let pending: PdfSection | null = null;
  const visible = sections.filter((section) => section.rows.length);
  const pushPair = (left: PdfSection, right: PdfSection | null) => {
    if (right) {
      blocks.push(<div key={`pair-${index}`} className="rs-pair"><SectionBlock section={left} index={index++} columns={1} /><SectionBlock section={right} index={index++} columns={1} /></div>);
    } else {
      blocks.push(<SectionBlock key={`full-${index}`} section={left} index={index++} columns={2} />);
    }
  };
  for (const section of visible) {
    if (section.width === "half") {
      if (pending) { pushPair(pending, section); pending = null; } else pending = section;
      continue;
    }
    if (pending) { pushPair(pending, null); pending = null; }
    blocks.push(<SectionBlock key={`full-${index}`} section={section} index={index++} columns={2} />);
  }
  if (pending) pushPair(pending, null);
  return <>{blocks}</>;
}

export function ReportSheet({ report, titleId }: { report: PdfReport; titleId?: string }) {
  const sections = report.sections.map((section) => ({ ...section, rows: toneRows(section.rows) }));
  const highlights = pickHighlights(sections.flatMap((section) => section.rows));
  const generated = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
  return (
    <article className="report-sheet">
      <div className="rs-page">
        <header className="rs-head">
          <div className="rs-brand"><img src="/brand/icon-192.png" alt="" /><div><strong>ApicalCX</strong><span>Asset integrity calculation report</span></div></div>
          <div className="rs-head-right"><b>{report.standard}</b><span>{report.reportNumber}</span></div>
        </header>

        <div className="rs-body">
          <div className="rs-title">
            <div><small>{report.reportKind}</small><h1 id={titleId}>{report.title}</h1><span>{report.subtitle}</span></div>
            <div className={`rs-status is-${report.status}`}><small>Workflow status</small><strong>{report.status.toUpperCase()} · {report.revision}</strong></div>
          </div>

          <div className="rs-meta">
            {report.meta.map((item) => <div key={item.label}><small>{item.label}</small><strong>{item.value || "—"}</strong></div>)}
          </div>

          <div className={`rs-callout is-${report.callout.tone}`}><strong>{report.callout.title}</strong><p>{report.callout.message}</p></div>

          {highlights.length ? (
            <div className="rs-tiles" style={{ gridTemplateColumns: `repeat(${highlights.length}, minmax(0, 1fr))` }}>
              {highlights.map((row) => (
                <div key={row.label} className={`rs-tile ${row.tone && row.tone !== "primary" ? `tone-${row.tone}` : "tone-key"}`}>
                  <small>{row.label}</small><strong>{row.value}</strong><span>{(row.tone && NOTE[row.tone]) ?? "Key result"}</span>
                </div>
              ))}
            </div>
          ) : null}

          <Sections sections={sections} />

          {report.notes.length ? (
            <div className="rs-notes">
              <strong>Engineering notes and warnings</strong>
              <ul>{report.notes.map((note, index) => <li key={index} className={`is-${note.tone}`}>{note.text}</li>)}</ul>
            </div>
          ) : null}

          <div className="rs-signoff">
            {report.signatures.slice(0, 2).map((item) => (
              <div key={item.role}><small>{item.role}</small><strong>{item.name || "Pending"}</strong><span>{item.date || "—"}</span><i /></div>
            ))}
          </div>
        </div>

        <footer className="rs-foot">
          <p><strong>Working calculation record — not an issued engineering document.</strong> Inputs, calculated results and traceability only; no standards text or copyrighted tables are included. A qualified engineer must confirm applicability.</p>
          <span>Generated {generated} · apicalcx.com · Page 1 of 1</span>
        </footer>
      </div>
    </article>
  );
}

/**
 * One-page A4 calculation report PDF, drawn with jsPDF (loaded only when a PDF is made).
 * The report consumes the same rows the on-screen report preview shows; nothing is
 * recalculated here. Layout shrinks text in steps until everything fits on one page.
 */
import type { jsPDF as JsPdf } from "jspdf";

export type PdfTone = "primary" | "warning" | "good" | "orange" | "red";
export interface PdfRow { label: string; value: string; tone?: PdfTone }
export interface PdfSection { eyebrow: string; title: string; rows: PdfRow[]; width: "half" | "full" }
export interface PdfReport {
  standard: string;
  reportKind: string;
  title: string;
  subtitle: string;
  reportNumber: string;
  status: "draft" | "reviewed" | "approved";
  revision: string;
  meta: Array<{ label: string; value: string }>;
  callout: { tone: "ok" | "warning" | "error"; title: string; message: string };
  sections: PdfSection[];
  notes: Array<{ tone: "warning" | "error" | "info"; text: string }>;
  signatures: Array<{ role: string; name: string; date: string }>;
  fileName: string;
}

/* ------------------------------------------------------------------ highlights */

const LIFE_LABEL = /remaining life|time to alert/i;

/** Remaining life band: ≤ 5 yr red, > 5 to ≤ 10 yr orange, otherwise green. */
export function lifeTone(value: string): PdfTone | undefined {
  if (/open|>\s*99|n\/a|—/i.test(value)) return /open|>\s*99/i.test(value) ? "good" : undefined;
  const years = Number(value.replace(/[^0-9.\-]/g, " ").trim().split(/\s+/)[0]);
  if (!Number.isFinite(years)) return undefined;
  if (years <= 5) return "red";
  if (years <= 10) return "orange";
  return "good";
}

/** Remaining-life rows get their colour band; other rows keep their emphasis. */
export function toneRows(rows: PdfRow[]): PdfRow[] {
  return rows.map((row) => (LIFE_LABEL.test(row.label) ? { ...row, tone: lifeTone(row.value) ?? row.tone } : row));
}

/** Up to four key results for the highlight tiles: remaining life first, then primary rows. */
export function pickHighlights(rows: PdfRow[]): PdfRow[] {
  const life = rows.filter((row) => LIFE_LABEL.test(row.label));
  const primary = rows.filter((row) => row.tone === "primary" && !LIFE_LABEL.test(row.label));
  return [...life.slice(0, 1), ...primary].slice(0, 4);
}

/* ------------------------------------------------------------------ text safety */

const REPLACEMENTS: Record<string, string> = {
  "≤": "<=", "≥": ">=", "√": "sqrt", "α": "alpha", "π": "pi", "Ω": "ohm", "ρ": "rho", "−": "-", "′": "'", "→": "->",
  "›": ">", "‹": "<", "≈": "~", "Δ": "delta", "σ": "sigma", "μ": "u", "⌈": "", "⌉": "", "✓": "OK", "✗": "X", " ": " ",
};
/** Standard PDF fonts cover Windows-1252 only; map anything else to plain text. */
export function pdfText(value: string): string {
  return [...String(value)].map((ch) => {
    if (REPLACEMENTS[ch] !== undefined) return REPLACEMENTS[ch];
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x100 || "—–•‘’“”…€™".includes(ch)) return ch;
    return "?";
  }).join("");
}

/* ------------------------------------------------------------------ drawing */

type Rgb = [number, number, number];
const NAVY: Rgb = [3, 30, 64];
const BLUE: Rgb = [10, 92, 204];
const INK: Rgb = [17, 24, 39];
const MUTED: Rgb = [100, 116, 139];
const LINE: Rgb = [221, 228, 238];
const SOFT: Rgb = [244, 247, 251];
const TONES: Record<PdfTone, { fill: Rgb; text: Rgb }> = {
  primary: { fill: [232, 241, 255], text: [10, 72, 170] },
  warning: { fill: [255, 247, 230], text: [156, 92, 0] },
  good: { fill: [230, 246, 236], text: [0, 110, 50] },
  orange: { fill: [255, 239, 219], text: [198, 89, 17] },
  red: { fill: [253, 232, 232], text: [192, 0, 0] },
};
const CALLOUT: Record<PdfReport["callout"]["tone"], { fill: Rgb; bar: Rgb; text: Rgb }> = {
  ok: { fill: [232, 246, 238], bar: [0, 130, 70], text: [0, 90, 45] },
  warning: { fill: [255, 247, 230], bar: [214, 140, 20], text: [130, 78, 0] },
  error: { fill: [253, 234, 234], bar: [200, 30, 30], text: [150, 0, 0] },
};
const STATUS: Record<PdfReport["status"], Rgb> = { draft: [214, 140, 20], reviewed: [10, 92, 204], approved: [0, 130, 70] };

const PAGE_W = 210;
const PAGE_H = 297;
const M = 11;
const CONTENT_W = PAGE_W - 2 * M;
const FOOTER_TOP = PAGE_H - 13;

interface Ctx { doc: JsPdf; k: number; draw: boolean; logo: string | null }

function setFont(c: Ctx, size: number, style: "normal" | "bold" = "normal", color: Rgb = INK) {
  c.doc.setFont("helvetica", style);
  c.doc.setFontSize(size * c.k);
  c.doc.setTextColor(...color);
}
function lines(c: Ctx, text: string, width: number): string[] {
  return c.doc.splitTextToSize(pdfText(text), width) as string[];
}
const lineHeight = (c: Ctx, size: number) => size * c.k * 0.3528 * 1.18;
function fill(c: Ctx, x: number, y: number, w: number, h: number, color: Rgb, radius = 0) {
  if (!c.draw) return;
  c.doc.setFillColor(...color);
  if (radius > 0) c.doc.roundedRect(x, y, w, h, radius, radius, "F");
  else c.doc.rect(x, y, w, h, "F");
}
function text(c: Ctx, value: string | string[], x: number, y: number, options?: { align?: "left" | "right" | "center" }) {
  if (c.draw) c.doc.text(typeof value === "string" ? pdfText(value) : value, x, y, { baseline: "top", ...(options ?? {}) });
}

function header(c: Ctx, r: PdfReport): number {
  const h = 22;
  fill(c, 0, 0, PAGE_W, h, NAVY);
  if (c.draw) { c.doc.setFillColor(...BLUE); c.doc.rect(0, h, PAGE_W, 1.1, "F"); }
  let x = M;
  if (c.logo && c.draw) { c.doc.addImage(c.logo, "PNG", M, 4.5, 13, 13); }
  if (c.logo) x = M + 16;
  c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(16); c.doc.setTextColor(255, 255, 255);
  text(c, "ApicalCX", x, 6);
  c.doc.setFont("helvetica", "normal"); c.doc.setFontSize(7.5); c.doc.setTextColor(170, 190, 220);
  text(c, "Asset integrity calculation report", x, 13.2);
  // standard badge + report number (right)
  c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(9);
  const badge = pdfText(r.standard);
  const bw = c.doc.getTextWidth(badge) + 7;
  fill(c, PAGE_W - M - bw, 5, bw, 6.5, [26, 74, 140], 1.6);
  c.doc.setTextColor(255, 255, 255);
  text(c, badge, PAGE_W - M - bw / 2, 6.3, { align: "center" });
  c.doc.setFont("helvetica", "normal"); c.doc.setFontSize(7.5); c.doc.setTextColor(170, 190, 220);
  text(c, r.reportNumber, PAGE_W - M, 13.8, { align: "right" });
  return h + 1.1;
}

function titleBlock(c: Ctx, r: PdfReport, y: number): number {
  const top = y + 4;
  const chipW = 34;
  setFont(c, 7, "bold", BLUE);
  text(c, r.reportKind.toUpperCase(), M, top);
  setFont(c, 15, "bold", NAVY);
  const titleLines = lines(c, r.title, CONTENT_W - chipW - 6).slice(0, 2);
  text(c, titleLines, M, top + lineHeight(c, 7) + 0.8);
  let bottom = top + lineHeight(c, 7) + 0.8 + titleLines.length * lineHeight(c, 15);
  setFont(c, 8.5, "normal", MUTED);
  const sub = lines(c, r.subtitle, CONTENT_W - chipW - 6).slice(0, 1);
  text(c, sub, M, bottom + 0.5);
  bottom += 0.5 + lineHeight(c, 8.5);
  // status chip
  const color = STATUS[r.status];
  fill(c, PAGE_W - M - chipW, top, chipW, 13, [color[0], color[1], color[2]], 2);
  c.doc.setFont("helvetica", "normal"); c.doc.setFontSize(6.5); c.doc.setTextColor(255, 255, 255);
  text(c, "WORKFLOW STATUS", PAGE_W - M - chipW / 2, top + 1.8, { align: "center" });
  c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(10.5);
  text(c, `${r.status.toUpperCase()} · ${r.revision}`, PAGE_W - M - chipW / 2, top + 6, { align: "center" });
  return Math.max(bottom, top + 13) + 3;
}

function metaGrid(c: Ctx, r: PdfReport, y: number): number {
  const cols = 4;
  const gap = 2;
  const w = (CONTENT_W - gap * (cols - 1)) / cols;
  const rows = Math.ceil(r.meta.length / cols);
  const cellH = 3 + lineHeight(c, 6.3) + lineHeight(c, 8);
  r.meta.forEach((item, index) => {
    const x = M + (index % cols) * (w + gap);
    const yy = y + Math.floor(index / cols) * (cellH + gap);
    fill(c, x, yy, w, cellH, SOFT, 1.5);
    setFont(c, 6.3, "normal", MUTED);
    text(c, item.label.toUpperCase(), x + 2.2, yy + 1.4);
    setFont(c, 8, "bold", INK);
    const value = lines(c, item.value || "—", w - 4.4)[0] ?? "—";
    text(c, value, x + 2.2, yy + 1.6 + lineHeight(c, 6.3));
  });
  return y + rows * (cellH + gap) + 1;
}

function callout(c: Ctx, r: PdfReport, y: number): number {
  const style = CALLOUT[r.callout.tone];
  setFont(c, 7.6, "normal", INK);
  const message = lines(c, r.callout.message, CONTENT_W - 10).slice(0, 3);
  const h = 3 + lineHeight(c, 8.6) + message.length * lineHeight(c, 7.6) + 1.5;
  fill(c, M, y, CONTENT_W, h, style.fill, 1.8);
  fill(c, M, y, 1.6, h, style.bar);
  setFont(c, 8.6, "bold", style.text);
  text(c, r.callout.title, M + 5, y + 2);
  setFont(c, 7.6, "normal", [60, 66, 80]);
  text(c, message, M + 5, y + 2.3 + lineHeight(c, 8.6));
  return y + h + 3;
}

function highlightTiles(c: Ctx, rows: PdfRow[], y: number): number {
  if (!rows.length) return y;
  const gap = 2.5;
  const w = (CONTENT_W - gap * (rows.length - 1)) / rows.length;
  const h = 3 + lineHeight(c, 6.6) + lineHeight(c, 15) + lineHeight(c, 6.4) + 2;
  rows.forEach((row, index) => {
    const x = M + index * (w + gap);
    const tone = row.tone && row.tone !== "primary" ? TONES[row.tone] : { fill: [236, 243, 255] as Rgb, text: NAVY };
    fill(c, x, y, w, h, tone.fill, 2);
    fill(c, x, y, w, 1.2, tone.text, 0);
    setFont(c, 6.6, "bold", MUTED);
    text(c, (lines(c, row.label.toUpperCase(), w - 5)[0] ?? ""), x + 2.5, y + 2.6);
    setFont(c, 15, "bold", tone.text);
    const valueLine = lines(c, row.value, w - 5)[0] ?? "";
    text(c, valueLine, x + 2.5, y + 2.8 + lineHeight(c, 6.6));
    setFont(c, 6.4, "normal", tone.text);
    const note = row.tone === "red" ? "Critical: 5 years or less" : row.tone === "orange" ? "Monitor: more than 5 to 10 years" : row.tone === "good" ? "Above 10 years" : "Key result";
    text(c, note, x + 2.5, y + 3 + lineHeight(c, 6.6) + lineHeight(c, 15));
  });
  return y + h + 3.5;
}

function sectionTitle(c: Ctx, index: number, section: PdfSection, x: number, y: number, w: number): number {
  fill(c, x, y, 6, 6, NAVY, 1.2);
  c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(7 * c.k); c.doc.setTextColor(255, 255, 255);
  text(c, String(index).padStart(2, "0"), x + 3, y + 1.6, { align: "center" });
  setFont(c, 6.2, "bold", BLUE);
  text(c, section.eyebrow.toUpperCase(), x + 8, y - 0.2);
  setFont(c, 9.2, "bold", NAVY);
  text(c, lines(c, section.title, w - 9)[0] ?? "", x + 8, y + lineHeight(c, 6.2) - 0.4);
  const bottom = y + Math.max(6, lineHeight(c, 6.2) + lineHeight(c, 9.2)) + 1.2;
  if (c.draw) { c.doc.setDrawColor(...LINE); c.doc.setLineWidth(0.25); c.doc.line(x, bottom, x + w, bottom); }
  return bottom + 0.8;
}

/** Label / value rows; `columns` places rows side by side to save height. */
function rowsBlock(c: Ctx, rows: PdfRow[], x: number, y: number, w: number, columns: number): number {
  const gap = 3;
  const colW = (w - gap * (columns - 1)) / columns;
  const perCol = Math.ceil(rows.length / columns);
  let bottom = y;
  for (let col = 0; col < columns; col += 1) {
    let yy = y;
    rows.slice(col * perCol, (col + 1) * perCol).forEach((row, index) => {
      const cx = x + col * (colW + gap);
      const labelW = colW * 0.55 - 2;
      const valueW = colW * 0.45 - 2;
      setFont(c, 7.2, "normal", MUTED);
      const labelLines = lines(c, row.label, labelW);
      setFont(c, 7.4, row.tone ? "bold" : "bold", INK);
      const valueLines = lines(c, row.value || "—", valueW);
      const h = Math.max(labelLines.length * lineHeight(c, 7.2), valueLines.length * lineHeight(c, 7.4)) + 1.5;
      const tone = row.tone ? TONES[row.tone] : null;
      if (tone) fill(c, cx, yy, colW, h, tone.fill, 0.8);
      else if (index % 2 === 1) fill(c, cx, yy, colW, h, SOFT, 0);
      if (tone) fill(c, cx, yy, 0.9, h, tone.text, 0);
      setFont(c, 7.2, tone ? "bold" : "normal", tone ? tone.text : MUTED);
      text(c, labelLines, cx + 2, yy + 0.8);
      setFont(c, 7.4, "bold", tone ? tone.text : INK);
      text(c, valueLines, cx + colW - 1.6, yy + 0.8, { align: "right" });
      yy += h;
    });
    bottom = Math.max(bottom, yy);
  }
  return bottom;
}

function sections(c: Ctx, r: PdfReport, y: number): number {
  let index = 1;
  let cursor = y;
  let pending: PdfSection | null = null;
  const half = (CONTENT_W - 5) / 2;
  const flushPair = (left: PdfSection, right: PdfSection | null) => {
    const leftTitle = sectionTitle(c, index++, left, M, cursor, right ? half : CONTENT_W);
    let bottom = rowsBlock(c, left.rows, M, leftTitle, right ? half : CONTENT_W, right ? 1 : 2);
    if (right) {
      const rightTitle = sectionTitle(c, index++, right, M + half + 5, cursor, half);
      bottom = Math.max(bottom, rowsBlock(c, right.rows, M + half + 5, rightTitle, half, 1));
    }
    cursor = bottom + 3.2;
  };
  for (const section of r.sections.filter((item) => item.rows.length)) {
    if (section.width === "half") {
      if (pending) { flushPair(pending, section); pending = null; } else pending = section;
      continue;
    }
    if (pending) { flushPair(pending, null); pending = null; }
    const titleBottom = sectionTitle(c, index++, section, M, cursor, CONTENT_W);
    cursor = rowsBlock(c, section.rows, M, titleBottom, CONTENT_W, 2) + 3.2;
  }
  if (pending) flushPair(pending, null);
  return cursor;
}

function notes(c: Ctx, r: PdfReport, y: number): number {
  if (!r.notes.length) return y;
  const shown = r.notes.slice(0, 6);
  setFont(c, 7, "normal", INK);
  const wrapped = shown.map((note) => lines(c, note.text, CONTENT_W - 12).slice(0, 2));
  const extra = r.notes.length - shown.length;
  const h = 3 + lineHeight(c, 8) + wrapped.reduce((sum, item) => sum + item.length * lineHeight(c, 7) + 0.6, 0) + (extra > 0 ? lineHeight(c, 7) : 0) + 1.5;
  fill(c, M, y, CONTENT_W, h, [255, 250, 238], 1.8);
  fill(c, M, y, 1.6, h, [214, 140, 20]);
  setFont(c, 8, "bold", [130, 78, 0]);
  text(c, "Engineering notes and warnings", M + 5, y + 2);
  let yy = y + 2.4 + lineHeight(c, 8);
  shown.forEach((note, i) => {
    const color: Rgb = note.tone === "error" ? [192, 0, 0] : note.tone === "warning" ? [156, 92, 0] : MUTED;
    fill(c, M + 5.2, yy + 1, 1.3, 1.3, color, 0.65);
    setFont(c, 7, note.tone === "error" ? "bold" : "normal", note.tone === "error" ? color : [60, 66, 80]);
    text(c, wrapped[i]!, M + 8.4, yy);
    yy += wrapped[i]!.length * lineHeight(c, 7) + 0.6;
  });
  if (extra > 0) { setFont(c, 7, "normal", MUTED); text(c, `+ ${extra} more note${extra === 1 ? "" : "s"} in the application`, M + 8.4, yy); }
  return y + h + 3;
}

function signatures(c: Ctx, r: PdfReport, y: number): number {
  const gap = 6;
  const boxes = r.signatures.slice(0, 2);
  const w = (CONTENT_W - gap * (boxes.length - 1)) / boxes.length;
  const h = signatureHeight(c);
  boxes.forEach((item, index) => {
    const x = M + index * (w + gap);
    if (c.draw) { c.doc.setDrawColor(...LINE); c.doc.setLineWidth(0.3); c.doc.roundedRect(x, y, w, h, 1.5, 1.5, "S"); }
    setFont(c, 6.4, "bold", BLUE);
    text(c, item.role.toUpperCase(), x + 2.5, y + 2);
    setFont(c, 8, "bold", INK);
    text(c, lines(c, item.name || "Pending", w - 5)[0] ?? "", x + 2.5, y + 2.4 + lineHeight(c, 6.4));
    setFont(c, 6.6, "normal", MUTED);
    text(c, item.date || "—", x + 2.5, y + 2.8 + lineHeight(c, 6.4) + lineHeight(c, 8));
    if (c.draw) { c.doc.setDrawColor(190, 198, 210); c.doc.line(x + 2.5, y + h - 2.5, x + w - 2.5, y + h - 2.5); }
  });
  return y + h;
}

function signatureHeight(c: Ctx): number {
  return 4 + lineHeight(c, 6.4) + lineHeight(c, 8) + lineHeight(c, 6.6) + 5;
}

function footer(c: Ctx) {
  if (!c.draw) return;
  c.doc.setDrawColor(...LINE); c.doc.setLineWidth(0.3); c.doc.line(M, FOOTER_TOP, PAGE_W - M, FOOTER_TOP);
  c.doc.setFont("helvetica", "bold"); c.doc.setFontSize(6.5); c.doc.setTextColor(...MUTED);
  c.doc.text("Working calculation record — not an issued engineering document.", M, FOOTER_TOP + 2, { baseline: "top" });
  c.doc.setFont("helvetica", "normal");
  c.doc.text("Inputs, calculated results and traceability only; no standards text or copyrighted tables are included. A qualified engineer must confirm applicability.", M, FOOTER_TOP + 5, { baseline: "top", maxWidth: CONTENT_W - 45 });
  const stamp = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
  c.doc.text(pdfText(`Generated ${stamp} · apicalcx.com · Page 1 of 1`), PAGE_W - M, FOOTER_TOP + 2, { baseline: "top", align: "right" });
}

/** Draws the report; returns where the content ends (the sign-off is always fixed at the bottom). */
function layout(c: Ctx, r: PdfReport, highlights: PdfRow[]): number {
  let y = header(c, r);
  y = titleBlock(c, r, y);
  y = metaGrid(c, r, y);
  y = callout(c, r, y);
  y = highlightTiles(c, highlights, y);
  y = sections(c, r, y);
  y = notes(c, r, y);
  // Sign-off is always at the bottom of the page, just above the footer.
  signatures(c, r, signatureTop(c));
  return y;
}

const signatureTop = (c: Ctx) => FOOTER_TOP - 4 - signatureHeight(c);

async function loadLogo(): Promise<string | null> {
  try {
    const response = await fetch("/brand/icon-192.png");
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Builds the PDF; `logo` may be passed in (tests) or is loaded from the site. */
export async function buildReportPdf(report: PdfReport, logo?: string | null, options: { compress?: boolean } = {}): Promise<JsPdf> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: options.compress ?? true });
  doc.setProperties({ title: pdfText(`${report.title} · ${report.reportNumber}`), subject: pdfText(report.reportKind), creator: "ApicalCX", author: "ApicalCX" });
  const image = logo === undefined ? await loadLogo() : logo;
  const prepared = { ...report, sections: report.sections.map((section) => ({ ...section, rows: toneRows(section.rows) })) };
  const highlights = pickHighlights(prepared.sections.flatMap((section) => section.rows));
  // Shrink text in steps until the content ends above the footer.
  let k = 1;
  for (; k > 0.62; k -= 0.04) {
    const probe = { doc, k, draw: false, logo: image };
    if (layout(probe, prepared, highlights) <= signatureTop(probe) - 3) break;
  }
  layout({ doc, k, draw: true, logo: image }, prepared, highlights);
  footer({ doc, k, draw: true, logo: image });
  return doc;
}

/** Letters, digits, spaces and . _ - only. */
function safeFileName(name: string): string {
  return name.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "ApicalCX report";
}

export async function downloadReportPdf(report: PdfReport): Promise<void> {
  const doc = await buildReportPdf(report);
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(report.fileName)}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

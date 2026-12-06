import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, CalendarClock, ChevronDown, CircleCheck, ClipboardList, Info, ListChecks, OctagonAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import {
  API570_CIRCUIT_TYPE_LABELS,
  API570_SERVICE_OPTIONS,
  addMonthsToYearMonth,
  api570ServiceOptionFor,
  createApi570IntervalSelections,
  evaluateApi570InspectionInterval,
} from "@api-calc-pro/calc-engine";
import type {
  Api570CircuitType,
  Api570CuiMaterial,
  Api570FindingSeverity,
  Api570IntervalContext,
  Api570IntervalEvaluation,
  Api570IntervalSelections,
  Api570PipingClass,
  Api570PipingInputSI,
  Api570SoilResistivityBand,
} from "@api-calc-pro/calc-engine";
import { formatDisplayNumber } from "../display-precision.ts";
import { API570_INTERVAL_REFERENCE } from "./api570-interval-reference.ts";
import type { ReferenceBlock } from "./api570-interval-reference.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const years = (value: number | null) => (value === null ? "—" : formatDisplayNumber(value));
const yearsWithUnit = (value: number | null) => (value === null ? "—" : `${formatDisplayNumber(value)} yr`);

const STATE_COPY: Record<Api570IntervalEvaluation["state"], { title: string; tone: "is-valid" | "is-manual" | "is-stop" | ""; text: string }> = {
  incomplete: { title: "Waiting for a valid calculation", tone: "", text: "Complete the piping inputs above to see interval findings." },
  "below-minimum": { title: "At or below minimum thickness", tone: "is-stop", text: "No interval is set. Fitness-For-Service or repair/replacement is required (7.7)." },
  "short-life": { title: "Short remaining life", tone: "is-manual", text: "Remaining life is under 4 years. Plan repair or replacement." },
  acceptable: { title: "Acceptable — continue in service", tone: "is-valid", text: "Interval set by API 570 6.3.3 and Table 1." },
  "acceptable-review": { title: "Acceptable — review items", tone: "is-manual", text: "Interval set by API 570 6.3.3 and Table 1. Review the flagged findings." },
  "owner-defined": { title: "Owner-defined interval (Class 4)", tone: "", text: "Class 4 intervals follow the owner-operator's reliability program." },
  rbi: { title: "Interval set by RBI", tone: "", text: "Use the API 580 RBI due date. Table 1 limits may be exceeded under a valid RBI." },
};

const GOVERNING_COPY: Record<Api570IntervalEvaluation["governingTerm"], string> = {
  "half-life": "Half remaining life governs",
  "half-life-short": "Half remaining life governs (RL < 4 yr)",
  "class-maximum": "Class maximum governs",
  "no-rate-class-maximum": "Class maximum (no measurable rate)",
  "injection-limit": "Injection point 3-yr limit governs",
  "short-life-exception": "RL < 4 yr exception — min(RL, 2)",
  "new-service": "New service — 6-month first check",
  none: "—",
};

const SEVERITY_LABEL: Record<Api570FindingSeverity, string> = { pass: "Pass", review: "Review", cui: "CUI", info: "Info", record: "Record", stop: "Stop" };

function severityIcon(severity: Api570FindingSeverity) {
  if (severity === "pass") return <CircleCheck size={15} />;
  if (severity === "stop") return <OctagonAlert size={15} />;
  if (severity === "review" || severity === "cui") return <TriangleAlert size={15} />;
  if (severity === "record") return <ClipboardList size={15} />;
  return <Info size={15} />;
}

function dueLabel(intervalYears: number | null, asOf: { year: number; month: number }): string {
  if (intervalYears === null) return "—";
  const due = addMonthsToYearMonth(asOf.year, asOf.month, intervalYears * 12);
  return `${MONTHS[due.month - 1]} ${due.year}`;
}

function ReferenceBlockView({ block, pipingClass }: { block: ReferenceBlock; pipingClass: Api570PipingClass }) {
  switch (block.kind) {
    case "text": return <p>{block.text}</p>;
    case "note": return <p className="interval-reference-note"><Info size={13} /> {block.text}</p>;
    case "formula": return <p className="interval-reference-formula">{block.text}</p>;
    case "list": return <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
    case "table": return <div className="interval-table-wrap"><table className="interval-table"><thead><tr>{block.head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead><tbody>{block.rows.map((row) => <tr key={row.join("|")} className={block.highlightRow?.(row, { pipingClass }) ? "is-selected" : undefined}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table></div>;
    default: return null;
  }
}

function derivationAlertFor(evaluation: Api570IntervalEvaluation): string | null {
  if (evaluation.mawpCheck && !evaluation.mawpCheck.ok) return "MAWP falls below design pressure at this interval";
  if (evaluation.governingTerm === "new-service") return "New service — 6-month first check governs";
  if (evaluation.governingTerm === "short-life-exception" || evaluation.governingTerm === "half-life-short") return "Remaining life under 4 years governs the interval";
  if (evaluation.mawpCheck?.borderline) return "MAWP at this interval is just at design pressure";
  return null;
}

function findingsAlertFor(evaluation: Api570IntervalEvaluation): string | null {
  const count = (severity: Api570FindingSeverity) => evaluation.findings.filter((finding) => finding.severity === severity).length;
  const parts = [[count("stop"), "stop"], [count("review"), "to review"], [count("cui"), "CUI"]] as const;
  const text = parts.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`).join(" · ");
  return text ? `Needs attention: ${text}` : null;
}

function CollapseHeading({ number, title, description, icon, open, onToggle, alert, controls }: {
  number: string; title: string; description: string; icon: ReactNode; open: boolean; onToggle: () => void; alert: string | null; controls: string;
}) {
  return <button type="button" className={`form-card-heading interval-collapse-toggle${alert ? " has-alert" : ""}`} aria-expanded={open} aria-controls={controls} onClick={onToggle}>
    <div><span>{number}</span><div><h2>{title}</h2><p>{description}</p>{alert && <p className="interval-collapse-meta"><OctagonAlert size={13} /> {alert}</p>}</div></div>
    <span className="interval-collapse-action">{icon}{open ? "Hide" : "Show"}<ChevronDown size={16} /></span>
  </button>;
}

export function Api570IntervalFindings({ value, onChange, context, engineInput, asOf }: {
  value: Api570IntervalSelections | undefined;
  onChange: (next: Api570IntervalSelections) => void;
  context: Api570IntervalContext;
  engineInput: Api570PipingInputSI;
  asOf: { year: number; month: number };
}) {
  const selections = value ?? createApi570IntervalSelections();
  const update = (patch: Partial<Api570IntervalSelections>) => onChange({ ...selections, ...patch });
  const evaluation = useMemo(() => evaluateApi570InspectionInterval(context, selections, engineInput), [context, selections, engineInput]);
  const service = api570ServiceOptionFor(selections.serviceId);
  const [openId, setOpenId] = useState<string | null>("table1");
  // Detail cards start hidden; important items are flagged in red on the heading.
  const [derivationOpen, setDerivationOpen] = useState(false);
  const [findingsOpen, setFindingsOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const relevant = new Set(evaluation.relevantReferenceIds);
  const orderedReference = [...API570_INTERVAL_REFERENCE].sort((a, b) => Number(relevant.has(b.id)) - Number(relevant.has(a.id)) || a.number - b.number);
  const stateCopy = STATE_COPY[evaluation.state];
  const interval = evaluation.thicknessIntervalYears;
  const derivationAlert = derivationAlertFor(evaluation);
  const findingsAlert = findingsAlertFor(evaluation);
  const stopCount = evaluation.findings.filter((finding) => finding.severity === "stop").length;
  const referenceAlert = stopCount > 0 ? "Stop item in the findings — read the sections marked Relevant" : null;

  return <section className="post-repair-assessment interval-findings" aria-labelledby="interval-findings-heading">
    <h2 id="interval-findings-heading" className="post-repair-heading">Inspection interval findings · API 570</h2>
    <div className="calculator-workspace">
      <div className="input-column">
        <section className="form-card">
          <div className="form-card-heading"><div><span>01</span><div><h2>Circuit classification and conditions</h2><p>Selections decide which API 570 interval rules apply. Results above are read only, never changed.</p></div></div><ListChecks size={19} /></div>
          <div className="form-grid">
            <label className="field"><span>Piping class</span><select className="select-control native-select" aria-label="Piping class" value={selections.pipingClass} onChange={(event) => update({ pipingClass: Number(event.target.value) as Api570PipingClass })}>{([1, 2, 3, 4] as const).map((item) => <option key={item} value={item}>Class {item}</option>)}</select><small>{service.suggestedClass === selections.pipingClass ? `Matches the selected service (${service.clause}).` : `Service suggests Class ${service.suggestedClass} (${service.clause}). Record the justification.`}</small></label>
            <label className="field"><span>Service / fluid</span><select className="select-control native-select" aria-label="Service or fluid" value={selections.serviceId} onChange={(event) => { const next = api570ServiceOptionFor(event.target.value); update({ serviceId: next.id, pipingClass: next.suggestedClass }); }}>{([1, 2, 3, 4] as const).map((group) => <optgroup key={group} label={`Class ${group}`}>{API570_SERVICE_OPTIONS.filter((option) => option.suggestedClass === group).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</optgroup>)}</select><small>Selecting a service sets its suggested class. Confirm against operating temperature vs flash / boiling point (6.3.4.1).{service.optionalUnderApi570 ? " Optional under API 570 (1.2.2)." : ""}</small></label>
            <label className="field"><span>Circuit type</span><select className="select-control native-select" aria-label="Circuit type" value={selections.circuitType} onChange={(event) => update({ circuitType: event.target.value as Api570CircuitType })}>{(Object.keys(API570_CIRCUIT_TYPE_LABELS) as Api570CircuitType[]).map((key) => <option key={key} value={key}>{API570_CIRCUIT_TYPE_LABELS[key]}</option>)}</select><small>Special circuits add their own limits and methods.</small></label>
            <label className="field"><span>Interval basis</span><select className="select-control native-select" aria-label="Interval basis" value={selections.basis} onChange={(event) => update({ basis: event.target.value as Api570IntervalSelections["basis"] })}><option value="table1">Conventional — half-life and Table 1</option><option value="rbi">Risk-based inspection (API 580)</option></select><small>{selections.basis === "rbi" ? "RBI due date may exceed Table 1 (6.1.1)." : "API 570 6.3.3 without RBI."}</small></label>
            <label className="field"><span>Insulation</span><select className="select-control native-select" aria-label="Insulation" value={selections.insulated ? "yes" : "no"} onChange={(event) => update({ insulated: event.target.value === "yes" })}><option value="no">Not insulated</option><option value="yes">Insulated</option></select><small>Insulated piping is checked for CUI (5.8, 6.4).</small></label>
            {selections.insulated && <label className="field"><span>Material for CUI</span><select className="select-control native-select" aria-label="Material for CUI" value={selections.cuiMaterial} onChange={(event) => update({ cuiMaterial: event.target.value as Api570CuiMaterial })}><option value="carbon-low-alloy">Carbon / low-alloy steel</option><option value="austenitic-ss">Austenitic stainless steel</option><option value="duplex-ss">Duplex stainless steel</option></select><small>Sets the CUI-susceptible temperature range.</small></label>}
            {selections.insulated && <label className="field"><span>Operating temperature</span><div className="number-control"><input aria-label="Operating temperature (°C)" type="number" inputMode="decimal" step="any" placeholder={formatDisplayNumber(evaluation.operatingTemperatureC)} value={selections.operatingTemperatureC} onChange={(event) => update({ operatingTemperatureC: event.target.value })} /><b>°C</b></div><small>{selections.operatingTemperatureC.trim() ? "Used for the CUI range check." : "Blank uses the design temperature above."}</small></label>}
            {selections.circuitType === "buried" && <label className="field"><span>Soil resistivity</span><select className="select-control native-select" aria-label="Soil resistivity" value={selections.soilResistivity} onChange={(event) => update({ soilResistivity: event.target.value as Api570SoilResistivityBand })}><option value="below-2000">Below 2,000 Ω·cm</option><option value="2000-10000">2,000 – 10,000 Ω·cm</option><option value="above-10000">Above 10,000 Ω·cm</option></select><small>API 570 Table 4.</small></label>}
            {selections.circuitType === "buried" && <label className="field"><span>Cathodic protection</span><select className="select-control native-select" aria-label="Cathodic protection" value={selections.effectiveCathodicProtection ? "yes" : "no"} onChange={(event) => update({ effectiveCathodicProtection: event.target.value === "yes" })}><option value="no">No effective CP</option><option value="yes">Effective CP</option></select><small>Changes the alternate leak test interval.</small></label>}
          </div>
          <div className="interval-options">
            {selections.insulated && <label className="post-repair-check"><input type="checkbox" checked={selections.intermittentService} onChange={(event) => update({ intermittentService: event.target.checked })} />Intermittent service or cycling into the CUI range</label>}
            <label className="post-repair-check"><input type="checkbox" checked={selections.applyShortLifeException} onChange={(event) => update({ applyShortLifeException: event.target.checked })} />Apply the remaining life under 4 years exception (6.3.3)</label>
            <label className="post-repair-check"><input type="checkbox" checked={selections.newServiceUncertainRate} onChange={(event) => update({ newServiceUncertainRate: event.target.checked })} />New service or changed service — corrosion rate not yet established (7.3)</label>
            <label className="post-repair-check"><input type="checkbox" checked={selections.noncontinuousService} onChange={(event) => update({ noncontinuousService: event.target.checked })} />Noncontinuous service (6.3.3)</label>
            <label className="post-repair-check"><input type="checkbox" checked={selections.recentlyReplaced} onChange={(event) => update({ recentlyReplaced: event.target.checked })} />Repaired or in-kind replacement piping (7.4)</label>
          </div>
        </section>

        {evaluation.derivation.length > 0 && <section className={`form-card interval-collapsible${derivationOpen ? " is-open" : ""}`}>
          <CollapseHeading number="02" title="How the interval was derived" description="Each limit with its clause. The lowest applicable limit governs." icon={<CalendarClock size={19} />} open={derivationOpen} onToggle={() => setDerivationOpen(!derivationOpen)} alert={derivationAlert} controls="interval-derivation-body" />
          {derivationOpen && <div id="interval-derivation-body" className="interval-table-wrap"><table className="interval-table"><thead><tr><th>Check</th><th>Rule</th><th>Value</th><th>Clause</th></tr></thead><tbody>{evaluation.derivation.map((row) => <tr key={row.label} className={row.governing ? "is-selected" : undefined}><td>{row.label}</td><td>{row.rule}</td><td>{row.value}</td><td><span className="interval-clause">{row.clause}</span></td></tr>)}</tbody></table></div>}
        </section>}

        <section className={`form-card interval-collapsible${findingsOpen ? " is-open" : ""}`}>
          <CollapseHeading number={evaluation.derivation.length > 0 ? "03" : "02"} title="Applicable code findings" description={`Generated from the results above and your selections · ${evaluation.findings.length} findings.`} icon={<ShieldCheck size={19} />} open={findingsOpen} onToggle={() => setFindingsOpen(!findingsOpen)} alert={findingsAlert} controls="interval-findings-body" />
          {findingsOpen && <div id="interval-findings-body">
            <div className="interval-findings-list">
              {evaluation.findings.map((finding) => <article key={finding.id} className={`interval-finding is-${finding.severity}`}>
                <span className="interval-finding-tag">{severityIcon(finding.severity)}{SEVERITY_LABEL[finding.severity]}</span>
                <div><strong>{finding.title}</strong><p>{finding.detail}</p></div>
                <span className="interval-clause">{finding.clauses}</span>
              </article>)}
            </div>
            {evaluation.notApplicable.length > 0 && <><p className="interval-subheading">Not applicable for this selection</p><div className="interval-chips">{evaluation.notApplicable.map((item) => <span key={item}>{item}</span>)}</div></>}
          </div>}
        </section>

        <section className={`reference-card interval-reference interval-collapsible${referenceOpen ? " is-open" : ""}`}>
          <button type="button" className={`interval-collapse-toggle reference-heading${referenceAlert ? " has-alert" : ""}`} aria-expanded={referenceOpen} aria-controls="interval-reference-body" onClick={() => setReferenceOpen(!referenceOpen)}>
            <div><BookOpen size={18} /><div><span>Original explanatory reference</span><h3>API 570 inspection intervals</h3><p className="interval-collapse-meta">{referenceAlert ? <><OctagonAlert size={13} /> {referenceAlert}</> : `${relevant.size} relevant sections for this result · 5th Ed. · Feb 2024`}</p></div></div>
            <span className="interval-collapse-action">{referenceOpen ? "Hide" : "Show"}<ChevronDown size={16} /></span>
          </button>
          {referenceOpen && <div id="interval-reference-body">
            <p>Relevant sections for this result are marked and listed first. Explanatory wording with clause and printed page citations; no standards text or tables are reproduced.</p>
            <div className="interval-accordion">
              {orderedReference.map((section) => {
                const open = openId === section.id;
                return <div key={section.id} className={`interval-accordion-item${open ? " is-open" : ""}`}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : section.id)}>
                    <b>{String(section.number).padStart(2, "0")}</b><span>{section.title}<small>{section.clauses}</small></span>
                    {relevant.has(section.id) && <em>Relevant</em>}<ChevronDown size={16} />
                  </button>
                  {open && <div className="interval-accordion-body">{section.blocks.map((block, index) => <ReferenceBlockView key={index} block={block} pipingClass={selections.pipingClass} />)}</div>}
                </div>;
              })}
            </div>
          </div>}
        </section>
      </div>

      <aside className="result-column">
        <section className="result-card post-repair-results interval-result" aria-live="polite">
          <div className="result-card-top"><CalendarClock size={17} /> Inspection interval <small>{selections.basis === "rbi" ? "RBI" : `Class ${selections.pipingClass}`}</small></div>
          <div className="result-primary-grid">
            <div className="result-primary"><p>Thickness interval</p><div className="result-primary-value"><strong>{evaluation.state === "owner-defined" ? "Owner" : evaluation.state === "rbi" ? "RBI" : years(interval)}</strong>{interval !== null && <span>yr</span>}</div></div>
            <div className="result-primary"><p>External visual</p><div className="result-primary-value"><strong>{evaluation.state === "owner-defined" ? "Owner" : evaluation.state === "rbi" ? "RBI" : evaluation.state === "below-minimum" || evaluation.state === "incomplete" ? "—" : years(evaluation.externalIntervalYears)}</strong>{evaluation.externalIntervalYears !== null && evaluation.state !== "below-minimum" && evaluation.state !== "incomplete" && evaluation.state !== "rbi" && <span>yr</span>}</div></div>
          </div>
          <div className="result-comparison"><span>Remaining life<strong>{yearsWithUnit(evaluation.remainingLifeYears)}</strong></span><span>Half remaining life<strong>{yearsWithUnit(evaluation.halfLifeYears)}</strong></span></div>
          <div className="result-comparison"><span>Next thickness due<strong>{dueLabel(interval, asOf)}</strong></span><span>Next external due<strong>{evaluation.state === "below-minimum" || evaluation.state === "incomplete" || evaluation.state === "rbi" ? "—" : dueLabel(evaluation.externalIntervalYears, asOf)}</strong></span></div>
          <div className="result-comparison"><span>Max simplified deferral<strong>{evaluation.maxSimplifiedDeferralMonths === null ? "—" : `${formatDisplayNumber(evaluation.maxSimplifiedDeferralMonths)} mo`}</strong></span><span>Governing limit<strong>{GOVERNING_COPY[evaluation.governingTerm]}</strong></span></div>
          {evaluation.buriedIntervals && <div className="result-comparison"><span>Buried inspection<strong>{evaluation.buriedIntervals.inspectionYears} yr</strong></span><span>Alternate leak test<strong>{evaluation.buriedIntervals.leakTestYears} yr</strong></span></div>}
          {evaluation.cuiTargets && <div className="result-comparison"><span>CUI NDE — damaged<strong>≈ {evaluation.cuiTargets.damagedPercent}%</strong></span><span>CUI NDE — undamaged<strong>≈ {evaluation.cuiTargets.undamagedPercent}%</strong></span></div>}
          <div className={`result-status ${stateCopy.tone}`}>{stateCopy.tone === "is-valid" ? <CircleCheck size={18} /> : <TriangleAlert size={18} />}<div><strong>{stateCopy.title}</strong><span>{stateCopy.text} Due dates count from {MONTHS[asOf.month - 1]} {asOf.year}.</span></div></div>
        </section>
        <section className="trace-card"><p className="eyebrow">Basis and limits</p><h3>Interval findings</h3><p className="interval-trace-note">API 570, 5th Edition (Feb 2024). Uses the remaining life, governing corrosion rate and thicknesses from the calculation above without changing them. Wall-loss life is not the sole basis for cracking, creep, HTHA or fatigue. The final interval is the authorized piping inspector's decision.</p></section>
      </aside>
    </div>
  </section>;
}

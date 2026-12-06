import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, CalendarClock, ChevronDown, CircleCheck, ClipboardList, Info, ListChecks, OctagonAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { addMonthsToYearMonth510, createApi510IntervalSelections, evaluateApi510InspectionInterval } from "@api-calc-pro/calc-engine";
import type {
  Api510CuiMaterial,
  Api510EpRiskClass,
  Api510EpVesselType,
  Api510FindingSeverity,
  Api510IntervalBasis,
  Api510IntervalContext,
  Api510IntervalEvaluation,
  Api510IntervalSelections,
  Api510Lining,
  Api510MawpAtThickness,
  Api510PrdService,
} from "@api-calc-pro/calc-engine";
import { formatDisplayNumber } from "../display-precision.ts";
import { API510_INTERVAL_REFERENCE } from "./api510-interval-reference.ts";
import type { Api510ReferenceBlock } from "./api510-interval-reference.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const years = (value: number | null) => (value === null ? "—" : formatDisplayNumber(value));
const yearsWithUnit = (value: number | null) => (value === null ? "—" : `${formatDisplayNumber(value)} yr`);

const STATE_COPY: Record<Api510IntervalEvaluation["state"], { title: string; tone: "is-valid" | "is-manual" | "is-stop" | ""; text: string }> = {
  incomplete: { title: "Waiting for a valid calculation", tone: "", text: "Complete the inputs above to see interval findings." },
  "below-minimum": { title: "At or below minimum thickness", tone: "is-stop", text: "No interval is set. Evaluate (7.4, 7.5) or repair before continued operation." },
  "short-life": { title: "Short remaining life", tone: "is-manual", text: "Remaining life is under 4 years. Plan repair or replacement." },
  acceptable: { title: "Acceptable — continue in service", tone: "is-valid", text: "Intervals set by API 510 Section 6." },
  "acceptable-review": { title: "Acceptable — review items", tone: "is-manual", text: "Intervals set by API 510 Section 6. Review the flagged findings." },
  rbi: { title: "Intervals set by RBI", tone: "", text: "Use the API 580 RBI dates. External RBI interval may not exceed 10 years." },
  "exempt-internal": { title: "Internal inspection exemption claimed", tone: "is-manual", text: "Needs a documented corrosion SME finding (6.5.1.6). External inspection still applies." },
};

const GOVERNING_COPY: Record<Api510IntervalEvaluation["governingTerm"], string> = {
  "half-life": "Half remaining life governs",
  "half-life-short": "Half remaining life (RL < 4 yr)",
  "ten-year": "10-year maximum governs",
  "no-rate-ten-year": "10-year maximum (no measurable rate)",
  "short-life-exception": "RL < 4 yr exception — min(RL, 2)",
  "new-service": "New service — 6-month first check",
  "projected-mawp": "Projected MAWP method",
  "ep-higher": "E&P higher risk — min(½RL, 10)",
  "ep-lower": "E&P lower risk — min(¾RL, 15)",
  "ep-air-receiver": "E&P air receiver — 5 yr",
  "ep-portable": "E&P portable test vessel — 3 yr",
  none: "—",
};

const SEVERITY_LABEL: Record<Api510FindingSeverity, string> = { pass: "Pass", review: "Review", cui: "CUI", info: "Info", record: "Record", stop: "Stop" };

function severityIcon(severity: Api510FindingSeverity) {
  if (severity === "pass") return <CircleCheck size={15} />;
  if (severity === "stop") return <OctagonAlert size={15} />;
  if (severity === "review" || severity === "cui") return <TriangleAlert size={15} />;
  if (severity === "record") return <ClipboardList size={15} />;
  return <Info size={15} />;
}

function dueLabel(intervalYears: number | null, asOf: { year: number; month: number }): string {
  if (intervalYears === null || intervalYears <= 0) return "—";
  const due = addMonthsToYearMonth510(asOf.year, asOf.month, intervalYears * 12);
  return `${MONTHS[due.month - 1]} ${due.year}`;
}

function ReferenceBlockView({ block }: { block: Api510ReferenceBlock }) {
  switch (block.kind) {
    case "text": return <p>{block.text}</p>;
    case "note": return <p className="interval-reference-note"><Info size={13} /> {block.text}</p>;
    case "formula": return <p className="interval-reference-formula">{block.text}</p>;
    case "list": return <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
    case "table": return <div className="interval-table-wrap"><table className="interval-table"><thead><tr>{block.head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead><tbody>{block.rows.map((row) => <tr key={row.join("|")}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table></div>;
    default: return null;
  }
}

function derivationAlertFor(evaluation: Api510IntervalEvaluation): string | null {
  if (evaluation.mawpCheck && !evaluation.mawpCheck.ok) return "Projected MAWP falls below the required value at this interval";
  if (evaluation.governingTerm === "projected-mawp" && (evaluation.internalIntervalYears ?? 0) <= 0) return "No interval satisfies the projected MAWP";
  if (evaluation.thicknessIntervalYears !== null && evaluation.thicknessIntervalYears <= 0.5 && evaluation.internalIntervalYears !== null && evaluation.internalIntervalYears > 0.5) return "New service — 6-month thickness check";
  if (evaluation.governingTerm === "short-life-exception" || evaluation.governingTerm === "half-life-short") return "Remaining life under 4 years governs the interval";
  if (evaluation.mawpCheck?.borderline) return "Projected MAWP is just at the required value";
  return null;
}

function findingsAlertFor(evaluation: Api510IntervalEvaluation): string | null {
  const count = (severity: Api510FindingSeverity) => evaluation.findings.filter((finding) => finding.severity === severity).length;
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

function Check({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: ReactNode }) {
  return <label className="post-repair-check"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{children}</label>;
}

export function Api510IntervalFindings({ value, onChange, context, mawpAt, asOf, pressureUnitLabel, toMpa, designPressureLabel }: {
  value: Api510IntervalSelections | undefined;
  onChange: (next: Api510IntervalSelections) => void;
  context: Api510IntervalContext;
  mawpAt: Api510MawpAtThickness;
  asOf: { year: number; month: number };
  pressureUnitLabel: string;
  toMpa: (value: number) => number;
  designPressureLabel: string;
}) {
  const selections = value ?? createApi510IntervalSelections();
  const update = (patch: Partial<Api510IntervalSelections>) => onChange({ ...selections, ...patch });
  // MAWP and static head are entered in the calculator's pressure unit and passed to the engine in MPa.
  const engineSelections = useMemo<Api510IntervalSelections>(() => {
    const convert = (text: string) => (text.trim() && Number.isFinite(Number(text)) ? String(toMpa(Number(text))) : "");
    return { ...selections, nameplateMawpMpa: convert(selections.nameplateMawpMpa), staticHeadMpa: convert(selections.staticHeadMpa) };
  }, [selections, toMpa]);
  const evaluation = useMemo(() => evaluateApi510InspectionInterval(context, engineSelections, mawpAt), [context, engineSelections, mawpAt]);
  const [openId, setOpenId] = useState<string | null>("intervals");
  const [derivationOpen, setDerivationOpen] = useState(false);
  const [findingsOpen, setFindingsOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const relevant = new Set(evaluation.relevantReferenceIds);
  const orderedReference = [...API510_INTERVAL_REFERENCE].sort((a, b) => Number(relevant.has(b.id)) - Number(relevant.has(a.id)) || a.number - b.number);
  const stateCopy = STATE_COPY[evaluation.state];
  const derivationAlert = derivationAlertFor(evaluation);
  const findingsAlert = findingsAlertFor(evaluation);
  const referenceAlert = evaluation.findings.some((finding) => finding.severity === "stop") ? "Stop item in the findings — read the sections marked Relevant" : null;
  const isRbi = evaluation.state === "rbi";
  const noInterval = evaluation.state === "incomplete" || evaluation.state === "below-minimum";
  const showOnStream = selections.plannedInspection === "on-stream" && selections.basis !== "ep";

  return <section className="post-repair-assessment interval-findings" aria-labelledby="interval-findings-510-heading">
    <h2 id="interval-findings-510-heading" className="post-repair-heading">Inspection interval findings · API 510</h2>
    <div className="calculator-workspace">
      <div className="input-column">
        <section className="form-card">
          <div className="form-card-heading"><div><span>01</span><div><h2>Vessel conditions and interval basis</h2><p>Selections decide which API 510 interval rules apply to {context.componentLabel.toLowerCase()}. Results above are read only, never changed.</p></div></div><ListChecks size={19} /></div>
          <div className="form-grid">
            <label className="field"><span>Interval basis</span><select className="select-control native-select" aria-label="Interval basis" value={selections.basis} onChange={(event) => update({ basis: event.target.value as Api510IntervalBasis })}>
              <option value="conventional">Conventional — half-life and 10 years</option>
              <option value="projected-mawp">Projected MAWP method (6.5.1.5)</option>
              <option value="rbi">Risk-based inspection (API 580)</option>
              <option value="ep">E&amp;P vessel — Section 9 alternative</option>
            </select><small>{selections.basis === "projected-mawp" ? "Longest interval ≤ 10 yr keeping projected MAWP ≥ nameplate + static head." : selections.basis === "ep" ? "Optional Section 9 rules for exploration and production vessels." : selections.basis === "rbi" ? "RBI may exceed Section 6 limits; external ≤ 10 yr." : "API 510 6.4.1, 6.5.1.1 and 6.5.1.2."}</small></label>
            {selections.basis === "ep" ? <>
              <label className="field"><span>E&amp;P vessel type</span><select className="select-control native-select" aria-label="E&P vessel type" value={selections.epVesselType} onChange={(event) => update({ epVesselType: event.target.value as Api510EpVesselType })}><option value="standard">Process vessel (risk class)</option><option value="air-receiver">Air receiver (non-portable)</option><option value="portable-test">Portable well-test vessel</option></select><small>9.2.5.3 and 9.2.6.</small></label>
              {selections.epVesselType === "standard" && <label className="field"><span>E&amp;P risk class</span><select className="select-control native-select" aria-label="E&P risk class" value={selections.epRiskClass} onChange={(event) => update({ epRiskClass: event.target.value as Api510EpRiskClass })}><option value="higher">Higher risk</option><option value="lower">Lower risk</option></select><small>Unclassified vessels follow higher-risk rules.</small></label>}
            </> : <label className="field"><span>Next inspection type</span><select className="select-control native-select" aria-label="Next inspection type" value={selections.plannedInspection} onChange={(event) => update({ plannedInspection: event.target.value as Api510IntervalSelections["plannedInspection"] })}><option value="internal">Internal inspection</option><option value="on-stream">On-stream in lieu of internal</option></select><small>{selections.plannedInspection === "on-stream" ? "Checked against the 6.5.2.1 conditions below." : "Choose on-stream to check substitution."}</small></label>}
            <label className="field"><span>Nameplate / rerated MAWP</span><div className="number-control"><input aria-label={`Nameplate or rerated MAWP (${pressureUnitLabel})`} type="number" inputMode="decimal" step="any" placeholder={`${designPressureLabel} (design)`} value={selections.nameplateMawpMpa} onChange={(event) => update({ nameplateMawpMpa: event.target.value })} /><b>{pressureUnitLabel}</b></div><small>Blank uses the design pressure above. Used for the projected MAWP check.</small></label>
            <label className="field"><span>Static head at component</span><div className="number-control"><input aria-label={`Static head (${pressureUnitLabel})`} type="number" inputMode="decimal" step="any" placeholder="0" value={selections.staticHeadMpa} onChange={(event) => update({ staticHeadMpa: event.target.value })} /><b>{pressureUnitLabel}</b></div><small>Added to the MAWP the projection must meet (6.5.1.5).</small></label>
            <label className="field"><span>Internal lining</span><select className="select-control native-select" aria-label="Internal lining" value={selections.lining} onChange={(event) => update({ lining: event.target.value as Api510Lining })}><option value="none">None</option><option value="integral">Cladding / weld overlay</option><option value="non-integral">Strip or plate lining</option><option value="nonmetallic">Rubber / nonmetallic lining</option></select><small>Strip or plate lining bars on-stream substitution.</small></label>
            <label className="field"><span>PRD service</span><select className="select-control native-select" aria-label="PRD service" value={selections.prdService} onChange={(event) => update({ prdService: event.target.value as Api510PrdService })}><option value="typical">Typical process service</option><option value="clean">Clean, nonfouling, noncorrosive</option><option value="none">No PRD on this vessel</option></select><small>6.6.3.2 test and inspection interval.</small></label>
            <label className="field"><span>Insulation</span><select className="select-control native-select" aria-label="Insulation" value={selections.insulated ? "yes" : "no"} onChange={(event) => update({ insulated: event.target.value === "yes" })}><option value="no">Not insulated</option><option value="yes">Insulated</option></select><small>Insulated vessels are checked for CUI (5.5.6).</small></label>
            {selections.insulated && <label className="field"><span>Material for CUI</span><select className="select-control native-select" aria-label="Material for CUI" value={selections.cuiMaterial} onChange={(event) => update({ cuiMaterial: event.target.value as Api510CuiMaterial })}><option value="carbon-low-alloy">Carbon / low-alloy steel</option><option value="austenitic-ss">Austenitic stainless steel</option><option value="duplex-ss">Duplex stainless steel</option></select><small>Sets the CUI-susceptible temperature range.</small></label>}
            {selections.insulated && <label className="field"><span>Operating temperature</span><div className="number-control"><input aria-label="Operating temperature (°C)" type="number" inputMode="decimal" step="any" placeholder={formatDisplayNumber(evaluation.operatingTemperatureC)} value={selections.operatingTemperatureC} onChange={(event) => update({ operatingTemperatureC: event.target.value })} /><b>°C</b></div><small>{selections.operatingTemperatureC.trim() ? "Used for the CUI range check." : "Blank uses the design temperature above."}</small></label>}
          </div>
          <div className="interval-options">
            {selections.insulated && <Check checked={selections.intermittentService} onChange={(v) => update({ intermittentService: v })}>Intermittent service or penetrations cycling into the CUI range</Check>}
            <Check checked={selections.fireproofed} onChange={(v) => update({ fireproofed: v })}>Fireproofing on shell or supports (5.5.6.4)</Check>
            <Check checked={selections.applyShortLifeException} onChange={(v) => update({ applyShortLifeException: v })}>Apply the remaining life under 4 years exception (6.5.1.1)</Check>
            <Check checked={selections.newServiceUncertainRate} onChange={(v) => update({ newServiceUncertainRate: v })}>New vessel or changed service — corrosion rate not yet established (7.1.2)</Check>
            <Check checked={selections.noncontinuousService} onChange={(v) => update({ noncontinuousService: v })}>Noncontinuous service (6.5.1.4)</Check>
            {selections.basis === "conventional" && <Check checked={selections.thinningMonitoredExternally} onChange={(v) => update({ thinningMonitoredExternally: v })}>Thinning can be monitored externally (6.5.1.1)</Check>}
            {selections.basis === "conventional" && <Check checked={selections.noCredibleInternalDamage} onChange={(v) => update({ noCredibleInternalDamage: v })}>Corrosion SME documented no credible internal damage (6.5.1.6)</Check>}
            <Check checked={selections.cyclicService} onChange={(v) => update({ cyclicService: v })}>Cyclic service — fatigue (5.4.4)</Check>
            <Check checked={selections.hfAlkylation} onChange={(v) => update({ hfAlkylation: v })}>HF alkylation service (5.4.5)</Check>
            <Check checked={selections.buried} onChange={(v) => update({ buried: v })}>Buried vessel (5.5.4.2)</Check>
          </div>
          {showOnStream && <>
            <p className="interval-subheading">On-stream in lieu of internal — 6.5.2.1 ({selections.entryImpossible ? "entry not possible" : `${evaluation.onStreamChecks.filter((check) => check.met).length} of 7 met`})</p>
            <div className="interval-options">
              <Check checked={selections.entryImpossible} onChange={(v) => update({ entryImpossible: v })}>Size or configuration makes entry physically impossible (6.5.2.1 a)</Check>
              {!selections.entryImpossible && evaluation.onStreamChecks.map((check) => check.automatic
                ? <p key={check.id} className={`interval-auto-check${check.met ? " is-met" : ""}`}>{check.met ? <CircleCheck size={14} /> : <OctagonAlert size={14} />}{check.label} <span className="interval-clause">{check.clause} · from results</span></p>
                : <Check key={check.id} checked={check.met} onChange={(v) => update({ [({ history: "fiveYearsSameService", external: "noQuestionableExternal", creep: "belowCreepRange", cracking: "noEnvironmentalCracking" } as const)[check.id as "history" | "external" | "creep" | "cracking"]]: v })}>{check.label} ({check.clause})</Check>)}
            </div>
          </>}
        </section>

        {evaluation.derivation.length > 0 && <section className={`form-card interval-collapsible${derivationOpen ? " is-open" : ""}`}>
          <CollapseHeading number="02" title="How the interval was derived" description="Each limit with its clause. The lowest applicable limit governs." icon={<CalendarClock size={19} />} open={derivationOpen} onToggle={() => setDerivationOpen(!derivationOpen)} alert={derivationAlert} controls="interval-510-derivation-body" />
          {derivationOpen && <div id="interval-510-derivation-body" className="interval-table-wrap"><table className="interval-table"><thead><tr><th>Check</th><th>Rule</th><th>Value</th><th>Clause</th></tr></thead><tbody>{evaluation.derivation.map((row) => <tr key={row.label} className={row.governing ? "is-selected" : undefined}><td>{row.label}</td><td>{row.rule}</td><td>{row.value}</td><td><span className="interval-clause">{row.clause}</span></td></tr>)}</tbody></table></div>}
        </section>}

        <section className={`form-card interval-collapsible${findingsOpen ? " is-open" : ""}`}>
          <CollapseHeading number={evaluation.derivation.length > 0 ? "03" : "02"} title="Applicable code findings" description={`Generated from the results above and your selections · ${evaluation.findings.length} findings.`} icon={<ShieldCheck size={19} />} open={findingsOpen} onToggle={() => setFindingsOpen(!findingsOpen)} alert={findingsAlert} controls="interval-510-findings-body" />
          {findingsOpen && <div id="interval-510-findings-body">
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
            <div><BookOpen size={18} /><div><span>Original explanatory reference</span><h3>API 510 inspection intervals</h3><p className="interval-collapse-meta">{referenceAlert ? <><OctagonAlert size={13} /> {referenceAlert}</> : `${relevant.size} relevant sections for this result · 11th Ed. · Oct 2022`}</p></div></div>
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
                  {open && <div className="interval-accordion-body">{section.blocks.map((block, index) => <ReferenceBlockView key={index} block={block} />)}</div>}
                </div>;
              })}
            </div>
          </div>}
        </section>
      </div>

      <aside className="result-column">
        <section className="result-card post-repair-results interval-result" aria-live="polite">
          <div className="result-card-top"><CalendarClock size={17} /> Inspection intervals <small>{selections.basis === "ep" ? "Section 9" : selections.basis === "rbi" ? "RBI" : selections.basis === "projected-mawp" ? "Projected MAWP" : "Section 6"}</small></div>
          <div className="result-primary-grid">
            <div className="result-primary"><p>{selections.plannedInspection === "on-stream" && selections.basis !== "ep" ? "On-stream / internal" : "Internal / on-stream"}</p><div className="result-primary-value"><strong>{isRbi ? "RBI" : evaluation.state === "exempt-internal" ? "Exempt" : years(evaluation.internalIntervalYears)}</strong>{evaluation.internalIntervalYears !== null && !isRbi && <span>yr</span>}</div></div>
            <div className="result-primary"><p>External visual</p><div className="result-primary-value"><strong>{noInterval ? "—" : isRbi ? "≤ 10" : years(evaluation.externalIntervalYears)}</strong>{!noInterval && evaluation.externalIntervalYears !== null && <span>yr</span>}</div></div>
          </div>
          <div className="result-comparison"><span>Remaining life<strong>{yearsWithUnit(evaluation.remainingLifeYears)}</strong></span><span>Thickness interval<strong>{isRbi ? "RBI" : yearsWithUnit(evaluation.thicknessIntervalYears)}</strong></span></div>
          <div className="result-comparison"><span>Next internal / on-stream due<strong>{isRbi ? "—" : dueLabel(evaluation.internalIntervalYears, asOf)}</strong></span><span>Next external due<strong>{noInterval || isRbi ? "—" : dueLabel(evaluation.externalIntervalYears, asOf)}</strong></span></div>
          <div className="result-comparison"><span>Max simplified deferral<strong>{evaluation.maxSimplifiedDeferralMonths === null ? "—" : `${formatDisplayNumber(evaluation.maxSimplifiedDeferralMonths)} mo`}</strong></span><span>Governing limit<strong>{GOVERNING_COPY[evaluation.governingTerm]}</strong></span></div>
          {(evaluation.prdIntervalYears !== null || evaluation.mawpCheck) && <div className="result-comparison"><span>PRD test interval<strong>{evaluation.prdIntervalYears === null ? "—" : `≤ ${evaluation.prdIntervalYears} yr`}</strong></span><span>Projected MAWP<strong>{evaluation.mawpCheck ? `${formatDisplayNumber(evaluation.mawpCheck.mawpMpa)} MPa ${evaluation.mawpCheck.ok ? "✓" : "✗"}` : "—"}</strong></span></div>}
          {showOnStream && <div className="result-comparison"><span>On-stream substitution<strong>{evaluation.onStreamEligible ? "Permitted" : "Not shown — internal"}</strong></span><span>Basis<strong>{selections.entryImpossible ? "Entry impossible" : `${evaluation.onStreamChecks.filter((check) => check.met).length} / 7 conditions`}</strong></span></div>}
          <div className={`result-status ${stateCopy.tone}`}>{stateCopy.tone === "is-valid" ? <CircleCheck size={18} /> : <TriangleAlert size={18} />}<div><strong>{stateCopy.title}</strong><span>{stateCopy.text} Due dates count from {MONTHS[asOf.month - 1]} {asOf.year}.</span></div></div>
        </section>
        <section className="trace-card"><p className="eyebrow">Basis and limits</p><h3>Interval findings</h3><p className="interval-trace-note">API 510, 11th Edition (Oct 2022). Uses the remaining life, governing corrosion rate and thicknesses from the calculation above without changing them. Intervals apply to this component; the vessel's limiting component governs. Wall-loss life is not the sole basis for cracking, HTHA, creep or fatigue. The final interval is the inspector's decision.</p></section>
      </aside>
    </div>
  </section>;
}

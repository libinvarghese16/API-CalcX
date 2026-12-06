import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, CalendarClock, ChevronDown, CircleCheck, ClipboardList, Info, ListChecks, OctagonAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { API653_DEFERRAL_CONDITIONS, addMonthsToYearMonth653, createApi653IntervalSelections, evaluateApi653InspectionInterval } from "@api-calc-pro/calc-engine";
import type { Api653BottomLining, Api653FindingSeverity, Api653IntervalContext, Api653IntervalEvaluation, Api653IntervalSelections } from "@api-calc-pro/calc-engine";
import { formatDisplayNumber } from "../display-precision.ts";
import { API653_INTERVAL_REFERENCE } from "./api653-interval-reference.ts";
import type { Api653ReferenceBlock } from "./api653-interval-reference.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const years = (value: number | null) => (value === null ? "—" : formatDisplayNumber(value));
const SEVERITY_LABEL: Record<Api653FindingSeverity, string> = { pass: "Pass", review: "Review", info: "Info", record: "Record", stop: "Stop" };

const STATE_COPY: Record<Api653IntervalEvaluation["state"], { title: string; tone: "is-valid" | "is-manual" | "is-stop" | ""; text: string }> = {
  incomplete: { title: "Waiting for a valid calculation", tone: "", text: "Complete the inputs above to see interval findings." },
  "below-minimum": { title: "At or below minimum thickness", tone: "is-stop", text: "No interval is set. Repair, replace or evaluate before continued service." },
  acceptable: { title: "Acceptable — continue in service", tone: "is-valid", text: "Intervals set by API 653 Section 6." },
  "acceptable-review": { title: "Acceptable — review items", tone: "is-manual", text: "Intervals set by API 653 Section 6. Review the flagged findings." },
  "action-required": { title: "Action required", tone: "is-stop", text: "A stop finding applies to this selection. Open the code findings below." },
  rbi: { title: "Internal interval set by RBI", tone: "", text: "Use the API RP 580 RBI date; review the RBI at least every 10 years." },
};

const GOVERNING_COPY: Record<Api653IntervalEvaluation["internalGoverning"], string> = {
  "rca-4n": "RCA/4N governs", "five-year": "5-year maximum", "rca-2n": "RCA/2N governs", "fifteen-year": "15-year maximum", "rate-unknown": "Rate unknown — 5 yr",
  "initial-table-6-1": "Table 6.1 — 10 yr + credits", "initial-cap": "Initial cap (20 / 30 yr)", "initial-bottom-life": "Measured bottom life", "critical-zone": "Critical zone (4.4.5.4)", "bottom-life": "MRT limit (bottom life)", "subsequent-cap": "Maximum (20 / 30 yr)", rbi: "RBI", none: "—",
};

function severityIcon(severity: Api653FindingSeverity) {
  if (severity === "pass") return <CircleCheck size={15} />;
  if (severity === "stop") return <OctagonAlert size={15} />;
  if (severity === "review") return <TriangleAlert size={15} />;
  if (severity === "record") return <ClipboardList size={15} />;
  return <Info size={15} />;
}

function dueLabel(intervalYears: number | null, asOf: { year: number; month: number }): string {
  if (intervalYears === null || intervalYears <= 0) return "—";
  const due = addMonthsToYearMonth653(asOf.year, asOf.month, intervalYears * 12);
  return `${MONTHS[due.month - 1]} ${due.year}`;
}

function ReferenceBlockView({ block }: { block: Api653ReferenceBlock }) {
  switch (block.kind) {
    case "text": return <p>{block.text}</p>;
    case "note": return <p className="interval-reference-note"><Info size={13} /> {block.text}</p>;
    case "formula": return <p className="interval-reference-formula">{block.text}</p>;
    case "list": return <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
    case "table": return <div className="interval-table-wrap"><table className="interval-table"><thead><tr>{block.head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead><tbody>{block.rows.map((row) => <tr key={row.join("|")}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table></div>;
    default: return null;
  }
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

function derivationAlertFor(evaluation: Api653IntervalEvaluation): string | null {
  if (evaluation.findings.some((f) => f.id === "mrt-below")) return "Projected MRT falls below the minimum at this interval";
  if (evaluation.findings.some((f) => f.id === "critical-zone-below")) return "Critical zone is at or below its minimum";
  if (evaluation.internalGoverning === "critical-zone") return "Critical zone governs the internal interval";
  if (evaluation.findings.some((f) => f.id === "initial-not-applicable")) return "Initial interval does not fit a tank with inspection history";
  if (evaluation.internalGoverning === "initial-bottom-life") return "Measured bottom life governs over Table 6.1";
  if (evaluation.externalGoverning === "rca-4n" && (evaluation.externalIntervalYears ?? 5) < 2) return "Shell RCA/4N gives an external interval under 2 years";
  if (evaluation.internalGoverning === "bottom-life" && (evaluation.internalIntervalYears ?? 99) < 5) return "Bottom life governs the internal interval (under 5 years)";
  if (evaluation.utGoverning === "rate-unknown") return "Shell corrosion rate unknown — 5-year limits apply";
  return null;
}

function findingsAlertFor(evaluation: Api653IntervalEvaluation): string | null {
  const count = (severity: Api653FindingSeverity) => evaluation.findings.filter((finding) => finding.severity === severity).length;
  const parts = [[count("stop"), "stop"], [count("review"), "to review"]] as const;
  const text = parts.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`).join(" · ");
  return text ? `Needs attention: ${text}` : null;
}

export function Api653IntervalFindings({ value, onChange, context, asOf }: {
  value: Api653IntervalSelections | undefined;
  onChange: (next: Api653IntervalSelections) => void;
  context: Api653IntervalContext;
  asOf: { year: number; month: number };
}) {
  const selections = value ?? createApi653IntervalSelections();
  const update = (patch: Partial<Api653IntervalSelections>) => onChange({ ...selections, ...patch });
  const evaluation = useMemo(() => evaluateApi653InspectionInterval(context, selections), [context, selections]);
  const [openId, setOpenId] = useState<string | null>("intervals");
  const [derivationOpen, setDerivationOpen] = useState(false);
  const [findingsOpen, setFindingsOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const relevant = new Set(evaluation.relevantReferenceIds);
  const orderedReference = [...API653_INTERVAL_REFERENCE].sort((a, b) => Number(relevant.has(b.id)) - Number(relevant.has(a.id)) || a.number - b.number);
  const stateCopy = STATE_COPY[evaluation.state];
  const derivationAlert = derivationAlertFor(evaluation);
  const findingsAlert = findingsAlertFor(evaluation);
  const referenceAlert = evaluation.findings.some((finding) => finding.severity === "stop") ? "Stop item in the findings — read the sections marked Relevant" : null;
  const isShell = context.component === "shell" || context.component === "nozzle";
  const isBottom = context.component === "bottom" || context.component === "annular";
  const noInterval = evaluation.state === "incomplete" || evaluation.state === "below-minimum";
  const toggleDeferral = (id: string, checked: boolean) => update({ deferralChecks: checked ? [...new Set([...selections.deferralChecks, id])] : selections.deferralChecks.filter((item) => item !== id) });

  return <section className="post-repair-assessment interval-findings" aria-labelledby="interval-findings-653-heading">
    <h2 id="interval-findings-653-heading" className="post-repair-heading">Inspection interval findings · API 653</h2>
    <div className="calculator-workspace">
      <div className="input-column">
        <section className="form-card">
          <div className="form-card-heading"><div><span>01</span><div><h2>Tank conditions and interval basis</h2><p>Selections decide which API 653 interval rules apply to the {context.componentLabel.toLowerCase()}. Results above are read only, never changed.</p></div></div><ListChecks size={19} /></div>
          <div className="form-grid">
            {isBottom && <>
              <label className="field"><span>Interval basis</span><select className="select-control native-select" aria-label="Interval basis" value={selections.basis} onChange={(event) => update({ basis: event.target.value as Api653IntervalSelections["basis"] })}><option value="conventional">Conventional — Table 6.1 / MRT</option><option value="rbi">Risk-based inspection (API RP 580)</option></select><small>{selections.basis === "rbi" ? "6.4.2.1.2 and 6.4.2.2.2; RBI reviewed ≤ 10 yr." : "6.4.2.1.1 and 6.4.2.2.1."}</small></label>
              <label className="field"><span>Internal inspection</span><select className="select-control native-select" aria-label="Internal inspection stage" value={selections.internalStage} onChange={(event) => update({ internalStage: event.target.value as Api653IntervalSelections["internalStage"] })}><option value="subsequent">Subsequent — measured corrosion rate</option><option value="initial">Initial — new tank or new bottom</option></select><small>{selections.internalStage === "initial" ? "10 years plus Table 6.1 credits." : "Interval to the MRT limit (4.4.5.1)."}</small></label>
              <label className="field"><span>Release prevention barrier</span><select className="select-control native-select" aria-label="Release prevention barrier" value={selections.releasePreventionBarrier ? "yes" : "no"} onChange={(event) => update({ releasePreventionBarrier: event.target.value === "yes" })}><option value="no">No RPB — 20-year maximum</option><option value="yes">RPB (API 650 Annex I) — 30-year maximum</option></select><small>Sets the internal interval cap.</small></label>
              <label className="field"><span>Bottom lining</span><select className="select-control native-select" aria-label="Bottom lining" value={selections.lining} onChange={(event) => update({ lining: event.target.value as Api653BottomLining })}><option value="none">None</option><option value="thin-film">Thin-film / unreinforced thick-film (+2 yr)</option><option value="reinforced">Thick-film reinforced (+5 yr)</option></select><small>Table 6.1 credit when installed per API RP 652.</small></label>
              {selections.internalStage === "initial" && selections.basis === "conventional" && selections.thicknessCredit && <>
                <label className="field"><span>Initial bottom thickness</span><div className="number-control"><input aria-label="Initial bottom thickness (mm)" type="number" inputMode="decimal" step="any" placeholder={formatDisplayNumber(context.originalThicknessMm)} value={selections.initialBottomThicknessMm} onChange={(event) => update({ initialBottomThicknessMm: event.target.value })} /><b>mm</b></div><small>Blank uses the original thickness above. Credit above 6.0 mm.</small></label>
                <label className="field"><span>Credit corrosion rate</span><div className="number-control"><input aria-label="Credit corrosion rate (mm/yr)" type="number" inputMode="decimal" step="any" placeholder="0.375" value={selections.creditRateMmPerYear} onChange={(event) => update({ creditRateMmPerYear: event.target.value })} /><b>mm/yr</b></div><small>Default 0.375 mm/yr, or a similar-service rate (Annex H).</small></label>
              </>}
            </>}
            {isShell && <label className="field"><span>Shell corrosion rate</span><select className="select-control native-select" aria-label="Shell corrosion rate status" value={selections.shellRateUnknown ? "unknown" : "known"} onChange={(event) => update({ shellRateUnknown: event.target.value === "unknown" })}><option value="known">Known — use the rate above</option><option value="unknown">Not known — 5-year limits</option></select><small>6.3.3.2 (a) and (b).</small></label>}
            <label className="field"><span>Insulation</span><select className="select-control native-select" aria-label="Insulation" value={selections.insulated ? "yes" : "no"} onChange={(event) => update({ insulated: event.target.value === "yes" })}><option value="no">Not insulated</option><option value="yes">Insulated tank</option></select><small>6.3.2.2.</small></label>
          </div>
          <div className="interval-options">
            {isBottom && <>
              <Check checked={selections.cathodicProtection} onChange={(v) => update({ cathodicProtection: v })}>Soil-side cathodic protection per API RP 651 (Table 6.1 iii · 6.3.4)</Check>
              {selections.internalStage === "initial" && selections.basis === "conventional" && <Check checked={selections.thicknessCredit} onChange={(v) => update({ thicknessCredit: v })}>Initial bottom thicker than 6.0 mm — thickness credit (Table 6.1 v)</Check>}
              <Check checked={selections.stainlessBottom} onChange={(v) => update({ stainlessBottom: v })}>Stainless bottom (Annex SC with S or X), low-risk environments (Table 6.1 vi)</Check>
              <Check checked={selections.newBottomWithHistory} onChange={(v) => update({ newBottomWithHistory: v })}>New bottom using previous-bottom data — subsequent rules (6.4.2.1 a–d)</Check>
              {selections.basis === "rbi" && <Check checked={selections.productExemptFromCap} onChange={(v) => update({ productExemptFromCap: v })}>Viscous product solidifying below 43 °C, or non-hazardous product (6.4.2.1.2)</Check>}
              <Check checked={selections.inServiceBottomInspection} onChange={(v) => update({ inServiceBottomInspection: v })}>In-service robotic bottom inspection (6.4.1.2)</Check>
              <Check checked={selections.externalBottomAccess} onChange={(v) => update({ externalBottomAccess: v })}>Bottom thickness measured from external access (6.5)</Check>
            </>}
            {context.component === "roof" && <Check checked={selections.floatingRoof} onChange={(v) => update({ floatingRoof: v })}>Floating roof (4.2.4)</Check>}
            <Check checked={selections.changeOfService} onChange={(v) => update({ changeOfService: v })}>Change of service (6.2.1 l · Annex H)</Check>
          </div>
          {isBottom && evaluation.maxStandardDeferralMonths !== null && <>
            <p className="interval-subheading">Standard internal deferral — 6.4.3.1 ({selections.deferralChecks.length} of 10 met)</p>
            <div className="interval-options">{API653_DEFERRAL_CONDITIONS.map((condition) => <Check key={condition.id} checked={selections.deferralChecks.includes(condition.id)} onChange={(v) => toggleDeferral(condition.id, v)}>{condition.label} ({condition.clause})</Check>)}</div>
          </>}
        </section>

        {evaluation.derivation.length > 0 && <section className={`form-card interval-collapsible${derivationOpen ? " is-open" : ""}`}>
          <CollapseHeading number="02" title="How the interval was derived" description="Each limit with its clause. The lowest applicable limit governs." icon={<CalendarClock size={19} />} open={derivationOpen} onToggle={() => setDerivationOpen(!derivationOpen)} alert={derivationAlert} controls="interval-653-derivation-body" />
          {derivationOpen && <div id="interval-653-derivation-body" className="interval-table-wrap"><table className="interval-table"><thead><tr><th>Check</th><th>Rule</th><th>Value</th><th>Clause</th></tr></thead><tbody>{evaluation.derivation.map((row, index) => <tr key={`${row.label}-${index}`} className={row.governing ? "is-selected" : undefined}><td>{row.label}</td><td>{row.rule}</td><td>{row.value}</td><td><span className="interval-clause">{row.clause}</span></td></tr>)}</tbody></table></div>}
        </section>}

        <section className={`form-card interval-collapsible${findingsOpen ? " is-open" : ""}`}>
          <CollapseHeading number={evaluation.derivation.length > 0 ? "03" : "02"} title="Applicable code findings" description={`Generated from the results above and your selections · ${evaluation.findings.length} findings.`} icon={<ShieldCheck size={19} />} open={findingsOpen} onToggle={() => setFindingsOpen(!findingsOpen)} alert={findingsAlert} controls="interval-653-findings-body" />
          {findingsOpen && <div id="interval-653-findings-body">
            <div className="interval-findings-list">
              {evaluation.findings.map((finding) => <article key={finding.id} className={`interval-finding is-${finding.severity}`}>
                <span className="interval-finding-tag">{severityIcon(finding.severity)}{SEVERITY_LABEL[finding.severity]}</span>
                <div><strong>{finding.title}</strong><p>{finding.detail}</p></div>
                <span className="interval-clause">{finding.clauses}</span>
              </article>)}
            </div>
            {evaluation.notApplicable.length > 0 && <><p className="interval-subheading">Not applicable for this component</p><div className="interval-chips">{evaluation.notApplicable.map((item) => <span key={item}>{item}</span>)}</div></>}
          </div>}
        </section>

        <section className={`reference-card interval-reference interval-collapsible${referenceOpen ? " is-open" : ""}`}>
          <button type="button" className={`interval-collapse-toggle reference-heading${referenceAlert ? " has-alert" : ""}`} aria-expanded={referenceOpen} aria-controls="interval-reference-body" onClick={() => setReferenceOpen(!referenceOpen)}>
            <div><BookOpen size={18} /><div><span>Original explanatory reference</span><h3>API 653 inspection intervals</h3><p className="interval-collapse-meta">{referenceAlert ? <><OctagonAlert size={13} /> {referenceAlert}</> : `${relevant.size} relevant sections for this result · 5th Ed. + Add. 4 (2025)`}</p></div></div>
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
          <div className="result-card-top"><CalendarClock size={17} /> Inspection intervals <small>{context.componentLabel}</small></div>
          <div className="result-primary-grid">
            {isBottom
              ? <div className="result-primary"><p>Internal inspection</p><div className="result-primary-value"><strong>{evaluation.state === "rbi" ? "RBI" : years(evaluation.internalIntervalYears)}</strong>{evaluation.internalIntervalYears !== null && <span>yr</span>}</div></div>
              : isShell
                ? <div className="result-primary"><p>Shell UT thickness</p><div className="result-primary-value"><strong>{years(evaluation.utIntervalYears)}</strong>{evaluation.utIntervalYears !== null && <span>yr</span>}</div></div>
                : <div className="result-primary"><p>Routine in-service</p><div className="result-primary-value"><strong>{noInterval ? "—" : "1"}</strong>{!noInterval && <span>mo</span>}</div></div>}
            <div className="result-primary"><p>External visual</p><div className="result-primary-value"><strong>{years(evaluation.externalIntervalYears)}</strong>{evaluation.externalIntervalYears !== null && <span>yr</span>}</div></div>
          </div>
          <div className="result-comparison"><span>Remaining life<strong>{evaluation.remainingLifeOpenEnded ? "Open-ended" : evaluation.remainingLifeYears === null ? "—" : `${formatDisplayNumber(evaluation.remainingLifeYears)} yr`}</strong></span><span>Routine in-service<strong>{noInterval ? "—" : "Monthly"}</strong></span></div>
          <div className="result-comparison"><span>{isBottom ? "Next internal due" : isShell ? "Next shell UT due" : "Next routine check"}<strong>{dueLabel(isBottom ? evaluation.internalIntervalYears : isShell ? evaluation.utIntervalYears : noInterval ? null : 1 / 12, asOf)}</strong></span><span>Next external due<strong>{dueLabel(evaluation.externalIntervalYears, asOf)}</strong></span></div>
          <div className="result-comparison"><span>Governing limit<strong>{isBottom ? GOVERNING_COPY[evaluation.internalGoverning] : GOVERNING_COPY[isShell ? evaluation.utGoverning : evaluation.externalGoverning]}</strong></span><span>{isBottom ? "Standard deferral" : "External basis"}<strong>{isBottom ? (evaluation.maxStandardDeferralMonths === null ? "—" : `${formatDisplayNumber(evaluation.maxStandardDeferralMonths)} mo${evaluation.deferralEligible ? " ✓" : ""}`) : GOVERNING_COPY[evaluation.externalGoverning]}</strong></span></div>
          {isBottom && evaluation.projectedMrtMm !== null && <div className="result-comparison"><span>Projected MRT<strong>{formatDisplayNumber(evaluation.projectedMrtMm)} mm</strong></span><span>Internal cap<strong>{evaluation.internalCapYears} yr</strong></span></div>}
          <div className={`result-status ${stateCopy.tone}`}>{stateCopy.tone === "is-valid" ? <CircleCheck size={18} /> : <TriangleAlert size={18} />}<div><strong>{stateCopy.title}</strong><span>{stateCopy.text} Due dates count from {MONTHS[asOf.month - 1]} {asOf.year}.</span></div></div>
        </section>
        <section className="trace-card"><p className="eyebrow">Basis and limits</p><h3>Interval findings</h3><p className="interval-trace-note">API 653, 5th Edition with Addendum 4 (July 2025). Uses the thicknesses, corrosion rates and remaining life from the calculation above without changing them. The tank's shortest interval across shell, bottom and roof governs. Settlement, brittle fracture and leakage can need earlier action. The final interval is the authorized inspector's decision.</p></section>
      </aside>
    </div>
  </section>;
}

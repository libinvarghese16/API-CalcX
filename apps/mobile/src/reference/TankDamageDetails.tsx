import { useEffect, useState } from "react";
import { API571_DATA_URL, API571_SECTION_DEFINITIONS, parseApi571DamageMechanisms, type Api571DamageMechanism } from "../api571/api571-damage-mechanisms.ts";
import { damageGuidance, type DamageGuidance } from "./tank-damage-guidance.ts";
import { damageFocusFor } from "./tank-damage-focus.ts";

type Mechanism = { id: string; name: string; api571: string | null; screening: string };

let api571Request: Promise<Map<string, Api571DamageMechanism>> | null = null;
function loadApi571(): Promise<Map<string, Api571DamageMechanism>> {
 api571Request ??= fetch(API571_DATA_URL)
  .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.json(); })
  .then(data => new Map(parseApi571DamageMechanisms(data).map(article => [article.id, article])))
  .catch(error => { api571Request = null; throw error; });
 return api571Request;
}

const sections = [
 { key: "criticalFactors", label: "Critical factors" },
 { key: "appearance", label: "Appearance or morphology of damage" },
 { key: "mitigation", label: "How to mitigate" },
 { key: "inspection", label: "Inspection and monitoring" },
] as const;

function Api571Article({ id, article, failed }: { id: string; article?: Api571DamageMechanism; failed: boolean }) {
 return <details className="damage-api571">
  <summary>API RP 571 §{id}{article ? ` — ${article.title}` : ""} <span>full article</span></summary>
  {article ? API571_SECTION_DEFINITIONS.map(({ key, label }) => article.sections[key].length > 0 && <section key={key}>
   <h4>{label}</h4>
   <ul className="reference-checklist">{article.sections[key].map((item, index) => <li key={index}>{item}</li>)}</ul>
  </section>) : <p role="status">{failed ? "The API 571 article could not be loaded. Open it from Calculators → API 571 damage mechanisms." : "Loading the API 571 article…"}</p>}
 </details>;
}

type GuidanceSource = { guidance: Record<string, DamageGuidance>; focusFor: (partId: string, mechanismId: string) => string | undefined };

function DamageCard({ partId, mechanism, articles, failed, source }: { partId: string; mechanism: Mechanism; articles: Map<string, Api571DamageMechanism> | null; failed: boolean; source: GuidanceSource }) {
 const guide = source.guidance[mechanism.id];
 const focus = source.focusFor(partId, mechanism.id);
 if (!guide) return null;
 return <details className="reference-card damage-card" id={`damage-${mechanism.id}`} open>
  <summary>
   <span className="eyebrow">{guide.kind}{mechanism.api571 ? ` · API RP 571 §${mechanism.api571}` : ""}</span>
   <h2>{mechanism.name}</h2>
  </summary>
  {focus && <div className="damage-focus"><h3>On this part</h3><p>{focus}</p></div>}
  <section className="damage-section">
   <h3><span>1</span>Damage mechanism and affected materials</h3>
   <p>{guide.mechanism}</p>
   <ul className="reference-checklist">{guide.affected.map(item => <li key={item}>{item}</li>)}</ul>
  </section>
  {sections.map(({ key, label }, index) => <section className="damage-section" key={key}>
   <h3><span>{index + 2}</span>{label}</h3>
   <ul className="reference-checklist">{guide[key].map(item => <li key={item}>{item}</li>)}</ul>
  </section>)}
  <p className="reference-citation">References: {[...guide.api571.map(id => `API RP 571 §${id}`), ...guide.references].join(" · ")}</p>
  {guide.api571.map(id => <Api571Article key={id} id={id} article={articles?.get(id)} failed={failed}/>)}
 </details>;
}

export function DamageDetails({ partId, partName, mechanisms, source }: { partId: string; partName: string; mechanisms: Mechanism[]; source: GuidanceSource }) {
 const [articles, setArticles] = useState<Map<string, Api571DamageMechanism> | null>(null);
 const [failed, setFailed] = useState(false);
 const needsApi571 = mechanisms.some(mechanism => (source.guidance[mechanism.id]?.api571.length ?? 0) > 0);
 useEffect(() => {
  if (!needsApi571 || articles) return;
  let active = true;
  loadApi571().then(map => { if (active) { setArticles(map); setFailed(false); } }).catch(() => { if (active) setFailed(true); });
  return () => { active = false; };
 }, [needsApi571, articles]);
 return <>
  <section className="reference-card damage-intro">
   <h2>Damage mechanisms — {partName}</h2>
   <p>For each selected condition: where it shows on this part, the mechanism and affected materials, critical factors, appearance, mitigation, and inspection and monitoring. Where an API RP 571 article applies, the full article opens at the end of the card. This guidance is a summary for screening; confirm material, service and operating conditions before deciding on a mechanism or a repair.</p>
   {mechanisms.length > 1 && <nav className="damage-jump" aria-label="Selected damage conditions">{mechanisms.map(mechanism => <button key={mechanism.id} type="button" onClick={() => { const card = document.getElementById(`damage-${mechanism.id}`); if (card instanceof HTMLDetailsElement) card.open = true; card?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>{mechanism.name}</button>)}</nav>}
  </section>
  {mechanisms.map(mechanism => <DamageCard key={mechanism.id} partId={partId} mechanism={mechanism} articles={articles} failed={failed} source={source}/>)}
 </>;
}

const tankSource: GuidanceSource = { guidance: damageGuidance, focusFor: damageFocusFor };
export function TankDamageDetails(props: { partId: string; partName: string; mechanisms: Mechanism[] }) {
 return <DamageDetails {...props} source={tankSource}/>;
}

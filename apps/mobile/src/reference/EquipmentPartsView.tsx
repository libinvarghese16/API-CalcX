import { useMemo, useState } from "react";
import { DamageDetails } from "./TankDamageDetails.tsx";
import { processDamageGuidance, processMechanisms } from "./process-mechanisms.ts";
import { codeNames, processCodeRefs } from "./process-code-refs.ts";
import { assessmentCardsFor, assessmentKindLabel, processAssessmentCards } from "./process-assessment.ts";
import type { EquipmentPart } from "./piping-parts.ts";

type Props = {
 equipment: string;
 kind: 'piping' | 'vessel';
 parts: EquipmentPart[];
 notes: Record<string, Record<string, string>>;
 codeLabel: string;
 sources: string;
 searchPlaceholder: string;
 onOpenCode: () => void;
};

export function EquipmentPartsView({ equipment, kind, parts, notes, codeLabel, sources, searchPlaceholder, onOpenCode }: Props) {
 const [search, setSearch] = useState("");
 const [group, setGroup] = useState("");
 const [partId, setPartId] = useState(parts[0]?.id ?? "");
 const [selected, setSelected] = useState<string[]>([]);
 const groups = useMemo(() => [...new Set(parts.map(part => part.group))], [parts]);
 const shown = useMemo(() => parts.filter(part => (!group || part.group === group) && `${part.name} ${part.group} ${part.detail}`.toLowerCase().includes(search.toLowerCase())), [parts, search, group]);
 const part = shown.find(item => item.id === partId) ?? shown[0];
 const candidates = processMechanisms.filter(mechanism => part?.mechanisms.includes(mechanism.id));
 const chosen = candidates.filter(mechanism => selected.includes(mechanism.id));
 const cards = part ? assessmentCardsFor(kind, part.focus, chosen.map(mechanism => mechanism.id)) : [];
 const refs = (part?.refs ?? []).map(key => processCodeRefs[key]).filter(ref => ref !== undefined);
 const source = useMemo(() => ({ guidance: processDamageGuidance, focusFor: (id: string, mechanismId: string) => { const item = parts.find(candidate => candidate.id === id); return item ? notes[item.focus]?.[mechanismId] : undefined; } }), [parts, notes]);
 const lower = equipment.toLowerCase();
 return <>
  <details className="reference-card"><summary>Sources and how to use this reference</summary><p>{sources}</p><p>Choose a part, then tick the damage conditions that apply. Each card shows where the condition appears on that part, the mechanism and affected materials, critical factors, appearance, mitigation, and inspection and monitoring, with the full API RP 571 article where one applies. The guidance is original summary text for screening; confirm material, service and operating conditions, and read the full clauses in the {codeLabel} tab before applying a requirement. Multiple selections do not diagnose multiple mechanisms.</p></details>
  <div className="reference-layout"><section className="reference-card reference-controls">
   <label>Search {lower} parts<input type="search" value={search} onChange={event => { setSearch(event.target.value); setSelected([]); }} placeholder={searchPlaceholder}/></label>
   <label>Part group<select aria-label="Part group" value={group} onChange={event => { setGroup(event.target.value); setSelected([]); }}><option value="">All parts</option>{groups.map(name => <option key={name}>{name}</option>)}</select></label>
   <label>{equipment} part<select aria-label={`${equipment} part`} value={part?.id ?? ""} onChange={event => { setPartId(event.target.value); setSelected([]); }}>{!shown.length && <option value="">No matching parts</option>}{shown.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
   <p role="status">{shown.length} of {parts.length} parts</p>
   <fieldset><legend>Damage / condition — select multiple</legend><div className="reference-categories"><button type="button" onClick={() => setSelected(candidates.map(mechanism => mechanism.id))}>Select all</button><button type="button" onClick={() => setSelected([])}>Clear</button></div>
    {candidates.map(mechanism => <label className="reference-checkbox" key={mechanism.id}><input type="checkbox" checked={selected.includes(mechanism.id)} onChange={event => setSelected(event.target.checked ? [...selected, mechanism.id] : selected.filter(id => id !== mechanism.id))}/><span>{mechanism.name}{mechanism.api571 && <small>API 571 {mechanism.api571} · conditional candidate</small>}</span></label>)}
   </fieldset></section>
   <div className="reference-results">{!part ? <section className="reference-card">No matching part. Clear the search or change the group.</section> : <>
    <section className="reference-card"><p className="eyebrow">{part.group}</p><h2>{part.name}</h2><p>{part.detail}</p><p role="status">{chosen.length} damage {chosen.length===1?'selection':'selections'} · {cards.length} guidance {cards.length===1?'card':'cards'}</p></section>
    {chosen.length > 0 && <DamageDetails partId={part.id} partName={part.name} mechanisms={chosen} source={source}/>}
    {cards.map(id => { const card = processAssessmentCards[id]!; const label = card.code.startsWith('API') ? 'Clause / subclause ' : card.code === 'ASME PCC-2' ? '' : 'Paragraph '; return <article className="reference-card" key={id}>
     <p className="eyebrow">{assessmentKindLabel[card.kind]}</p><h2>{card.title}</h2>
     <p className="reference-citation">{card.code} · {label}{card.clause}</p>
     <h3>Considerations</h3><p>{card.consideration}</p>
     <h3>Additional assessment considerations</h3><ul className="reference-checklist">{card.checklist.map(item => <li key={item}>{item}</li>)}</ul>
     <h3>Repair / action options</h3><p>{card.repair}</p>
    </article>; })}
    <section className="reference-card reference-code-refs"><h2>Code references</h2><p>Clauses to read for this part. Numbers and titles follow the editions in the {codeLabel} tab.</p>
     <ul className="reference-checklist">{refs.map(ref => <li key={`${ref.code}:${ref.num}`}><strong>{codeNames[ref.code]} {ref.num} — {ref.title}</strong><span>{ref.note}</span></li>)}</ul>
     <button type="button" onClick={onOpenCode}>Open {codeLabel}</button>
    </section>
   </>}</div></div>
 </>;
}

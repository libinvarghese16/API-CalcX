import { lazy, Suspense, useMemo, useState } from "react";
import { tankData } from "./tank-data.ts";
import "./reference.css";
import { considerationDetails, generalConsiderations, relatedStandards, sourceImages } from "./reference-details.ts";
import { ReferenceModuleFrame } from "./ReferenceModuleFrame.tsx";
import { TankDamageDetails } from "./TankDamageDetails.tsx";
import { EquipmentPartsView } from "./EquipmentPartsView.tsx";
import { pipingFocusNotes, pipingParts } from "./piping-parts.ts";
import { vesselFocusNotes, vesselParts } from "./vessel-parts.ts";
const pipingView = { equipment: 'Piping', kind: 'piping' as const, parts: pipingParts, notes: pipingFocusNotes, codeLabel: 'API 570 clauses and annexes', searchPlaceholder: 'Elbow, deadleg, injection, flange…', sources: 'Damage guidance is original summary text drawn from API RP 571 (3rd edition, March 2020) and industry practice. Code references follow API 570 (2024 edition) and API RP 574 (2024 edition with Addendum 1, 2025), as held in the code database.' };
const vesselView = { equipment: 'Vessel', kind: 'vessel' as const, parts: vesselParts, notes: vesselFocusNotes, codeLabel: 'API 510 clauses and annexes', searchPlaceholder: 'Nozzle, boot, tray, tubesheet…', sources: 'Damage guidance is original summary text drawn from API RP 571 (3rd edition, March 2020) and industry practice. Code references follow API 510 (2022 edition) and API RP 572 (2023 edition), as held in the code database.' };
import { categoryById, codeDatabaseUrl, codeTablesUrl, referenceTabs, referenceViews, type ReferenceCategoryId, type ReferenceTabId, type ReferenceView } from "./reference-sections.ts";
const Api653Library = lazy(() => import("./Api653Library.tsx"));
type Ref = {code:string;clause:string;pdfPage:number;printedPage:string;title:string;consideration:string;repair:string};
const references: Record<string,Ref> = tankData.references;
export function TankReferencePage() {
 const [tab,setTab]=useState<ReferenceTabId>('Tank');
 const [category,setCategory]=useState<ReferenceCategoryId>('Tank');
 const [views,setViews]=useState<Record<ReferenceCategoryId,ReferenceView>>({'Tank':'parts','Piping':'parts','Pressure Vessels':'parts'});
 const [codeSource,setCodeSource]=useState<'database'|'extracts'>('database');
 const cat=categoryById(category); const view=views[category];
 const setView=(v:ReferenceView)=>setViews(current=>({...current,[category]:v}));
 const [search,setSearch]=useState(''); const [group,setGroup]=useState('');
 const [partId,setPartId]=useState('chime'); const [selected,setSelected]=useState<string[]>([]);
 const parts=useMemo(()=>tankData.parts.filter(p=>(!group||p.group===group)&&`${p.name} ${p.group} ${p.detail}`.toLowerCase().includes(search.toLowerCase())),[search,group]);
 const part=parts.find(p=>p.id===partId)||parts[0];
 const candidates=tankData.mechanisms.filter(m=>part?.mechanisms.includes(m.id));
 const chosen=candidates.filter(m=>selected.includes(m.id));
 const cards=[...new Set([...(part?.references||[]),...(chosen.some(m=>m.id==='settlement')?['settlement']:[]),...(chosen.some(m=>m.id==='cracks')?['weldRepair']:[]),'approval','hydro'])];
 const figures=sourceImages.filter(image=>image.keys.some(key=>cards.includes(key)));
 return <div className="page-wrap tank-reference"><section className="page-heading"><div><p className="eyebrow">Equipment integrity</p><h1>Reference</h1><p>Parts and damage, code clauses and annexes, and code tables for tanks, piping and pressure vessels.</p></div></section>
 <div className="reference-categories reference-tabs" aria-label="Reference category">{referenceTabs.map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>{setTab(t);if(t!=='Code tables')setCategory(t);}}>{t}</button>)}</div>
 {tab==='Code tables'?<ReferenceModuleFrame key="codetables" moduleKey="codetables" title="Code tables" buildSrc={theme=>codeTablesUrl('ALL',theme)}/>:<>
 <div className="reference-categories reference-views" aria-label={`${category} reference view`}>{referenceViews.map(v=><button key={v.id} type="button" aria-pressed={view===v.id} onClick={()=>setView(v.id)}>{v.label(cat)}</button>)}</div>
 {view==='code'?<>
  {category==='Tank'&&<div className="reference-subviews" role="group" aria-label="API 653 clauses and annexes source"><button type="button" aria-pressed={codeSource==='database'} onClick={()=>setCodeSource('database')}>Code database</button><button type="button" aria-pressed={codeSource==='extracts'} onClick={()=>setCodeSource('extracts')}>API 653 source extracts</button></div>}
  {category==='Tank'&&codeSource==='extracts'?<Suspense fallback={<section className="reference-card" role="status">Loading API 653 reference…</section>}><Api653Library/></Suspense>
   :<ReferenceModuleFrame key={`codedb-${cat.app}`} moduleKey={`codedb-${cat.app}`} title={`API ${cat.app} code database`} buildSrc={theme=>codeDatabaseUrl(cat.app,theme)}/>}
 </>:category!=='Tank'?<EquipmentPartsView key={category} {...(category==='Piping'?pipingView:vesselView)} onOpenCode={()=>{setView('code');requestAnimationFrame(()=>document.querySelector('.tank-reference .reference-views')?.scrollIntoView({block:'start'}));}}/>:<>
 <details className="reference-card"><summary>Source editions and how to use this reference</summary><p>{tankData.sources['650'].title}.</p><p>{tankData.sources['653'].title}.</p><p>Original summaries of the supplied editions, with selected source-page screenshots. Related references include API RP 651 (5th edition, 2024) and API RP 652 (6th edition, 2025). Consult the complete clauses, figures, notes and exceptions in your licensed standards before applying a repair. Damage-mechanism guidance is original summary text drawn from API RP 571 (3rd edition, March 2020), API RP 575 and industry practice; article numbers follow API RP 571 3rd edition, and the full article opens under the damage card where one applies. Multiple selections do not diagnose multiple mechanisms.</p></details>
 <div className="reference-layout"><section className="reference-card reference-controls">
 <label>Search tank parts<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setSelected([]);}} placeholder="Chime, column, sump, weld…"/></label>
 <label>Part group<select aria-label="Part group" value={group} onChange={e=>{setGroup(e.target.value);setSelected([]);}}><option value="">All parts</option>{[...new Set(tankData.parts.map(p=>p.group))].map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Tank part<select aria-label="Tank part" value={part?.id||''} onChange={e=>{setPartId(e.target.value);setSelected([]);}}>{!parts.length&&<option value="">No matching parts</option>}{parts.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><p role="status">{parts.length} of {tankData.parts.length} parts</p>
 <fieldset><legend>Damage / condition — select multiple</legend><div className="reference-categories"><button type="button" onClick={()=>setSelected(candidates.map(m=>m.id))}>Select all</button><button type="button" onClick={()=>setSelected([])}>Clear</button></div>{candidates.map(m=><label className="reference-checkbox" key={m.id}><input type="checkbox" checked={selected.includes(m.id)} onChange={e=>setSelected(e.target.checked?[...selected,m.id]:selected.filter(id=>id!==m.id))}/><span>{m.name}{m.api571&&<small>API 571 {m.api571} · conditional candidate</small>}</span></label>)}</fieldset></section>
 <div className="reference-results">{!part?<section className="reference-card">No matching part. Clear the search or change the group.</section>:<><section className="reference-card"><p className="eyebrow">{part.group}</p><h2>{part.name}</h2><p>{part.detail}</p><p role="status">{chosen.length} damage {chosen.length===1?'selection':'selections'} · {cards.length} guidance {cards.length===1?'card':'cards'}</p></section>
 {chosen.length>0&&<TankDamageDetails partId={part.id} partName={part.name} mechanisms={chosen}/>}
 {cards.map(id=>{const r=references[id];if(!r)return null;return <article className="reference-card" key={id}><p className="eyebrow">{r.code==='653'?'In-service assessment / repair':'Construction / replacement design'}</p><h2>{r.title}</h2><p className="reference-citation">API {r.code} · Clause / subclause {r.clause}</p><h3>Considerations</h3><p>{r.consideration}</p><h3>{considerationDetails[id]?"Additional assessment considerations":"Assessment checklist (engineering guidance)"}</h3><ul className="reference-checklist">{(considerationDetails[id]||generalConsiderations).map(item=><li key={item}>{item}</li>)}</ul><h3>Repair / action options</h3><p>{r.repair}</p></article>})}
 {figures.length>0&&<section className="reference-card"><h2>Figures and tables</h2><p>Selected pages from the source editions. Expand a page to read the figure, table and accompanying notes; open the full-size image for detail.</p>{figures.map(figure=><details className="reference-figure" key={figure.file}><summary>{figure.caption}</summary><a href={`/reference/${figure.file}`} target="_blank" rel="noreferrer">Open full-size source page</a><img src={`/reference/${figure.file}`} alt={figure.caption} loading="lazy"/><p className="reference-citation">Source: American Petroleum Institute.</p></details>)}</section>}
 <section className="reference-card"><h2>Related standards</h2><p>Apply each standard within its scope. These references supplement the API 653 repair assessment and API 650 construction requirements.</p>{relatedStandards.map(standard=><details className="reference-related" key={standard.code}><summary>{standard.code} — {standard.scope}</summary><p>{standard.edition}</p><p className="reference-citation">{standard.source}</p><ul className="reference-checklist">{standard.details.map(detail=><li key={detail}>{detail}</li>)}</ul><a href={standard.url} target="_blank" rel="noreferrer">Official publication information</a></details>)}</section>
 </>}</div></div></>}
 </>}
 </div>;
}



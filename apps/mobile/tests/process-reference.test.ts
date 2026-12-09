import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pipingParts, pipingFocusNotes} from '../src/reference/piping-parts.ts';
import {vesselParts, vesselFocusNotes} from '../src/reference/vessel-parts.ts';
import {processDamageGuidance, processMechanisms} from '../src/reference/process-mechanisms.ts';
import {processCodeRefs} from '../src/reference/process-code-refs.ts';

const equipment = [['piping', pipingParts, pipingFocusNotes], ['vessel', vesselParts, vesselFocusNotes]] as const;

test('piping and vessel parts cover every damage condition with guidance and a part-specific note', () => {
 assert.equal(pipingParts.length, 31);
 assert.equal(vesselParts.length, 30);
 const ids = processMechanisms.map(m => m.id);
 assert.equal(new Set(ids).size, ids.length);
 assert.deepEqual(Object.keys(processDamageGuidance).sort(), [...ids].sort());
 for (const [id, g] of Object.entries(processDamageGuidance)) {
  assert.ok(g.kind && g.mechanism.length > 120, id);
  assert.ok(g.affected.length >= 1, `${id} affected`);
  for (const key of ['criticalFactors', 'appearance', 'mitigation', 'inspection'] as const) assert.ok(g[key].length >= 1, `${id} ${key}`);
  assert.ok(g.criticalFactors.length + g.appearance.length + g.mitigation.length + g.inspection.length >= 5, `${id} detail`);
  assert.ok(g.references.length > 0, id);
 }
 let pairs = 0;
 for (const [name, parts, notes] of equipment) {
  assert.equal(new Set(parts.map(p => p.id)).size, parts.length, name);
  for (const p of parts) {
   assert.ok(p.detail.length > 60 && p.refs.length > 0, p.id);
   for (const m of p.mechanisms) { pairs++; assert.ok(ids.includes(m), `${p.id} ${m}`); assert.ok((notes[p.focus]?.[m] ?? '').length > 40, `${name} ${p.id} ${m}`); }
  }
 }
 assert.equal(pairs, 462);
});

test('API 571 links resolve to real articles and match the listed section numbers', () => {
 const articles = new Set((JSON.parse(readFileSync(new URL('../public/data/api571-damage-mechanisms.json', import.meta.url), 'utf8')) as {id: string}[]).map(a => a.id));
 for (const m of processMechanisms) {
  const linked = processDamageGuidance[m.id]!.api571;
  for (const id of linked) assert.ok(articles.has(id), `${m.id} → ${id}`);
  assert.deepEqual(m.api571 ? m.api571.split('/').map(s => s.trim()).sort() : [], [...linked].sort(), m.id);
 }
 assert.ok(!JSON.stringify(processDamageGuidance).includes('579'), 'API 579 is outside Version 1');
});

test('every clause reference exists in the code database with the same title', () => {
 const norm = (s: string) => s.replace(/Axillary/u, 'Auxiliary').replace(/\s+/gu, ' ').trim().toLowerCase();
 const codes = new Map<string, {num: string; title: string}[]>();
 for (const ref of Object.values(processCodeRefs)) {
  if (!codes.has(ref.code)) codes.set(ref.code, JSON.parse(readFileSync(new URL(`../public/reference/codedb/codes/${ref.code}.json`, import.meta.url), 'utf8')).nodes);
  const node = codes.get(ref.code)!.find(n => n.num === ref.num);
  assert.ok(node, `${ref.code} ${ref.num}`);
  assert.equal(norm(node.title), norm(ref.title), `${ref.code} ${ref.num}`);
 }
 for (const [, parts] of equipment) for (const p of parts) for (const key of p.refs) {
  assert.ok(processCodeRefs[key], `${p.id} ${key}`);
  assert.ok(p.id && (key.startsWith(parts === pipingParts ? 'api570' : 'api510') || key.startsWith(parts === pipingParts ? 'rp574' : 'rp572')), `${p.id} cites the right code family: ${key}`);
 }
});

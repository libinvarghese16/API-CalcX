import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {categoryById, codeDatabaseUrl, codeTablesUrl, frameBleed, referenceCategories, referenceTabs, referenceViews} from '../src/reference/reference-sections.ts';

const pub = (path: string) => new URL(`../public/reference/${path}`, import.meta.url);
const readJson = <T>(path: string): T => JSON.parse(readFileSync(pub(path), 'utf8')) as T;

type Block = {t: string; h?: string; f?: string; img?: string; parts?: string[]};
type CodeFile = {code: string; nodes: {id: string; code: string; blocks: Block[]}[]; figures: {id: string; code: string; imgs: string[]; node: string | null}[]; defs: {node: string}[]; dims: Record<string, [number, number]>};
type Manifest = {codes: {id: string; name: string; apps: string[]}[]; apps: Record<string, string[]>; xref: Record<string, string>};

test('reference page: parts and clauses per equipment type, code tables as a shared tab', () => {
 assert.deepEqual(referenceTabs, ['Tank', 'Piping', 'Pressure Vessels', 'Code tables']);
 assert.deepEqual(referenceCategories.map(c => [c.id, c.app]), [['Tank', '653'], ['Piping', '570'], ['Pressure Vessels', '510']]);
 assert.deepEqual(referenceViews.map(v => v.id), ['parts', 'code']);
 assert.equal(categoryById('Tank').partsReady, true);
 assert.equal(categoryById('Piping').partsReady, false);
 assert.equal(categoryById('Pressure Vessels').partsReady, false);
 assert.equal(referenceViews[1]!.label(categoryById('Tank')), 'API 653 clauses and annexes');
 assert.equal(codeDatabaseUrl('570', 'dark'), '/reference/codedb/index.html?app=570&theme=dark');
 assert.equal(codeTablesUrl('ALL', 'light'), '/reference/codetables/index.html?theme=light');
 assert.equal(codeTablesUrl('VIII-1', 'light'), '/reference/codetables/index.html?theme=light&code=VIII-1');
});

test('code database ships every code, figure image and wired reference', () => {
 const manifest = readJson<Manifest>('codedb/manifest.json');
 assert.deepEqual(Object.keys(manifest.apps).sort(), ['510', '570', '653']);
 const codes = new Map(manifest.codes.map(c => [c.id, c]));
 for (const [app, list] of Object.entries(manifest.apps)) {
  assert.ok(list.includes(`api${app}`), `API ${app} code is listed`);
  for (const c of list) assert.ok(codes.get(c)?.apps.includes(app), `${c} belongs to API ${app}`);
 }
 const files = new Map<string, CodeFile>();
 for (const c of manifest.codes) files.set(c.id, readJson<CodeFile>(`codedb/codes/${c.id}.json`));
 const nodeCode = new Map<string, string>(); const figCode = new Map<string, string>();
 for (const f of files.values()) {
  for (const n of f.nodes) nodeCode.set(n.id, f.code);
  for (const g of f.figures) figCode.set(g.id, f.code);
 }
 let links = 0, images = 0;
 for (const f of files.values()) {
  assert.ok(f.nodes.length > 0, `${f.code} has content`);
  for (const g of f.figures) for (const k of g.imgs) {
   images++;
   assert.ok(existsSync(pub(`codedb/img/${k}.webp`)), k);
   assert.ok(f.dims[k], `size recorded for ${k}`);
  }
  for (const n of f.nodes) for (const b of n.blocks) {
   if (b.t === 'fig') {
    assert.ok(b.f && figCode.get(b.f) === f.code, `figure ${b.f} shown in ${f.code}`);
    for (const k of b.parts ?? [b.img!]) assert.ok(existsSync(pub(`codedb/img/${k}.webp`)), k);
   }
   for (const m of (b.h ?? '').matchAll(/data-([nf])="(\w+)"/g)) {
    links++;
    const target = (m[1] === 'n' ? nodeCode : figCode).get(m[2]!);
    assert.ok(target, `link ${m[2]} in ${n.id} resolves`);
    if (target !== f.code) assert.equal(manifest.xref[m[2]!], target, `cross-code link ${m[2]} can be loaded on demand`);
   }
  }
 }
 assert.ok(links > 8000, `wired references: ${links}`);
 assert.ok(images > 1200, `figure images: ${images}`);
});

test('reference modules load their data from files and follow the app theme', () => {
 const db = readFileSync(pub('codedb/index.html'), 'utf8');
 assert.match(db, /fetch\('manifest\.json'\)/);
 assert.match(db, /apicalcx-theme/);
 assert.doesNotMatch(db, /__[A-Z0-9]+__/);
 assert.doesNotMatch(db, /data:image\/webp;base64/);
 const tables = readFileSync(pub('codetables/index.html'), 'utf8');
 assert.match(tables, /fetch\('data\.json'\)/);
 assert.match(tables, /apicalcx-theme/);
 assert.doesNotMatch(tables, /fonts\.googleapis/);
 const script = readFileSync(pub('codetables/app.js'), 'utf8');
 assert.match(script, /const D = window\.__CT_DATA;/);
 for (const fn of ['function valueAt', 'function stressAt', 'function ptAt', 'function mstAt', 'function iidLimit', 'function kmAt']) assert.ok(script.includes(fn), fn);
 const data = readJson<{codes: {id: string}[]}>('codetables/data.json');
 assert.deepEqual(data.codes.map(c => c.id).sort(), ['API 574', 'B16.5', 'B31.1', 'B31.3', 'II-D', 'VIII-1', 'VIII-3']);
});

test('embedded modules use the app design and a phone-friendly Rows layout for printed tables', () => {
 assert.equal(frameBleed('-22px'), 22);
 assert.equal(frameBleed('0px'), 0);
 assert.equal(frameBleed('auto'), 0);
 for (const page of ['codedb/index.html', 'codetables/index.html']) {
  const html = readFileSync(pub(page), 'utf8');
  assert.match(html, /ApicalCX app design \(Reference tab\)/, page);
  assert.match(html, /apicalcx-layout/, page);
 }
 const tables = readFileSync(pub('codetables/index.html'), 'utf8');
 assert.match(tables, /sheet-rows\.js/);
 assert.match(tables, /#tab-search,body\.embed #tab-verify/, 'Search all and Verification are not offered in the app');
 const rows = readFileSync(pub('codetables/sheet-rows.js'), 'utf8');
 assert.match(rows, /const gridRender = renderSheet;/);
 assert.match(rows, /max-width: 760px/);
 assert.doesNotMatch(rows, /KSI|F2C|C2F/, 'the Rows layout shows printed values and converts nothing');
});

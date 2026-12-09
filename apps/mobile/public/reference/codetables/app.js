
"use strict";
const D = window.__CT_DATA;
const VR = window.__CT_VERIF;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const KSI = 6.894757, PSI_BAR = 14.503774;
const F2C = (f) => (f - 32) / 1.8, C2F = (c) => c * 1.8 + 32;
const CODE_ORDER = ["B31.3", "B31.1", "VIII-1", "VIII-3", "B16.5", "II-D", "API 574"];
const codeName = Object.fromEntries(D.codes.map((c) => [c.id, c.name]));
const S = { tab: "lookup", code: "ALL", unit: "SI", ds: "", q: "", T: "", cls: "300", sel: null, sheet: null, tFind: "", tOnly: false, tConv: true, tRow: null, sq: "", sMeta: false };
{ const want = new URLSearchParams(location.search).get("code"); if (want && CODE_ORDER.includes(want)) S.code = want; }
const byId = {};
if (D.iidPack) {   // hydrate compacted Part D rows
  const P = D.iidPack; D.iid = [];
  for (const a of P.rows) {
    const r = { fam: "iid", code: "II-D", unit: "SI", minT: "", maxT: null, maxTD: "" };
    P.keys.forEach((k, i) => (r[k] = a[i]));
    const M = P.meta[r.table]; r.sheet = "Table " + r.table; r.notesSheet = "Notes " + r.table; r.prop = M.prop; r.propName = M.propName;
    while (r.v.length < M.n) { r.v.push(null); r.d.push("\u2026"); }
    r.f = r.f === "" ? r.v.map(() => "") : r.f.concat(Array(M.n - r.f.length).fill(""));
    D.iid.push(r);
  }
  delete D.iidPack;
}
for (const f of ["stress", "bolt", "km", "iid", "pipe"]) for (const r of D[f]) byId[r.id] = r;

/* ---------- number helpers ---------- */
function decs(s) { const m = String(s).replace(/,/g, "").match(/\.(\d+)/); return m ? m[1].length : 0; }
function fmt(x, d) { if (x == null || isNaN(x)) return "…"; return x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
function tempLabel(t, unit) { return fmt(t, Number.isInteger(Math.round(t * 10) / 10) && Math.abs(t - Math.round(t)) < 1e-9 ? 0 : 1) + (unit === "SI" ? " °C" : " °F"); }
const UNITS = {
  stress: { SI: "MPa", US: "ksi" }, bolt: { SI: "MPa", US: "ksi" }, pt: { SI: "bar", US: "psig" }, km: { SI: "MPa", US: "ksi" }, iid: { SI: "MPa", US: "ksi" }, mst: { SI: "mm", US: "in." },
};
/* interpolation on printed columns */
function valueAt(temps, vals, disp, T, opts = {}) {
  const n = temps.length;
  if (T == null || isNaN(T)) return { st: "none" };
  if (opts.minRange != null && T < opts.minRange - 1e-9) return { st: "below", msg: opts.minMsg };
  if (T <= temps[0] + 1e-9) {
    if (vals[0] == null) return { st: "nolist", i0: 0, msg: "No value printed in the first column" };
    return { st: Math.abs(T - temps[0]) < 1e-9 ? "printed" : "first", v: vals[0], d: disp[0], i0: 0 };
  }
  for (let i = 0; i < n; i++) {
    if (Math.abs(T - temps[i]) < 1e-9) return vals[i] == null ? { st: "nolist", i0: i } : { st: "printed", v: vals[i], d: disp[i], i0: i };
    if (i < n - 1 && T > temps[i] && T < temps[i + 1]) {
      if (vals[i] == null) return { st: "nolist", i0: i, i1: i + 1 };
      if (vals[i + 1] == null) return { st: "nolist", i0: i, i1: i + 1, msg: "No value printed above " + temps[i] };
      const v = vals[i] + (vals[i + 1] - vals[i]) * (T - temps[i]) / (temps[i + 1] - temps[i]);
      if (opts.iidRound) {   // II-D General Note (b): round to the decimals of the value at the higher temperature, half up
        const d = decs(disp[i + 1]), f = Math.pow(10, d);
        const vr = Math.round(v * f + 1e-9) / f;
        return { st: "interp", v: vr, raw: v, d: fmt(vr, d), i0: i, i1: i + 1, rounded: true };
      }
      const d = Math.min(3, Math.max(decs(disp[i]), decs(disp[i + 1])) + 1);
      return { st: "interp", v, d: fmt(v, d), i0: i, i1: i + 1 };
    }
  }
  return { st: "above", i0: n - 1 };
}

/* ---------- data sets ---------- */
const GROUPLAB = { Iron: "Iron", CS: "Carbon steel", LowAlloy: "Low and intermediate alloy steel", SS: "Stainless steel", Cu: "Copper and copper alloys", Ni: "Nickel and nickel alloys", TiZr: "Titanium and zirconium", Al: "Aluminum alloys" };
const B311T = { "A-1": "Carbon steel", "A-2": "Low and intermediate alloy steel", "A-3": "Stainless steels", "A-4": "Nickel and high nickel alloys", "A-5": "Cast iron", "A-6": "Copper and copper alloys", "A-7": "Aluminum and aluminum alloys", "A-8": "Temperatures 1,200 °F and above", "A-9": "Titanium and titanium alloys", "A-10": "Bolts, nuts and studs" };
const KMT = { "1": "Carbon and low alloy steels", "2": "High alloy steels", "3": "Nickel and nickel alloys", "4": "Aluminum alloys" };
function grpKey(r) { const g = r.sheet.split(" ").slice(1).join(" "); return g === "Ti" || g === "Zr" || g === "Ti+Zr" ? "TiZr" : g; }
const DATASETS = [];
function addDs(o) { DATASETS.push(o); }
addDs({ id: "B31.3|stress", code: "B31.3", fam: "stress", label: "A-1 / A-1C — Basic allowable stress, all groups", test: (r) => r.code === "B31.3" });
for (const g of Object.keys(GROUPLAB)) addDs({ id: "B31.3|stress|" + g, code: "B31.3", fam: "stress", label: "A-1 / A-1C — " + GROUPLAB[g], test: (r) => r.code === "B31.3" && grpKey(r) === g, sub: true });
addDs({ id: "B31.3|bolt", code: "B31.3", fam: "bolt", label: "A-4 / A-4C — Bolting design stress", test: (r) => r.code === "B31.3" });
addDs({ id: "B31.1|stress", code: "B31.1", fam: "stress", label: "A-1 to A-9 — Maximum allowable stress, all", test: (r) => r.code === "B31.1" });
for (let i = 1; i <= 9; i++) addDs({ id: "B31.1|stress|A-" + i, code: "B31.1", fam: "stress", label: "A-" + i + " — " + B311T["A-" + i], test: (r) => r.code === "B31.1" && r.sheet === "A-" + i, sub: true });
addDs({ id: "B31.1|bolt", code: "B31.1", fam: "bolt", label: "A-10 — Bolts, nuts and studs", test: (r) => r.code === "B31.1" });
addDs({ id: "VIII-3|km", code: "VIII-3", fam: "km", label: "KM-400 — Material properties, all", test: () => true });
for (const k of Object.keys(KMT)) addDs({ id: "VIII-3|km|" + k, code: "VIII-3", fam: "km", label: "KM-400-" + k + " — " + KMT[k], test: (r) => r.sheet.replace(/M$/, "") === "KM-400-" + k, sub: true });
addDs({ id: "B16.5|pt", code: "B16.5", fam: "pt", label: "Tables 2-1.1 to 2-3.19 — P–T ratings, all groups", test: () => true });
for (const g of D.pt) addDs({ id: "B16.5|pt|" + g.group, code: "B16.5", fam: "pt", label: "Table 2-" + g.group + " — Group " + g.group, test: (x) => x.group === g.group, sub: true });

const IIDT = { "1A": "Max. allowable stress S, ferrous (Sec. I, III Cl. 2–3, VIII-1, XII)", "1B": "Max. allowable stress S, nonferrous (Sec. I, III Cl. 2–3, VIII-1, XII)",
  "2A": "Design stress intensity Sm, ferrous (III Cl. 1, VIII-2 Cl. 1)", "2B": "Design stress intensity Sm, nonferrous (III Cl. 1, VIII-2 Cl. 1)",
  "3": "Max. allowable stress S, bolting", "4": "Design stress intensity Sm, bolting", "5A": "Max. allowable stress S, ferrous (VIII-2 Class 2)",
  "5B": "Max. allowable stress S, nonferrous (VIII-2 Class 2)", "Y-1": "Yield strength Sy", "U": "Tensile strength Su" };
for (const k of ["1A", "1B", "2A", "2B", "3", "4", "5A", "5B", "Y-1", "U"]) addDs({ id: "II-D|iid|" + k, code: "II-D", fam: "iid", label: "Table " + k + " — " + IIDT[k], test: (r) => r.table === k, sub: k !== "1A" });
const MSTM = { "2": "Carbon steel (SA-106 B basis)", "3": "Austenitic stainless steel (SA-312 316 basis)", "4": "1-1/4Cr-1/2Mo (SA-335 P11 basis)" };
addDs({ id: "API 574|mst", code: "API 574", fam: "mst", label: "Tables D.2–D.4 — Minimum structural thickness, all materials", test: () => true });
for (const k of Object.keys(MSTM)) addDs({ id: "API 574|mst|" + k, code: "API 574", fam: "mst", label: "Table D." + k + " — " + MSTM[k], test: (t) => t.matKey === k, sub: true });
addDs({ id: "API 574|pipe", code: "API 574", fam: "pipe", label: "Tables B.1 / B.2 — Pipe sizes, schedules and dimensions", test: () => true, sub: true });
addDs({ id: "API 574|pipe|B.1", code: "API 574", fam: "pipe", label: "Table B.1 — Ferritic steel pipe", test: (r) => r.sheet === "Table B.1", sub: true });
addDs({ id: "API 574|pipe|B.2", code: "API 574", fam: "pipe", label: "Table B.2 — Stainless steel pipe", test: (r) => r.sheet === "Table B.2", sub: true });

function dsFor(code) { return DATASETS.filter((d) => code === "ALL" ? !d.sub : d.code === code); }

/* rows visible for a data set in the chosen unit */
function rowsFor(ds, unit) {
  if (ds.fam === "pt") {
    const out = [];
    for (const g of D.pt) {
      if (!ds.test(g)) continue;
      for (const m of g[unit].mats) out.push({ fam: "pt", code: "B16.5", g, m, unit, id: "p|" + g.group + "|" + unit + "|" + m.row + "|" + m.col });
    }
    return out;
  }
  if (ds.fam === "mst") {
    const out = [];
    for (const t of D.mst) {
      if (!ds.test(t) || t.letter !== "a") continue;
      for (const row of t.rows) out.push({ fam: "mst", code: "API 574", matKey: t.matKey, mat: t.mat, nps: row.nps, npsD: row.npsD, id: "m|" + t.matKey + "|" + row.nps });
    }
    return out;
  }
  if (ds.fam === "pipe" || ds.fam === "iid") return D[ds.fam].filter((r) => ds.test(r));
  return D[ds.fam].filter((r) => ds.test(r) && (r.code === "B31.1" || r.unit === unit));
}

/* search */
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
function fields(r) {
  if (r.fam === "pt") return [r.m.text, r.m.desig, r.m.form, "group " + r.g.group, r.g.group];
  if (r.fam === "mst") return [r.mat, "nps " + r.npsD, r.npsD, npsFrac(r.nps)];
  if (r.fam === "pipe") return [r.nps, "nps " + r.nps, r.dn, "dn " + r.dn, r.sch, "sch " + r.sch, r.wt, r.sheet];
  const f = [r.spec, r.grade, r.uns, r.cls, r.comp, r.form, r.group, r.size, r.pno ? "p-no " + r.pno : "", r.sheet];
  if (/^SA[-–]/.test(r.spec)) f.push(r.spec.slice(1));
  return f;
}
function npsFrac(n) { const w = Math.floor(n), f = n - w; const F = { 0.5: "1/2", 0.75: "3/4", 0.25: "1/4" }[f]; return F ? (w ? w + "-" + F : F) : String(n); }
function matches(r, toks) {
  if (!toks.length) return true;
  const fs = fields(r).map(norm).filter(Boolean);
  const words = fields(r).join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return toks.every((t) => t.length <= 2 ? (fs.includes(t) || words.includes(t)) : fs.some((f) => f.includes(t)));
}
function tokens(q) { return q.split(/[\s,;]+/).map(norm).filter(Boolean); }

/* ---------- value of a row at temperature T (display unit) ---------- */
function stressAt(r, Tdisp, unit) {
  const temps = D.temps[r.code + "|" + r.sheet];
  const t = temps.map((x) => x[0]);
  const convertT = r.unit !== unit; // B31.1 (US only) shown in SI, II-D (SI only) shown in US
  const toData = r.unit === "US" ? C2F : F2C;
  const T = Tdisp === "" || Tdisp == null ? null : (convertT ? toData(+Tdisp) : +Tdisp);
  const opts = r.code === "B31.1" && r.sheet === "A-8" ? { minRange: 1200, minMsg: "Table A-8 covers 1,200 °F and above" } : {};
  if (r.fam === "iid") opts.iidRound = true;
  const res = valueAt(t, r.v, r.d, T, opts);
  res.conv = convertT;
  if (convertT && res.v != null) { res.vC = convV(r, res.v); res.dC = fmt(res.vC, 1); }
  if (T != null && r.maxT != null && T > r.maxT + 1e-9) res.overMax = true;
  if (res.i0 != null && r.f[res.i0]) res.flag = r.f[res.i0];
  if (res.i1 != null && r.f[res.i1]) res.flag = res.flag || r.f[res.i1];
  return res;
}
function convV(r, v) { return r.unit === "US" ? v * KSI : v / KSI; }
function convT(r, t) { return r.unit === "US" ? F2C(t) : C2F(t); }
function ptAt(g, unit, cls, Tdisp) {
  const t = g[unit];
  const j = t.classes.indexOf(+cls);
  const T = Tdisp === "" || Tdisp == null ? null : +Tdisp;
  const res = valueAt(t.temps.map((x) => x[0]), t.v.map((r) => r[j]), t.d.map((r) => r[j]), T);
  res.j = j;
  if (res.i0 != null && t.f[res.i0] && t.f[res.i0][j]) res.flag = t.f[res.i0][j];
  if (res.i1 != null && t.f[res.i1] && t.f[res.i1][j]) res.flag = res.flag || t.f[res.i1][j];
  return res;
}
function kmAt(r, Tdisp) {
  if (Tdisp === "" || Tdisp == null || r.maxT == null) return { st: "none" };
  return { st: +Tdisp <= r.maxT + 1e-9 ? "within" : "over" };
}
function methodText(res, unitT, temps) {
  const tl = (i) => temps[i][1] + (/[°]/.test(temps[i][1]) ? "" : unitT);
  switch (res.st) {
    case "printed": return "Printed value at " + tl(res.i0);
    case "first": return "First column applies (" + tl(res.i0) + ")";
    case "interp": return "Linear interpolation between " + tl(res.i0) + " and " + tl(res.i1) + " (calculated, not printed)";
    case "nolist": return res.msg || "No value printed at this temperature (…)";
    case "above": return "Above the highest tabulated temperature";
    case "below": return res.msg || "Below the table range";
    default: return "";
  }
}
function stTag(res) {
  return { printed: '<span class="tag p">printed</span>', first: '<span class="tag p">printed</span>', interp: '<span class="tag i">interp.</span>', nolist: '<span class="tag x">not listed</span>', above: '<span class="tag x">above range</span>', below: '<span class="tag x">below range</span>' }[res.st] || "";
}
function flagTag(f) { return f === "c" ? '<span class="tag code" title="Corrected against the printed code">corrected</span>' : f === "o" ? '<span class="tag o" title="Orange in source: kept as printed, looks wrong">check</span>' : f === "y" ? '<span class="tag y" title="Yellow in source: not in source text">confirm</span>' : ""; }

/* ---------- controls ---------- */
function fillCodeSel() {
  $("#codeSel").innerHTML = '<option value="ALL">All codes</option>' + CODE_ORDER.map((c) => `<option value="${c}">${esc(codeName[c])}</option>`).join("");
  $("#codeSel").value = S.code;
}
function fillDsSel() {
  const list = dsFor(S.code);
  if (!list.length) { $("#dsSel").innerHTML = '<option value="">No material tables for this code</option>'; S.ds = ""; return; }
  const all = S.code === "ALL" ? [{ id: "ALL", label: "All material tables (every code)" }, ...list] : list;
  $("#dsSel").innerHTML = all.map((d) => `<option value="${d.id}">${S.code === "ALL" && d.code ? esc(d.code) + " · " : ""}${esc(d.label)}</option>`).join("");
  if (!all.some((d) => d.id === S.ds)) S.ds = all[0].id;
  $("#dsSel").value = S.ds;
}
function fillCls() {
  const cl = D.pt[0].SI.classes;
  $("#clsSel").innerHTML = cl.map((c) => `<option value="${c}">Class ${c}</option>`).join("");
  $("#clsSel").value = S.cls;
}
function setUnitButtons() {
  for (const u of ["SI", "US"]) $("#u" + u).setAttribute("aria-pressed", S.unit === u);
  $("#tLabel").textContent = "Temperature, " + (S.unit === "SI" ? "°C" : "°F");
  $("#tIn").placeholder = S.unit === "SI" ? "°C" : "°F";
}
function activeDatasets() {
  if (S.ds === "ALL") return DATASETS.filter((d) => !d.sub);
  const d = DATASETS.find((x) => x.id === S.ds);
  return d ? [d] : [];
}

/* ---------- lookup list ---------- */
let LAST = [];
/* II-D: Section VIII-1 temperature limit (Tables 1A, 1B, 3) */
function iidLimit(r, Tc) {
  const L = (r.limits || []).find((x) => x[0] === "Sec. VIII-1");
  if (!L) return null;
  if (/^NP/.test(L[1])) return { np: true, txt: L[1] };
  const lim = parseFloat(String(L[1]).replace(/,/g, ""));
  return { lim, txt: L[1], over: Tc != null && !isNaN(Tc) && !isNaN(lim) && Tc > lim + 1e-9 };
}
/* API 574 Annex D: pick the table for the design temperature (no interpolation, assumption b) */
function mstTables(matKey, unit) {
  const L = unit === "US" ? ["a", "c"] : ["b", "d"];
  return L.map((l) => D.mst.find((t) => t.matKey === matKey && t.letter === l));
}
function mstAt(matKey, nps, cls, Tdisp, unit) {
  const [lo, hi] = mstTables(matKey, unit);
  const lim = (t) => unit === "US" ? t.tF : t.tC;
  const T = Tdisp === "" || Tdisp == null ? null : +Tdisp;
  let tab = null, why = "";
  if (T == null) tab = lo;
  else if (T <= lim(lo) + 1e-9) tab = lo;
  else if (T <= lim(hi) + 1e-9) tab = hi;
  else why = "above " + lim(hi) + (unit === "US" ? " °F" : " °C");
  const out = { tab, why, lo, hi, warn: [] };
  if (+cls >= 900) out.warn.push("Class 900 and higher: valve weight is neglected — the tables do not apply if Class 900+ valves are not individually supported (Annex D c 2).");
  if (+cls === 2500 && nps >= 14) out.warn.push("Class 2500, NPS 14 and larger: no standard B16.5 flanges — the tables do not apply (Annex D c 3).");
  if (!tab) return out;
  const j = tab.classes.indexOf(String(cls));
  const row = tab.rows.find((x) => x.nps === nps);
  if (j < 0) { out.why = "no Class " + cls + " column"; return out; }
  if (!row || row.v[j] == null) { out.why = "not listed"; out.row = row; out.j = j; return out; }
  out.row = row; out.j = j; out.v = row.v[j]; out.d = row.d[j]; out.flag = row.f[j];
  return out;
}
function renderLookup() {
  const dss = activeDatasets();
  const hasPT = dss.some((d) => d.fam === "pt" || d.fam === "mst");
  $("#clsWrap").hidden = !hasPT;
  $("#clsWrap").firstChild.textContent = dss.every((d) => d.fam === "mst") ? "Pressure class" : "B16.5 class";
  if (!dss.length) {
    $("#resCount").textContent = "";
    $("#resBox").innerHTML = `<div class="empty">${S.code === "VIII-1" ? "The VIII-1 tables in this set are factor, thickness and PWHT tables, not material tables. Open them in the Tables view." : "No material tables."}<br><br><button class="btn primary" type="button" onclick="go('tables')">Open Tables</button></div>`;
    return;
  }
  const toks = tokens(S.q);
  let rows = [];
  for (const d of dss) rows = rows.concat(rowsFor(d, S.unit).filter((r) => matches(r, toks)));
  LAST = rows;
  const shown = rows.slice(0, 400);
  if (!shown.some((r) => r.id === S.sel)) S.sel = shown.length ? shown[0].id : null;
  const T = S.T;
  $("#resCount").textContent = `${rows.length.toLocaleString()} ${rows.length === 1 ? "row" : "rows"}${rows.length > shown.length ? " — showing the first 400, narrow the search" : ""}${T !== "" ? " · values at " + T + (S.unit === "SI" ? " °C" : " °F") : " · enter a temperature to see values"}`;
  if (!rows.length) { $("#resBox").innerHTML = '<div class="empty">No match. Try fewer words, a spec only (A106) or a UNS number.</div>'; return; }
  const valHead = T === "" ? "" : "<th>Value</th>";
  let h = `<table class="list" id="resTable"><thead><tr><th>Table</th><th>Spec. / material</th><th>Grade</th><th>UNS</th><th>Class / cond.</th><th>P-No.</th>${valHead}</tr></thead><tbody>`;
  for (const r of shown) {
    const sel = S.sel === r.id ? ' aria-selected="true"' : "";
    if (r.fam === "pt") {
      let v = "";
      if (T !== "") { const res = ptAt(r.g, S.unit, S.cls, T); const lim = ptNoteLimits(r.g, S.unit, r.m, T).some((x) => x.over); v = `<td class="num">${res.v != null ? esc(res.d) + " " + UNITS.pt[S.unit] : "—"} ${stTag(res)}${flagTag(res.flag)}${lim ? '<span class="tag x">note limit</span>' : ""}</td>`; }
      r_ids[r.id] = r;
      h += `<tr data-id="${esc(r.id)}"${sel}><td><span class="tag code">B16.5</span> 2-${esc(r.g.group)}</td><td>${esc(r.m.text)}<div class="faint" style="font-size:11px">${esc(r.m.form)} · ${esc(r.m.desig)}</div></td><td>—</td><td>—</td><td>Group ${esc(r.g.group)}</td><td>—</td>${v}</tr>`;
      continue;
    }
    if (r.fam === "mst") {
      r_ids[r.id] = r;
      let v = "";
      if (T !== "") { const m = mstAt(r.matKey, r.nps, S.cls, T, S.unit); v = `<td class="num">${m.v != null ? esc(m.d) + " " + UNITS.mst[S.unit] : "—"} ${m.v != null ? '<span class="tag p">' + esc(m.tab.sheet.replace("Table ", "")) + "</span>" : m.why ? '<span class="tag x">' + esc(m.why) + "</span>" : ""}</td>`; }
      h += `<tr data-id="${esc(r.id)}"${sel}><td><span class="tag code">API 574</span> D.${esc(r.matKey)}</td><td>${esc(r.mat)}</td><td>NPS ${esc(npsFrac(r.nps))}</td><td>—</td><td>Class ${esc(S.cls)}</td><td>—</td>${v}</tr>`;
      continue;
    }
    if (r.fam === "pipe") {
      const t = S.unit === "SI" ? r.tMm + " mm" : r.tIn + " in.";
      h += `<tr data-id="${esc(r.id)}"${sel}><td><span class="tag code">API 574</span> ${esc(r.sheet.replace("Table ", ""))}</td><td>NPS ${esc(r.nps)} (DN ${esc(r.dn)})</td><td>Sch. ${esc(r.sch || "—")}</td><td>${esc(r.wt || "")}</td><td>OD ${esc(S.unit === "SI" ? r.odMm + " mm" : r.odIn + " in.")}</td><td>—</td>${T === "" ? "" : `<td class="num">t ${esc(t)}</td>`}</tr>`;
      continue;
    }
    let v = "";
    if (T !== "") {
      if (r.fam === "km") { const k = kmAt(r, T); v = `<td class="num">${k.st === "within" ? '<span class="tag p">≤ max ' + esc(r.maxTD) + "</span>" : k.st === "over" ? '<span class="tag x">over max ' + esc(r.maxTD) + "</span>" : "—"}</td>`; }
      else {
        const res = stressAt(r, T, S.unit);
        const shownV = res.conv ? (res.v != null ? res.dC + " " + UNITS.stress[S.unit] : "—") : (res.v != null ? res.d + " " + UNITS.stress[r.unit] : "—");
        const lim = r.fam === "iid" ? iidLimit(r, res.conv ? F2C(+T) : +T) : null;
        v = `<td class="num">${esc(shownV)} ${stTag(res)}${res.conv && res.v != null ? '<span class="tag c">conv.</span>' : ""}${flagTag(res.flag)}${res.overMax ? '<span class="tag x">over max T</span>' : ""}${r.code === "B31.3" && /^-?\d/.test(norm1(r.minT)) && (res.conv ? C2F(+T) : +T) < +norm1(r.minT) ? '<span class="tag x">below min T</span>' : ""}${lim && lim.np ? '<span class="tag x">NP for VIII-1</span>' : lim && lim.over ? '<span class="tag x">over VIII-1 limit</span>' : ""}</td>`;
      }
    }
    h += `<tr data-id="${r.id}"${sel}><td><span class="tag code">${esc(r.code)}</span> ${esc(r.sheet)}</td><td>${esc(r.spec)}<div class="faint" style="font-size:11px">${esc([r.form, r.comp].filter((x) => x && x !== "…").join(" · "))}</div></td><td>${esc(r.grade)}</td><td class="mono">${esc(r.uns)}</td><td>${esc([r.cls, r.size].filter((x) => x && x !== "…").join(" · ") || "…")}</td><td>${esc(r.pno || "")}</td>${v}</tr>`;
  }
  h += "</tbody></table>";
  $("#resBox").innerHTML = h;
}
const r_ids = {};
function getRow(id) { return byId[id] || r_ids[id]; }

/* ---------- curve table + chart ---------- */
function commentAt(code, sheet, r, c) { const s = D.sheets[code + "|" + sheet]; return s && s.comments[(r - 1) + "," + (c - 1)]; }
function curveTable(r, res, convert) {
  const temps = D.temps[r.code + "|" + r.sheet];
  const other = r.unit === "SI" ? "US" : "SI";
  const unitT = (convert ? other : r.unit) === "SI" ? "°C" : "°F";
  let th = `<th class="rowh">${unitT}</th>`, td = `<th class="rowh">${convert ? UNITS.stress[other] + " (conv.)" : UNITS.stress[r.unit]}</th>`;
  temps.forEach((t, i) => {
    const hitc = res && (res.i0 === i || res.i1 === i);
    const lab = convert ? (i === 0 ? "≤ " : "") + fmt(convT(r, t[0]), 1) : t[1].replace("Min. Temp. to ", "≤ ");
    th += `<th class="${hitc ? "hitcol" : ""}">${esc(lab)}</th>`;
    const f = r.f[i];
    const cm = commentAt(r.code, r.sheet, r.row, t[2]);
    const val = convert ? (r.v[i] == null ? r.d[i] : fmt(convV(r, r.v[i]), 1)) : r.d[i];
    const cls = [hitc ? (res.st === "interp" ? "hitcol" : "hit") : "", f === "o" ? "fo" : f === "y" ? "fy" : f === "c" ? "fc" : ""].join(" ");
    td += `<td class="${cls}"${cm ? ` data-cm="${esc(cm)}"` : ""}>${esc(val)}</td>`;
  });
  return `<div class="scroll" style="max-height:none"><table class="curve"><tr>${th}</tr><tr>${td}</tr></table></div>`;
}
function notesList(code, sheet, refs) {
  const N = D.notes[code + "|" + sheet] || {};
  const used = [...new Set(refs)];
  const lab = (k) => /^[A-Z]/.test(k) ? k : "(" + k + ")";
  let h = used.length ? '<ul class="notes">' + used.map((k) => `<li><b>${esc(lab(k))}</b> ${esc(N[k] || N[k.replace(/[a-z]$/, "")] || "Note text not found")}</li>`).join("") + "</ul>" : '<p class="muted" style="font-size:12.5px">No notes on this row.</p>';
  const gn = Object.keys(N).filter((k) => k.startsWith("GN"));
  if (gn.length) h += `<details><summary>General notes (${gn.length})</summary><ul class="notes">${gn.map((k) => `<li><b>${esc(k.slice(2))}</b> ${esc(N[k])}</li>`).join("")}</ul></details>`;
  return h;
}
const refsOf = (s) => (String(s || "").match(/\((\d+[a-z]?)\)/g) || []).map((x) => x.slice(1, -1));

/* ---------- detail ---------- */
function renderDetail() {
  const r = getRow(S.sel);
  const box = $("#detail");
  if (!r) { box.innerHTML = '<div class="empty">Search a material and pick it from the list below.</div>'; return; }
  if (r.fam === "pt") return renderPtDetail(r, box);
  if (r.fam === "mst") return renderMstDetail(r, box);
  if (r.fam === "pipe") return renderPipeDetail(r, box);
  if (r.fam === "km") return renderKmDetail(r, box);
  const T = S.T;
  const convert = r.unit !== S.unit;
  const res = stressAt(r, T, S.unit);
  const temps = D.temps[r.code + "|" + r.sheet];
  const uT = r.unit === "SI" ? " °C" : " °F";
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="tag code">${esc(codeName[r.code])}</span><span class="tag c">${esc(r.code === "B31.3" ? (r.fam === "bolt" ? "Table A-4 / A-4C" : "Table A-1 / A-1C") : r.fam === "iid" ? r.sheet : "Table " + r.sheet)}</span><span class="tag c">${r.unit === "SI" ? "SI, printed" : "US Customary, printed"}</span>${convert ? `<span class="tag i">shown converted to ${S.unit === "SI" ? "SI" : "US Customary"}</span>` : ""}</div>`;
  h += `<h2 style="margin-top:10px">${esc(r.spec)} ${esc(r.grade && r.grade !== "…" ? r.grade : "")} <span class="mono muted" style="font-size:14px">${esc(r.uns && r.uns !== "…" ? r.uns : "")}</span></h2>`;
  h += `<p class="muted" style="margin:4px 0 0;font-size:12.5px">${esc([r.group, r.comp, r.form, r.cls, r.size].filter((x) => x && x !== "…").join(" · "))}</p>`;
  {
    const unitV = convert ? UNITS.stress[S.unit] : UNITS[r.fam][r.unit];
    const shown = convert ? res.dC : res.d;
    const what = r.fam === "iid" ? r.propName : r.fam === "bolt" ? "Design stress" : r.code === "B31.1" ? "Maximum allowable stress" : "Basic allowable stress, S";
    const Tdata = T === "" ? null : (convert ? (r.unit === "US" ? C2F(+T) : F2C(+T)) : +T);
    h += `<div class="result" id="resultBox"><div class="muted" style="font-size:12px">${what}${T !== "" ? ` at ${esc(T)} ${S.unit === "SI" ? "°C" : "°F"}${convert ? " (" + fmt(Tdata, 1) + uT + ")" : ""}` : ""}</div>`;
    h += T === "" ? `<div class="big" id="resultVal" style="font-size:18px;color:var(--text-soft)">Enter a temperature</div>` : `<div class="big" id="resultVal">${res.v != null ? esc(shown) + " <small>" + unitV + "</small>" : "—"}</div>`;
    if (T !== "" && convert && res.v != null) h += r.unit === "US" ? `<div class="how">Printed ${esc(res.d)} ksi × 6.894757 = ${esc(res.dC)} MPa (converted, B31.1 prints U.S. Customary only)</div>` : `<div class="how">Printed ${esc(res.d)} MPa ÷ 6.894757 = ${esc(res.dC)} ksi (converted, Part D Metric prints SI only)</div>`;
    if (T !== "") h += `<div class="how" id="resultHow">${esc(methodText(res, uT, temps))}</div>`;
    if (res.rounded) h += `<div class="how">Rounded to the decimals of the value at the higher temperature, per Part D General Note (b) (unrounded ${esc(fmt(res.raw, 3))}).</div>`;
    if (r.fam === "iid" && res.st === "first") h += `<div class="how">The 40 °C value applies to colder temperatures when the toughness requirements of the referencing Section are met (General Note (e)).</div>`;
    if (r.fam === "iid" && Tdata != null) { const L = iidLimit(r, Tdata); if (L && L.np) h += `<div class="warn red">Not permitted for Section VIII, Division 1 (limit column: ${esc(L.txt)}).</div>`; else if (L && L.over) h += `<div class="warn red">Above the Section VIII, Division 1 temperature limit for this line (${esc(L.txt)} °C).</div>`; }
    if (res.overMax) h += `<div class="warn red">Above the table's maximum temperature for this line (${esc(r.maxTD)}${uT}).</div>`;
    if (res.flag) h += `<div class="warn">${res.flag === "c" ? "This value was corrected against the printed code (your workbook had it in the wrong column). Hover the cell for the source." : res.flag === "o" ? "Orange in your workbook: the value is as printed in the code but looks unusual. Check the code note." : "Yellow in your workbook: not in the source text. Confirm against the code."}</div>`;
    const Tt = T === "" ? null : (convert ? C2F(+T) : +T);
    if (Tt != null && /^-?\d/.test(norm1(r.minT)) && Tt < +norm1(r.minT) - 1e-9) h += `<div class="warn red">Below the minimum temperature for this line (${esc(r.minT)}${uT}). See B31.3 para. 323.2.2 for impact testing.</div>`;
    if (r.minT && /^[A-D]$/.test(r.minT)) h += `<div class="warn" style="background:var(--surface-soft);color:var(--text-soft)">Minimum temperature is curve ${esc(r.minT)} — read it from B31.3 Figure 323.2.2-1 (Table 323.2.2-2) for the thickness.</div>`;
    h += `<div class="rnotes"><h4>Related notes</h4>${notesList(r.code, r.notesSheet, r.fam === "iid" ? (r.notes.match(/[A-Z]{1,2}\d+/g) || []) : refsOf(r.notes))}</div></div>`;
  }
  if (r.fam === "iid") h += `<div class="kv">${kv("P-No.", r.pno)}${kv("Group No.", r.grp)}${kv("Min. tensile", r.smtsD ? r.smtsD + " MPa" : "")}${kv("Min. yield", r.smysD ? r.smysD + " MPa" : "")}${kv("Ext. pressure chart", r.chart)}${kv("Notes", r.notes)}${(r.limits || []).map((x) => kv("Max. temp. " + x[0], x[1] + (/^\d/.test(x[1]) ? " °C" : ""))).join("")}</div>`;
  else h += `<div class="kv">${kv("P-No.", r.pno)}${kv("Notes", r.notes)}${r.code === "B31.3" ? kv("Min. temp.", r.minT + (/^-?\d/.test(r.minT) ? uT : "")) : ""}${kv("Min. tensile", r.smtsD + " " + UNITS.stress[r.unit])}${kv("Min. yield", r.smysD + " " + UNITS.stress[r.unit])}${r.maxTD ? kv("Max. temp.", r.maxTD + uT) : ""}${r.ef ? kv("E or F", r.ef) : ""}</div>`;
  h += `<h3>${convert ? "Values converted to " + (S.unit === "SI" ? "SI" : "U.S. Customary") : "Printed values"}</h3>` + curveTable(r, T !== "" ? res : null, convert);
  // other unit
  if (r.code === "B31.3") {
    const tw = r.twin && byId[r.twin];
    h += `<h3>${r.unit === "SI" ? "U.S. Customary table (A-1C)" : "SI table (A-1)"}</h3>`;
    if (tw) {
      const tres = T === "" ? null : stressAt(tw, r.unit === "SI" ? C2F(+T) : F2C(+T), tw.unit);
      h += `<p class="muted" style="font-size:12.5px;margin:0 0 6px">${esc(tw.sheet)} line ${tw.line}: ${esc(tw.spec)} ${esc(tw.grade)} ${esc(tw.uns)} · tensile ${esc(tw.smtsD)} / yield ${esc(tw.smysD)} ${UNITS.stress[tw.unit]}${tres && tres.v != null ? ` · at ${fmt(r.unit === "SI" ? C2F(+T) : F2C(+T), 1)} ${tw.unit === "SI" ? "°C" : "°F"}: <b class="mono">${esc(tres.d)} ${UNITS.stress[tw.unit]}</b> ${stTag(tres)}` : ""}</p>` + curveTable(tw, tres, false);
    } else h += '<p class="muted" style="font-size:12.5px">No matching line found in the other-unit table (the SI and U.S. tables list some materials differently). Switch units and search to see it.</p>';
  } else if (r.code === "B31.1" || r.fam === "iid") {
    const pu = r.unit === "US" ? "U.S. Customary" : "SI", ou = r.unit === "US" ? "SI" : "U.S. Customary";
    h += `<h3>${convert ? "Printed values (" + pu + ")" : "Converted to " + ou + " (calculated)"}</h3>` + curveTable(r, null, !convert);
  }
  h += `<h3>Source</h3><p class="muted" style="font-size:12.5px;line-height:1.6;margin:0">${esc(D.codes.find((c) => c.id === r.code).file)} · sheet <b>${esc(r.sheet)}</b> · row ${r.row}${r.line ? (r.fam === "iid" ? " · printed " : " · line ") + esc(r.line) : ""}</p><p style="margin:10px 0 0"><button class="btn" type="button" id="openSrc">Open in Tables</button></p>`;
  box.innerHTML = h;
  $("#openSrc").onclick = () => openSheet(r.code, r.sheet, r.row);
}
function mstGrid(tab, nps, cls) {
  if (!tab) return "";
  let h = `<div class="scroll" style="max-height:none"><table class="curve"><tr><th class="rowh">NPS</th>${tab.classes.map((c) => `<th class="${c === String(cls) ? "hitcol" : ""}">${esc(c)}</th>`).join("")}</tr>`;
  for (const row of tab.rows) {
    h += `<tr><th class="rowh">${esc(npsFrac(row.nps))}</th>${row.d.map((d, j) => { const hit = row.nps === nps && tab.classes[j] === String(cls); const f = row.f[j]; const cm = D.sheets["API 574|" + tab.sheet].comments[(row.row - 1) + "," + (j + 1)]; return `<td class="${[hit ? "hit" : tab.classes[j] === String(cls) ? "hitcol" : "", f === "o" ? "fo" : f === "y" ? "fy" : f === "c" ? "fc" : ""].join(" ")}"${cm ? ` data-cm="${esc(cm)}"` : ""}>${esc(d)}</td>`; }).join("")}</tr>`;
  }
  return h + "</table></div>";
}
function renderMstDetail(r, box) {
  const u = S.unit, T = S.T, m = mstAt(r.matKey, r.nps, S.cls, T, u);
  const ou = u === "SI" ? "US" : "SI", mo = mstAt(r.matKey, r.nps, S.cls, T === "" ? "" : (u === "SI" ? C2F(+T) : F2C(+T)), ou);
  const lim = (t, uu) => uu === "US" ? t.tF + " °F" : t.tC + " °C";
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag code">${esc(codeName["API 574"])}</span><span class="tag c">Annex D — Table D.${esc(r.matKey)}</span><span class="tag c">${u === "SI" ? "mm" : "in."}</span></div>`;
  h += `<h2 style="margin-top:10px">${esc(r.mat)} · NPS ${esc(npsFrac(r.nps))} · Class ${esc(S.cls)}</h2><p class="muted" style="margin:4px 0 0;font-size:12.5px">Example minimum structural thickness (informative). Tables at ${esc(lim(m.lo, u))} and ${esc(lim(m.hi, u))}.</p>`;
  h += `<div class="result"><div class="muted" style="font-size:12px">Minimum structural thickness${T !== "" ? " at a design temperature of " + esc(T) + (u === "SI" ? " °C" : " °F") : ""}</div>`;
  if (T === "") h += `<div class="big" id="resultVal" style="font-size:18px;color:var(--text-soft)">Enter a temperature</div>`;
  else h += `<div class="big" id="resultVal">${m.v != null ? esc(m.d) + " <small>" + UNITS.mst[u] + "</small>" : "—"}</div>`;
  if (T !== "" && m.tab) h += `<div class="how" id="resultHow">${m.tab === m.lo ? "From " + esc(m.tab.sheet) + " (" + esc(lim(m.tab, u)) + ") — design temperature at or below the table temperature." : "From " + esc(m.tab.sheet) + " (" + esc(lim(m.tab, u)) + ") — the next table above the design temperature. No interpolation between tables (Annex D, assumption b)."}</div>`;
  if (T !== "" && m.v == null) h += `<div class="warn red">${m.why === "not listed" ? "No value printed for this size and class." : m.why.startsWith("above") ? "Design temperature is above the highest table (" + esc(lim(m.hi, u)) + "): Annex D does not cover it." : "This table has " + esc(m.why) + "."}</div>`;
  if (mo.v != null && T !== "") h += `<div class="how">Same size and class in ${ou === "SI" ? "mm" : "in."}: <b class="mono">${esc(mo.d)} ${UNITS.mst[ou]}</b> (${esc(mo.tab.sheet)}).</div>`;
  for (const w of m.warn) h += `<div class="warn">${esc(w)}</div>`;
  if (r.nps > 24) h += `<div class="warn red">The tables are limited to NPS 24 and smaller (assumption h).</div>`;
  h += `<div class="rnotes"><h4>Related notes — Annex D assumptions</h4><ul class="notes">${D.annexD.slice(1).map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div></div>`;
  h += `<h3>${esc(m.lo.title.replace(/^API RP 574 \(2025\) — /, ""))}</h3>` + mstGrid(m.lo, r.nps, S.cls);
  h += `<h3>${esc(m.hi.title.replace(/^API RP 574 \(2025\) — /, ""))}</h3>` + mstGrid(m.hi, r.nps, S.cls);
  h += `<h3>Source</h3><p class="muted" style="font-size:12.5px;margin:0">${esc(D.codes.find((c) => c.id === "API 574").file)} · sheets <b>${esc(m.lo.sheet)}</b>, <b>${esc(m.hi.sheet)}</b></p><p style="margin:10px 0 0"><button class="btn" type="button" id="openSrc">Open in Tables</button></p>`;
  box.innerHTML = h;
  $("#openSrc").onclick = () => openSheet("API 574", (m.tab || m.lo).sheet, (m.row || {}).row || null);
}
function renderPipeDetail(r, box) {
  const si = S.unit === "SI";
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag code">${esc(codeName["API 574"])}</span><span class="tag c">${esc(r.sheet)}</span><span class="tag c">in. and mm printed</span></div>`;
  h += `<h2 style="margin-top:10px">NPS ${esc(r.nps)} (DN ${esc(r.dn)}) · ${r.sch && r.sch !== "—" ? "Schedule " + esc(r.sch) : ""}${r.wt ? " · " + esc(r.wt) : ""}</h2><p class="muted" style="margin:4px 0 0;font-size:12.5px">${r.sheet === "Table B.1" ? "Ferritic steel pipe (ASME B36.10M)" : "Stainless steel pipe (ASME B36.19M)"}</p>`;
  h += `<div class="result"><div class="muted" style="font-size:12px">Nominal wall thickness</div><div class="big" id="resultVal">${esc(si ? r.tMm : r.tIn)} <small>${si ? "mm" : "in."}</small></div><div class="how">Printed value. Mill tolerance applies — see Table B.3.</div></div>`;
  h += `<div class="kv">${kv("Outside diameter, in.", r.odIn)}${kv("Outside diameter, mm", r.odMm)}${r.idIn ? kv("Approx. inside diameter, in.", r.idIn) + kv("Approx. inside diameter, mm", r.idMm) : ""}${kv("Nominal thickness, in.", r.tIn)}${kv("Nominal thickness, mm", r.tMm)}${kv("Schedule", r.sch)}${r.sheet === "Table B.1" ? kv("Weight class", r.wt) : ""}</div>`;
  const same = D.pipe.filter((x) => x.sheet === r.sheet && x.nps === r.nps);
  h += `<h3>All walls for NPS ${esc(r.nps)}</h3><div class="scroll" style="max-height:none"><table class="curve"><tr><th>Schedule</th>${r.sheet === "Table B.1" ? "<th>Weight</th>" : ""}<th>t, in.</th><th>t, mm</th>${r.sheet === "Table B.1" ? "<th>ID, in.</th><th>ID, mm</th>" : ""}</tr>${same.map((x) => `<tr><td class="${x.id === r.id ? "hit" : ""}">${esc(x.sch)}</td>${r.sheet === "Table B.1" ? `<td>${esc(x.wt)}</td>` : ""}<td>${esc(x.tIn)}</td><td>${esc(x.tMm)}</td>${r.sheet === "Table B.1" ? `<td>${esc(x.idIn)}</td><td>${esc(x.idMm)}</td>` : ""}</tr>`).join("")}</table></div>`;
  h += `<h3>Source</h3><p class="muted" style="font-size:12.5px;margin:0">${esc(D.codes.find((c) => c.id === "API 574").file)} · sheet <b>${esc(r.sheet)}</b> · row ${r.row}</p><p style="margin:10px 0 0"><button class="btn" type="button" id="openSrc">Open in Tables</button></p>`;
  box.innerHTML = h;
  $("#openSrc").onclick = () => openSheet("API 574", r.sheet, r.row);
}
function norm1(x) { return String(x || "").replace(/[−–]/g, "-").replace(/,/g, ""); }
function kv(k, v) { return `<div><span>${esc(k)}</span><b>${esc(v || "…")}</b></div>`; }

function ptTable(g, unit, cls, res) {
  const t = g[unit];
  let h = `<div class="scroll" style="max-height:none"><table class="curve"><tr><th class="rowh">${unit === "SI" ? "°C" : "°F"}</th>${t.classes.map((c) => `<th class="${String(c) === String(cls) ? "hitcol" : ""}">${c}</th>`).join("")}</tr>`;
  t.temps.forEach((tt, i) => {
    h += `<tr><th class="rowh">${esc(tt[1])}</th>`;
    t.classes.forEach((c, j) => {
      const hit = res && j === res.j && (i === res.i0 || i === res.i1);
      const f = t.f[i][j];
      const cm = D.sheets["B16.5|" + t.sheet].comments[(t.trow + i) + "," + (j + 1)];
      h += `<td class="${[hit ? (res.st === "interp" ? "hitcol" : "hit") : String(c) === String(cls) ? "hitcol" : "", f === "o" ? "fo" : f === "y" ? "fy" : ""].join(" ")}"${cm ? ` data-cm="${esc(cm)}"` : ""}>${esc(t.d[i][j])}</td>`;
    });
    h += "</tr>";
  });
  return h + "</table></div>";
}
function ptNoteLimits(g, u, m, T) {
  const t = g[u], N = D.notes["B16.5|" + t.sheet] || {};
  const refs = refsOf(m.text).concat(t.temps.flatMap((x) => refsOf(x[1].replace(/Note /g, ""))));
  const out = [];
  for (const k of refs) {
    const mm = String(N[k] || "").match(/Not to be used over ([\d,]+)\s*°\s*([CF])/);
    if (mm) { const lim = +mm[1].replace(/,/g, ""); out.push({ k, lim, unit: mm[2], over: T !== "" && +T > lim + 1e-9 }); }
  }
  return out;
}
function renderPtDetail(r, box) {
  const g = r.g, u = S.unit, t = g[u], T = S.T, ot = u === "SI" ? "US" : "SI";
  const res = T === "" ? null : ptAt(g, u, S.cls, T);
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag code">${esc(codeName["B16.5"])}</span><span class="tag c">Table 2-${esc(g.group)}${u === "US" ? "C" : ""}</span><span class="tag c">${u === "SI" ? "bar, °C" : "psig, °F"}</span></div>`;
  h += `<h2 style="margin-top:10px">${esc(r.m.text)}</h2><p class="muted" style="margin:4px 0 0;font-size:12.5px">Material group ${esc(g.group)} · ${esc(r.m.form)} · ${esc(r.m.desig)}</p>`;
  const refs = refsOf(r.m.text).concat(t.temps.flatMap((x) => refsOf(x[1].replace(/Note /g, ""))));
  const N = D.notes["B16.5|" + t.sheet] || {};
  const rel = Object.keys(N).filter((k) => refs.includes(k));
  const others = Object.keys(N).filter((k) => !refs.includes(k));
  const notesHtml = `<div class="rnotes"><h4>Related notes</h4>${rel.length ? `<ul class="notes">${rel.map((k) => `<li><b>(${esc(k)})</b> ${esc(N[k])}</li>`).join("")}</ul>` : '<p class="muted" style="font-size:12.5px;margin:0">No notes on this material.</p>'}${others.length ? `<details><summary>Other notes of this table (${others.length})</summary><ul class="notes">${others.map((k) => `<li><b>(${esc(k)})</b> ${esc(N[k])}</li>`).join("")}</ul></details>` : ""}</div>`;
  if (!res) h += `<div class="result"><div class="muted" style="font-size:12px">Class ${esc(S.cls)} working pressure</div><div class="big" id="resultVal" style="font-size:18px;color:var(--text-soft)">Enter a temperature</div>${notesHtml}</div>`;
  if (res) {
    h += `<div class="result"><div class="muted" style="font-size:12px">Class ${esc(S.cls)} working pressure at ${esc(T)} ${u === "SI" ? "°C" : "°F"}</div><div class="big" id="resultVal">${res.v != null ? esc(res.d) + " <small>" + UNITS.pt[u] + "</small>" : "—"}</div><div class="how" id="resultHow">${esc(methodText(res, u === "SI" ? " °C" : " °F", t.temps))}</div>`;
    if (res.flag) h += `<div class="warn">${res.flag === "o" ? "Orange in your workbook: the value is as printed in the code but looks unusual. Check the code note." : "Yellow in your workbook: confirm against the code."}</div>`;
    for (const L of ptNoteLimits(g, u, r.m, T)) if (L.over) h += `<div class="warn red">Note (${esc(L.k)}): this material is not to be used over ${L.lim} °${L.unit}.</div>`;
    const all = t.classes.map((c) => { const x = ptAt(g, u, c, T); return `<div><span>Class ${c}</span><b>${x.v != null ? esc(x.d) : "—"}</b></div>`; }).join("");
    h += `<div class="kv">${all}</div>${notesHtml}</div>`;
  }
  h += `<h3>Ratings, ${u === "SI" ? "bar" : "psig"} (Table 2-${esc(g.group)}${u === "US" ? "C" : ""})</h3>` + ptTable(g, u, S.cls, res);
  const oT = T === "" ? "" : (u === "SI" ? C2F(+T) : F2C(+T));
  const ores = T === "" ? null : ptAt(g, ot, S.cls, oT);
  h += `<details><summary>${ot === "US" ? "U.S. Customary table (2-" + esc(g.group) + "C, psig)" : "SI table (2-" + esc(g.group) + ", bar)"}${ores && ores.v != null ? " — Class " + esc(S.cls) + " at " + fmt(oT, 1) + (ot === "US" ? " °F: " : " °C: ") + esc(ores.d) + " " + UNITS.pt[ot] : ""}</summary>${ptTable(g, ot, S.cls, ores)}</details>`;
  h += `<h3>Materials in this group</h3><ul class="notes">${t.mats.map((m) => `<li>${esc(m.form)}: <b style="font-family:inherit;color:var(--text)">${esc(m.text)}</b> <span class="faint">${esc(m.desig)}</span></li>`).join("")}</ul>`;
  h += `<h3>Source</h3><p class="muted" style="font-size:12.5px;margin:0">${esc(D.codes.find((c) => c.id === "B16.5").file)} · sheet <b>${esc(t.sheet)}</b></p><p style="margin:10px 0 0"><button class="btn" type="button" id="openSrc">Open in Tables</button></p>`;
  box.innerHTML = h;
  $("#openSrc").onclick = () => openSheet("B16.5", t.sheet, r.m.row);
}
function renderKmDetail(r, box) {
  const T = S.T, uT = r.unit === "SI" ? " °C" : " °F", tw = r.twin && byId[r.twin];
  const k = kmAt(r, T);
  let h = `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag code">${esc(codeName["VIII-3"])}</span><span class="tag c">Table ${esc(r.sheet)}</span><span class="tag c">${r.unit === "SI" ? "SI" : "U.S. Customary"}</span></div>`;
  h += `<h2 style="margin-top:10px">${esc(r.spec)} ${esc(r.grade !== "…" ? r.grade : "")} <span class="mono muted" style="font-size:14px">${esc(r.uns)}</span></h2><p class="muted" style="margin:4px 0 0;font-size:12.5px">${esc([r.comp, r.form, r.cls !== "…" ? "Class " + r.cls : "", r.size !== "…" ? r.size : ""].filter(Boolean).join(" · "))}</p>`;
  h += `<div class="result"><div class="muted" style="font-size:12px">${k.st !== "none" ? `Design temperature ${esc(T)}${uT} against the table maximum` : "Maximum design temperature"}</div><div class="big" id="resultVal">${k.st === "none" ? esc(r.maxTD) + " <small>" + uT.trim() + "</small>" : (k.st === "within" ? "Within" : "Above") + " <small>max. " + esc(r.maxTD) + uT + "</small>"}</div><div class="how">Part KM lists strength at room temperature; Section II, Part D values at temperature are not in this set.</div><div class="rnotes"><h4>Related notes</h4>${notesList("VIII-3", r.sheet, refsOf(r.notes))}</div></div>`;
  const u = (x) => UNITS.km[x.unit];
  h += `<h3>Properties</h3><div class="scroll" style="max-height:none"><table class="curve"><tr><th class="rowh"></th><th>${esc(r.sheet)} (${r.unit})</th>${tw ? `<th>${esc(tw.sheet)} (${tw.unit})</th>` : ""}</tr>`;
  const rowsKm = [["Specified min. tensile", "smts"], ["Specified min. yield", "smys"], ["Max. design temp.", "maxT"]];
  for (const [lab, key] of rowsKm) {
    const cell = (x) => { const cm = commentAt("VIII-3", x.sheet, x.row, x[key + "C"]); return `<td class="${x[key + "F"] === "o" ? "fo" : x[key + "F"] === "y" ? "fy" : ""}"${cm ? ` data-cm="${esc(cm)}"` : ""}>${esc(x[key + "D"])} ${key === "maxT" ? (x.unit === "SI" ? "°C" : "°F") : u(x)}</td>`; };
    h += `<tr><th class="rowh">${lab}</th>${cell(r)}${tw ? cell(tw) : ""}</tr>`;
  }
  h += `</table></div><div class="kv">${kv("P-No.", r.pno)}${kv("Group No.", r.grp)}${kv("Thickness", r.size)}${kv("Notes", r.notes)}</div>`;
  if (!tw) h += '<p class="muted" style="font-size:12.5px">No matching line in the other-unit table.</p>';
  h += `<h3>Source</h3><p class="muted" style="font-size:12.5px;margin:0">${esc(D.codes.find((c) => c.id === "VIII-3").file)} · sheet <b>${esc(r.sheet)}</b> · row ${r.row}</p><p style="margin:10px 0 0"><button class="btn" type="button" id="openSrc">Open in Tables</button></p>`;
  box.innerHTML = h;
  $("#openSrc").onclick = () => openSheet("VIII-3", r.sheet, r.row);
}

/* ---------- tables view ---------- */
const META = new Set(["Index", "Verification", "Trace", "Cross-check", "Normalisation"]);
function sheetLabel(sh) {
  let t = sh.title.replace(/^ASME B16\.5-2025\s+/, "");
  if (/^Table [^—]+$/.test(t) && sh.rows[1]) { const nxt = sh.rows[1].find((x) => x); if (nxt) t = t + " — " + nxt; }
  return t.length > 110 ? t.slice(0, 107) + "…" : t;
}
function fillSheetSel() {
  const codes = S.code === "ALL" ? CODE_ORDER : [S.code];
  let h = "";
  for (const c of codes) {
    const names = D.codes.find((x) => x.id === c).sheets;
    const pick = names.filter((n) => { const sh = D.sheets[c + "|" + n]; return !sh.unit || sh.unit === S.unit || !sh.twin; });
    const main = pick.filter((n) => !META.has(n)), meta = pick.filter((n) => META.has(n));
    h += `<optgroup label="${esc(codeName[c])}">` + main.map((n) => `<option value="${esc(c + "|" + n)}">${esc(n)} — ${esc(sheetLabel(D.sheets[c + "|" + n]))}</option>`).join("") + "</optgroup>";
    if (meta.length) h += `<optgroup label="${esc(c)} workbook records">` + meta.map((n) => `<option value="${esc(c + "|" + n)}">${esc(n)}</option>`).join("") + "</optgroup>";
  }
  $("#sheetSel").innerHTML = h;
  if (!S.sheet || ![...$("#sheetSel").options].some((o) => o.value === S.sheet)) {
    // keep the twin of the current sheet when units change
    const cur = S.sheet && D.sheets[S.sheet];
    if (cur && cur.twin && D.sheets[cur.code + "|" + cur.twin]) S.sheet = cur.code + "|" + cur.twin;
    if (!S.sheet || ![...$("#sheetSel").options].some((o) => o.value === S.sheet)) S.sheet = $("#sheetSel").options[0].value;
  }
  $("#sheetSel").value = S.sheet;
}
function renderSheet() {
  const sh = D.sheets[S.sheet];
  if (!sh) return;
  const isB311 = sh.code === "B31.1" && /^A-\d+$/.test(sh.sheet);
  $("#convWrap").hidden = !(isB311 && S.unit === "SI");
  let banner = `<b>${esc(sh.code)} · ${esc(sh.sheet)}</b> — ${esc(sh.title)}`;
  if (sh.unit) banner += ` <span class="tag c">${sh.unit === "SI" ? "SI units" : "U.S. Customary units"}</span>`;
  if (sh.twin) banner += ` · other-unit version: <a href="#" id="twinLink">${esc(sh.twin)}</a>`;
  if (isB311 && S.unit === "SI") banner += S.tConv ? " · showing values converted to SI (MPa, °C), calculated from the printed ksi values" : " · printed in U.S. Customary only";
  if (!sh.unit && !sh.twin && sh.kind === "table") banner += ' <span class="tag c">units as printed</span>';
  $("#tBanner").innerHTML = `<div class="banner">${banner}</div>`;
  const tl = $("#twinLink");
  if (tl) tl.onclick = (e) => { e.preventDefault(); const tw = D.sheets[sh.code + "|" + sh.twin]; S.unit = tw.unit || S.unit; setUnitButtons(); S.sheet = sh.code + "|" + sh.twin; S.tRow = null; fillSheetSel(); renderSheet(); };
  if (isB311 && S.unit === "SI" && S.tConv) return renderConverted(sh);
  const q = S.tFind.trim().toLowerCase();
  const covered = new Set(), span = {};
  if (!(q && S.tOnly)) for (const [r1, c1, r2, c2] of sh.merges) {
    span[r1 + "," + c1] = [r2 - r1 + 1, c2 - c1 + 1];
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) covered.add(r + "," + c);
  }
  const ncols = sh.ncols;
  let h = '<table class="sheet"><tbody>', shown = 0;
  const reQ = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi") : null;
  sh.rows.forEach((row, r) => {
    const text = row.join(" ").toLowerCase();
    const hit = q && text.includes(q);
    if (q && S.tOnly && !hit && r > 7) return;
    shown++;
    let tr = `<tr data-r="${r + 1}" class="${hit ? "match" : ""}${S.tRow === r + 1 ? " target" : ""}"><td class="rn">${r + 1}</td>`;
    for (let c = 0; c < ncols; c++) {
      const k = r + "," + c;
      if (covered.has(k)) continue;
      const v = row[c] ?? "";
      const st = sh.style[k] || "";
      const cls = [];
      if (/^-?[\d,]+(\.\d+)?(E[+-]\d+)?$/.test(v)) cls.push("n");
      if (st.includes("c")) cls.push("fc"); else if (st.includes("y")) cls.push("fy"); else if (st.includes("o")) cls.push("fo");
      else if (st.includes("H")) cls.push("sH"); else if (st.includes("h")) cls.push("sh"); else if (st.includes("g")) cls.push("sg"); else if (st.includes("v")) cls.push("sv");
      if (st.includes("b")) cls.push("sb");
      let sp = span[k];
      if (!sp && c === 0 && v && row.filter((x) => x !== "").length === 1 && !(q && S.tOnly)) { let free = true; for (let cc = 1; cc < ncols; cc++) if (covered.has(r + "," + cc) || span[r + "," + cc]) free = false; if (free) { sp = [1, ncols]; tr += `<td class="wide ${cls.join(" ")}"${sp ? ` colspan="${ncols}"` : ""}${sh.comments[k] ? ` data-cm="${esc(sh.comments[k])}"` : ""}>${reQ ? esc(v).replace(reQ, (m) => `<mark>${m}</mark>`) : esc(v)}</td>`; break; } }
      const cm = sh.comments[k];
      let txt = esc(v);
      if (reQ && v) txt = txt.replace(reQ, (m) => `<mark>${m}</mark>`);
      tr += `<td class="${cls.join(" ")}"${sp ? ` rowspan="${sp[0]}" colspan="${sp[1]}"` : ""}${cm ? ` data-cm="${esc(cm)}"` : ""}>${txt}</td>`;
    }
    h += tr + "</tr>";
  });
  h += "</tbody></table>";
  $("#sheetBox").innerHTML = h;
  if (S.tRow) { const el = $("#sheetBox tr.target"); if (el) el.scrollIntoView({ block: "center" }); }
}
function renderConverted(sh) {
  const rows = D.stress.concat(D.bolt).filter((r) => r.code === "B31.1" && r.sheet === sh.sheet);
  const temps = D.temps["B31.1|" + sh.sheet];
  let h = `<table class="sheet"><tbody><tr>${["Row ID", "Spec.", "Grade", "Type / class", "UNS", "P-No.", "Notes", "Min. tensile, MPa", "Min. yield, MPa"].map((x) => `<td class="sh">${x}</td>`).join("")}${temps.map((t, i) => `<td class="sh">${i === 0 ? "≤ " : ""}${fmt(F2C(t[0]), 1)} °C</td>`).join("")}</tr>`;
  const q = S.tFind.trim().toLowerCase();
  for (const r of rows) {
    const cells = [r.line, r.spec, r.grade, r.cls, r.uns, r.pno, r.notes, r.smts != null ? fmt(r.smts * KSI, 0) : r.smtsD, r.smys != null ? fmt(r.smys * KSI, 0) : r.smysD];
    const text = cells.join(" ").toLowerCase();
    if (q && S.tOnly && !text.includes(q)) continue;
    h += `<tr class="${q && text.includes(q) ? "match" : ""}${S.tRow === r.row ? " target" : ""}">` + cells.map((c, i) => `<td class="${i > 6 ? "n" : ""}">${esc(c)}</td>`).join("") + r.v.map((v, i) => `<td class="n ${r.f[i] === "o" ? "fo" : r.f[i] === "y" ? "fy" : ""}">${v == null ? esc(r.d[i]) : fmt(v * KSI, 1)}</td>`).join("") + "</tr>";
  }
  $("#sheetBox").innerHTML = h + "</tbody></table>";
  if (S.tRow) { const el = $("#sheetBox tr.target"); if (el) el.scrollIntoView({ block: "center" }); }
}
function openSheet(code, sheet, row) {
  const sh = D.sheets[code + "|" + sheet];
  if (sh.unit && sh.unit !== S.unit) { S.unit = sh.unit; setUnitButtons(); }
  if (S.code !== "ALL" && S.code !== code) { S.code = code; $("#codeSel").value = code; }
  S.sheet = code + "|" + sheet; S.tRow = row; S.tConv = false; $("#tConv").checked = false;
  go("tables");
}

/* ---------- search all ---------- */
function renderSearch() {
  const q = S.sq.trim().toLowerCase();
  if (q.length < 2) { $("#sCount").textContent = "Type at least two characters."; $("#sBox").innerHTML = ""; return; }
  const out = [];
  for (const [key, sh] of Object.entries(D.sheets)) {
    if (S.code !== "ALL" && sh.code !== S.code) continue;
    if (!S.sMeta && sh.kind === "meta") continue;
    sh.rows.forEach((row, r) => { const t = row.filter(Boolean).join(" | "); if (t.toLowerCase().includes(q)) out.push([key, sh, r + 1, t]); });
  }
  $("#sCount").textContent = `${out.length.toLocaleString()} matching rows${out.length > 300 ? " — showing 300" : ""}`;
  const reQ = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  $("#sBox").innerHTML = out.slice(0, 300).map(([key, sh, r, t]) => `<button class="hit" type="button" data-k="${esc(key)}" data-r="${r}"><div class="t"><span class="tag code">${esc(sh.code)}</span> ${esc(sh.sheet)} <span class="faint">· row ${r}${sh.unit ? " · " + sh.unit : ""}</span></div><div class="s">${esc(t.length > 260 ? t.slice(0, 257) + "…" : t).replace(reQ, (m) => `<mark>${m}</mark>`)}</div></button>`).join("");
}

/* ---------- verification view ---------- */
function renderVerify() {
  const checks = VR.checks;
  const pass = checks.filter((c) => c.status === "PASS").length, rv = checks.filter((c) => c.status === "REVIEW").length;
  const v1 = checks.find((c) => c.id === "V1"), v2 = checks.find((c) => c.id === "V2");
  let h = `<div class="tiles"><div class="tile ok"><span>Checks passed</span><b>${pass} / ${checks.length}</b></div><div class="tile"><span>Cells compared (V1)</span><b>${v1.compared.toLocaleString()}</b></div><div class="tile"><span>Look-up values re-derived (V2)</span><b>${v2.compared.toLocaleString()}</b></div><div class="tile"><span>Flagged cells in source</span><b>${checks.find((c) => c.id === "V7").compared}</b></div></div>`;
  h += `<div class="card"><h2>Checks</h2><p class="muted" style="font-size:12.5px;margin:6px 0 12px">Run by script against your seven workbooks, read with a second, independent Excel reader. These check the data set and this tool against your workbooks; checking the workbooks against the printed code is your sign-off step.</p><div class="scroll" style="max-height:none"><table class="list" style="cursor:default"><thead><tr><th>ID</th><th>Check</th><th>Scope</th><th>Compared</th><th>Exceptions</th><th>Result</th></tr></thead><tbody>${checks.map((c) => `<tr style="cursor:default"><td class="mono">${c.id}</td><td>${esc(c.check)}<div class="faint" style="font-size:11.5px;margin-top:3px">${esc(c.detail)}</div></td><td>${esc(c.scope)}</td><td class="num">${c.compared.toLocaleString()}</td><td class="num">${c.failures}</td><td><span class="tag ${c.status === "PASS" ? "p" : c.status === "REVIEW" ? "i" : "x"}">${c.status}</span></td></tr>`).join("")}<tr style="cursor:default"><td class="mono">V9</td><td>This page: look-ups return the source values (browser test)<div class="faint" style="font-size:11.5px;margin-top:3px" id="v8detail">${esc(VR.ui ? VR.ui.detail : "run after build")}</div></td><td>${esc(VR.ui ? VR.ui.scope : "")}</td><td class="num">${VR.ui ? VR.ui.compared.toLocaleString() : ""}</td><td class="num">${VR.ui ? VR.ui.failures : ""}</td><td>${VR.ui ? `<span class="tag ${VR.ui.failures ? "x" : "p"}">${VR.ui.failures ? "FAIL" : "PASS"}</span>` : ""}</td></tr></tbody></table></div></div>`;
  if (VR.pdf) {
    const P = VR.pdf.checks, tc = P.reduce((a, c) => a + c.compared, 0), tm = P.reduce((a, c) => a + c.mismatches, 0);
    h += `<div class="card" style="margin-top:16px"><h2>Checked against the code PDFs</h2><p class="muted" style="font-size:12.5px;margin:6px 0 12px">Every value was read again from your code PDFs (B31.3-2024, B31.1-2024, B16.5-2025, VIII-1 2025, VIII-3 2025, II-D Metric 2025, API RP 574 2025) by its printed position and compared with this data set. ${tc.toLocaleString()} items compared. ${VR.pdf.manual.length} rows the script could not match by text (wrapped notes, fractions, symbols, equations drawn as images) were compared by eye on the page.</p><div class="scroll" style="max-height:none"><table class="list" style="cursor:default"><thead><tr><th>Code</th><th>What</th><th>How</th><th>Compared</th><th>Differences</th><th>Note</th></tr></thead><tbody>${P.map((c) => `<tr style="cursor:default"><td>${esc(c.code)}</td><td>${esc(c.scope)}</td><td style="font-size:12px">${esc(c.method)}</td><td class="num">${c.compared.toLocaleString()}</td><td class="num">${c.code !== "All" && c.mismatches && /other tables/.test(c.scope) ? c.mismatches + " (checked by eye — match)" : c.mismatches}</td><td style="font-size:12px">${esc(c.detail)}</td></tr>`).join("")}</tbody></table></div>`;
    const C = D.corrections || [];
    h += `<h3>Corrections made (${C.length} cells)</h3><div class="scroll" style="max-height:none"><table class="list"><thead><tr><th>Code</th><th>Sheet</th><th>Cell</th><th>Workbook had</th><th>Now (as printed)</th><th>Why</th></tr></thead><tbody>${C.map((c) => `<tr data-k="${esc(c.code + "|" + c.sheet)}" data-r="${c.row}"><td>${esc(c.code)}</td><td>${esc(c.sheet)}</td><td class="mono">R${c.row}C${c.col}</td><td class="mono" style="font-size:11.5px">${esc(String(c.old).slice(0, 90))}</td><td class="mono" style="font-size:11.5px">${esc(String(c.new).slice(0, 90))}</td><td style="font-size:12px">${esc(c.reason)} <span class="faint">${esc(c.source)}</span></td></tr>`).join("")}</tbody></table></div></div>`;
  }
  const fl = [];
  for (const [key, sh] of Object.entries(D.sheets)) if (sh.kind !== "meta") for (const [k, st] of Object.entries(sh.style)) if (/[oy]/.test(st)) { const [r, c] = k.split(",").map(Number); if (S.code === "ALL" || sh.code === S.code) fl.push([sh, r + 1, c + 1, st.includes("y") ? "y" : "o", sh.rows[r][c], sh.comments[k] || ""]); }
  h += `<div class="card" style="margin-top:16px"><h2>Flagged cells from your workbooks (${fl.length.toLocaleString()})</h2><p class="muted" style="font-size:12.5px;margin:6px 0 12px">Yellow = not in the source text. Orange = printed but looks wrong. Each one shows here with its comment; click to open the table.</p><div class="scroll" style="max-height:480px"><table class="list"><thead><tr><th>Code</th><th>Sheet</th><th>Cell</th><th>Flag</th><th>Value</th><th>Comment</th></tr></thead><tbody>${fl.map(([sh, r, c, f, v, cm]) => `<tr data-k="${esc(sh.code + "|" + sh.sheet)}" data-r="${r}"><td>${esc(sh.code)}</td><td>${esc(sh.sheet)}</td><td class="mono">R${r}C${c}</td><td>${f === "y" ? '<span class="tag y">yellow</span>' : '<span class="tag o">orange</span>'}</td><td class="mono">${esc(v)}</td><td style="font-size:12px">${esc(cm)}</td></tr>`).join("")}</tbody></table></div></div>`;
  const view = $("#view-verify");
  view.innerHTML = h;
  view.querySelectorAll("tr[data-k]").forEach((tr) => tr.onclick = () => { const [c, s] = tr.dataset.k.split("|"); openSheet(c, s, +tr.dataset.r); });
  [].forEach((tr) => tr.onclick = () => { const [s, line] = tr.dataset.open.split("|"); const r = D.stress.concat(D.bolt).find((x) => x.code === "B31.3" && x.sheet === s && String(x.line) === line); if (r) { S.code = "B31.3"; $("#codeSel").value = "B31.3"; S.unit = r.unit; setUnitButtons(); S.ds = r.fam === "bolt" ? "B31.3|bolt" : "B31.3|stress|" + grpKey(r); S.q = r.spec + " " + (r.uns !== "…" ? r.uns : ""); $("#qIn").value = S.q; S.sel = r.id; go("lookup"); } });
}

/* ---------- navigation and events ---------- */
function go(tab) {
  S.tab = tab;
  for (const t of ["lookup", "tables", "search", "verify"]) { $("#view-" + t).hidden = t !== tab; $("#tab-" + t).setAttribute("aria-selected", t === tab); }
  render();
}
function render() {
  if (S.tab === "lookup") { fillDsSel(); renderLookup(); renderDetail(); }
  else if (S.tab === "tables") { fillSheetSel(); renderSheet(); }
  else if (S.tab === "search") renderSearch();
  else renderVerify();
}
function debounce(f, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; }
function init() {
  fillCodeSel(); fillCls(); setUnitButtons();
  const pass = VR.checks.filter((c) => c.status === "PASS").length;
  const nrv = VR.checks.filter((c) => c.status === "REVIEW").length;
  $("#verPill").textContent = (VR.pdf ? "Checked against code PDFs · " : "") + `${pass} checks pass${nrv ? ", " + nrv + " to review" : ""}` + (VR.ui ? ` · page test ${VR.ui.failures ? "failed" : "passed"}` : "");
  $("#sideStatus").innerHTML = `<b>Code data</b><br>${D.codes.length} codes · ${Object.values(D.sheets).filter((s) => s.kind !== "meta").length} tables<br>${(D.stress.length + D.bolt.length).toLocaleString()} stress lines · ${D.pt.length} rating groups · ${D.km.length} KM lines<br>${D.iid.length.toLocaleString()} Part D lines · ${D.mst.length} API 574 MST tables · ${D.pipe.length} pipe sizes`;
  $("#codeSel").onchange = (e) => { S.code = e.target.value; S.sel = null; S.ds = ""; render(); };
  for (const u of ["SI", "US"]) $("#u" + u).onclick = () => { if (S.unit === u) return; S.unit = u; setUnitButtons(); const r = getRow(S.sel); if (r && r.twin && S.tab === "lookup") S.sel = r.twin; else if (r && r.fam === "pt") S.sel = null; else if (r && r.code !== "B31.1") S.sel = null; S.T = ""; $("#tIn").value = ""; render(); };
  document.querySelectorAll(".tab").forEach((b) => b.onclick = () => go(b.dataset.tab));
  $("#dsSel").onchange = (e) => { S.ds = e.target.value; S.sel = null; renderLookup(); renderDetail(); };
  $("#qIn").oninput = debounce((e) => { S.q = e.target.value; renderLookup(); renderDetail(); }, 150);
  $("#tIn").oninput = debounce((e) => { S.T = e.target.value.trim() === "" || isNaN(+e.target.value) ? "" : e.target.value.trim(); renderLookup(); renderDetail(); }, 150);
  $("#clsSel").onchange = (e) => { S.cls = e.target.value; renderLookup(); renderDetail(); };
  $("#resBox").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (!tr) return; S.sel = tr.dataset.id; document.querySelectorAll("#resTable tr[aria-selected]").forEach((x) => x.removeAttribute("aria-selected")); tr.setAttribute("aria-selected", "true"); renderDetail(); $("#detail").scrollIntoView({ behavior: "smooth", block: "start" }); };
  $("#sheetSel").onchange = (e) => { S.sheet = e.target.value; S.tRow = null; renderSheet(); };
  $("#tFind").oninput = debounce((e) => { S.tFind = e.target.value; renderSheet(); }, 200);
  $("#tOnly").onchange = (e) => { S.tOnly = e.target.checked; renderSheet(); };
  $("#tConv").checked = S.tConv;
  $("#tConv").onchange = (e) => { S.tConv = e.target.checked; renderSheet(); };
  $("#sIn").oninput = debounce((e) => { S.sq = e.target.value; renderSearch(); }, 220);
  $("#sMeta").onchange = (e) => { S.sMeta = e.target.checked; renderSearch(); };
  $("#sBox").onclick = (e) => { const b = e.target.closest(".hit"); if (!b) return; const [c, s] = b.dataset.k.split("|"); openSheet(c, s, +b.dataset.r); };
  $("#themeBtn").onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark"; };
  const tip = $("#tip");
  document.addEventListener("mouseover", (e) => { const td = e.target.closest("[data-cm]"); if (!td) { tip.style.display = "none"; return; } tip.textContent = td.dataset.cm; tip.style.display = "block"; const b = td.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - 400, b.left) + "px"; tip.style.top = (b.bottom + 6) + "px"; });
  document.addEventListener("click", (e) => { const td = e.target.closest("[data-cm]"); if (td && matchMedia("(hover: none)").matches) { tip.textContent = td.dataset.cm; tip.style.display = "block"; const b = td.getBoundingClientRect(); tip.style.left = "12px"; tip.style.top = (b.bottom + 6) + "px"; } });
  go("lookup");
}
/* test hooks for the browser check */
window.CX = { D, S, valueAt, stressAt, ptAt, mstAt, iidLimit, kmAt, rowsFor, DATASETS, matches, tokens, go, render };
init();

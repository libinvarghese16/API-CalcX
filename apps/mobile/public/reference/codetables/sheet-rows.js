/* Rows layout for the Tables tab: each printed row becomes a card listing every column
   heading with its printed value. Reads the same sheet data as the grid; no value is
   computed or converted here. The grid stays available from the Rows / Grid switch. */
(function () {
  "use strict";
  const box = document.getElementById("sheetBox");
  if (!box || typeof renderSheet !== "function") return;
  const holder = box.parentElement;
  const bar = document.createElement("div");
  bar.className = "view-toggle";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Table layout");
  bar.innerHTML = '<button type="button" data-v="rows">Rows</button><button type="button" data-v="grid">Grid</button><span class="vt-note" id="vtNote"></span>';
  holder.insertBefore(bar, box);
  const rowsBox = document.createElement("div");
  rowsBox.className = "rows-view";
  rowsBox.id = "rowsBox";
  holder.insertBefore(rowsBox, box.nextSibling);
  let chosen = null;
  const narrow = () => window.matchMedia("(max-width: 760px)").matches;
  const mode = () => chosen || (narrow() ? "rows" : "grid");
  const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const gridRender = renderSheet;
  let limit = 60;

  function cellAt(sh, r, c, cover) {
    const k = r + "," + c;
    if (cover[k]) { const [r0, c0] = cover[k]; return { v: sh.rows[r0][c0] ?? "", st: sh.style[r0 + "," + c0] || "", cm: sh.comments[r0 + "," + c0] }; }
    return { v: sh.rows[r][c] ?? "", st: sh.style[k] || "", cm: sh.comments[k] };
  }
  function isHeader(sh, r) {
    let n = 0, h = 0;
    sh.rows[r].forEach((v, c) => { if (v !== "" && v != null) { n++; if (/[Hhg]/.test(sh.style[r + "," + c] || "")) h++; } });
    return n > 0 && h === n;
  }
  function flagTag(st) {
    if (st.includes("c")) return '<span class="tag code">corrected</span>';
    if (st.includes("o")) return '<span class="tag o">check</span>';
    if (st.includes("y")) return '<span class="tag y">confirm</span>';
    return "";
  }

  function renderRows() {
    const sh = D.sheets[S.sheet];
    if (!sh) return;
    const isB311 = sh.code === "B31.1" && /^A-\d+$/.test(sh.sheet);
    if (isB311 && S.unit === "SI" && S.tConv) return renderRowsFromGrid();
    const cover = {};
    for (const [r1, c1, r2, c2] of sh.merges) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) cover[r + "," + c] = [r1, c1];
    const q = S.tFind.trim().toLowerCase();
    const reQ = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi") : null;
    const hl = (t) => (reQ ? escH(t).replace(reQ, (m) => "<mark>" + m + "</mark>") : escH(t));
    let head = [];
    let inHead = false;
    const cards = [];
    sh.rows.forEach((row, r) => {
      const filled = row.map((v, c) => [v, c]).filter(([v]) => v !== "" && v != null);
      if (!filled.length) return;
      if (isHeader(sh, r)) { if (!inHead) head = []; head.push(r); inHead = true; return; }
      inHead = false;
      const text = row.join(" ").toLowerCase();
      const hit = q && text.includes(q);
      if (q && S.tOnly && !hit) return;
      cards.push({ r, filled, head: head.slice(), hit });
    });
    const labelParts = (hrows, c) => {
      const parts = [];
      for (const hr of hrows) { const t = String(cellAt(sh, hr, c, cover).v).trim(); if (t && !parts.includes(t)) parts.push(t); }
      return parts;
    };
    let h = "";
    for (const card of cards.slice(0, limit)) {
      const { r, filled, hit } = card;
      if (filled.length === 1) {
        const st = sh.style[r + "," + filled[0][1]] || "";
        h += `<div class="row-note${hit ? " match" : ""}${S.tRow === r + 1 ? " target" : ""}" data-r="${r + 1}"><span class="rn">Row ${r + 1}</span> ${hl(filled[0][0])} ${flagTag(st)}</div>`;
        continue;
      }
      const title = filled.slice(0, 2).map(([v]) => hl(v)).join(" · ");
      let items = "", group = null;
      for (const [v, c] of filled) {
        const cell = cellAt(sh, r, c, cover);
        const parts = labelParts(card.head, c);
        // columns under one shared heading (e.g. stress at each temperature) are grouped under it
        const g = parts.length > 1 ? parts.slice(0, -1).join(" · ") : null;
        if (g !== group) { group = g; if (g) items += `<div class="rv-group">${escH(g)}</div>`; }
        const lab = (g ? parts[parts.length - 1] : parts.join(" · ")) || "Column " + (c + 1);
        const num = /^-?[\d,]+(\.\d+)?(E[+-]\d+)?$/.test(v);
        const fl = flagTag(cell.st);
        const cls = cell.st.includes("c") ? " fc" : cell.st.includes("y") ? " fy" : cell.st.includes("o") ? " fo" : "";
        items += `<div class="rv-item${cls}"><span>${escH(lab)}</span><b class="${num ? "n" : ""}">${hl(v)}</b>${fl}${cell.cm ? `<small class="rv-cm">${escH(cell.cm)}</small>` : ""}</div>`;
      }
      h += `<article class="row-card${hit ? " match" : ""}${S.tRow === r + 1 ? " target" : ""}" data-r="${r + 1}"><header><span class="rn">Row ${r + 1}</span><strong>${title}</strong></header><div class="rv-grid">${items}</div></article>`;
    }
    if (!cards.length) h = '<div class="empty">No rows match.</div>';
    if (cards.length > limit) h += `<button type="button" class="btn more-rows" id="moreRows">Show ${Math.min(60, cards.length - limit)} more of ${cards.length - limit} remaining rows</button>`;
    rowsBox.innerHTML = h;
    const more = document.getElementById("moreRows");
    if (more) more.onclick = () => { limit += 60; renderRows(); };
    document.getElementById("vtNote").textContent = cards.length + " rows";
    if (S.tRow) { const el = rowsBox.querySelector(".target"); if (el) el.scrollIntoView({ block: "center" }); }
  }
  /* B31.1 SI view converted by the grid code: turn its single-header table into cards */
  function renderRowsFromGrid() {
    const t = box.querySelector("table.sheet");
    if (!t) { rowsBox.innerHTML = ""; return; }
    const trs = [...t.rows];
    const heads = [...trs[0].cells].map((td) => td.textContent.trim());
    let h = "";
    for (const tr of trs.slice(1, 1 + limit)) {
      const cells = [...tr.cells];
      const title = cells.slice(1, 3).map((td) => escH(td.textContent)).join(" · ");
      h += `<article class="row-card"><header><span class="rn">${escH(cells[0]?.textContent)}</span><strong>${title}</strong></header><div class="rv-grid">${cells.map((td, i) => td.textContent.trim() ? `<div class="rv-item"><span>${escH(heads[i] || "")}</span><b class="${/^[-\d.,]+$/.test(td.textContent.trim()) ? "n" : ""}">${escH(td.textContent)}</b></div>` : "").join("")}</div></article>`;
    }
    if (trs.length - 1 > limit) h += `<button type="button" class="btn more-rows" id="moreRows">Show more rows</button>`;
    rowsBox.innerHTML = h;
    const more = document.getElementById("moreRows");
    if (more) more.onclick = () => { limit += 60; renderSheet(); };
    document.getElementById("vtNote").textContent = (trs.length - 1) + " rows · values converted to SI from the printed ksi";
  }

  function apply() {
    const m = mode();
    bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === m)));
    box.hidden = m !== "grid";
    rowsBox.hidden = m !== "rows";
  }
  renderSheet = function () {
    const before = S.sheet + "|" + S.tFind + "|" + S.tOnly + "|" + S.unit + "|" + S.tConv;
    if (before !== renderSheet._key) { limit = 60; renderSheet._key = before; }
    gridRender();
    if (mode() === "rows") renderRows();
    apply();
  };
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b) return;
    chosen = b.dataset.v;
    renderSheet();
  });
  window.matchMedia("(max-width: 760px)").addEventListener("change", () => { if (!chosen) renderSheet(); });
  if (!document.getElementById("view-tables").hidden) renderSheet(); else apply();
})();

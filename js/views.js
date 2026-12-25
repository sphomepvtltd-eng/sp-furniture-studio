/* SP Furniture Studio — 2D views: tap-to-edit layout map and dimensioned drawings (SVG strings). */
(function (root) {
'use strict';
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = v => Math.round(v * 10) / 10;
let sid = 0;

/* generic orthographic view. rects use drawing coords with y up. dims: [axis,a,b,at,label] */
function svgView(rects, dims, title) {
  sid++;
  if (!rects.length) return '';
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  rects.forEach(r => { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
  const w = x1 - x0, h = y1 - y0, S0 = Math.max(w, h), M = S0 * 0.17, fs = S0 * 0.034, Y = v => y1 - v;
  const hatch = `<defs><pattern id="h${sid}" patternUnits="userSpaceOnUse" width="${fs * .7}" height="${fs * .7}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${fs * .7}" stroke="#333" stroke-width="${fs * .06}"/></pattern></defs>`;
  const body = rects.map(r => `<rect x="${r.x}" y="${Y(r.y + r.h)}" width="${Math.max(r.w, .5)}" height="${Math.max(r.h, .5)}" fill="${r.ghost ? 'none' : r.fill}" fill-opacity="${r.ghost ? 0 : .9}" stroke="${r.ghost ? '#999' : '#222'}" stroke-width="1" vector-effect="non-scaling-stroke"/>${r.cut ? `<rect x="${r.x}" y="${Y(r.y + r.h)}" width="${r.w}" height="${r.h}" fill="url(#h${sid})" opacity=".35"/>` : ''}`).join('');
  const dm = dims.map(([ax, a, b, at, lab]) => {
    const L = esc(lab);
    if (ax === 'h') { const yy = Y(at); return `<g stroke="var(--acc)" stroke-width="1"><line x1="${a}" y1="${yy}" x2="${b}" y2="${yy}" vector-effect="non-scaling-stroke"/><line x1="${a}" y1="${yy - fs * .4}" x2="${a}" y2="${yy + fs * .4}" vector-effect="non-scaling-stroke"/><line x1="${b}" y1="${yy - fs * .4}" x2="${b}" y2="${yy + fs * .4}" vector-effect="non-scaling-stroke"/></g><text x="${(a + b) / 2}" y="${yy - fs * .35}" font-size="${fs}" text-anchor="middle" fill="var(--acc)">${L}</text>`; }
    const xx = at; return `<g stroke="var(--acc)" stroke-width="1"><line x1="${xx}" y1="${Y(a)}" x2="${xx}" y2="${Y(b)}" vector-effect="non-scaling-stroke"/><line x1="${xx - fs * .4}" y1="${Y(a)}" x2="${xx + fs * .4}" y2="${Y(a)}" vector-effect="non-scaling-stroke"/><line x1="${xx - fs * .4}" y1="${Y(b)}" x2="${xx + fs * .4}" y2="${Y(b)}" vector-effect="non-scaling-stroke"/></g><text x="${xx - fs * .35}" y="${Y((a + b) / 2)}" font-size="${fs}" text-anchor="middle" fill="var(--acc)" transform="rotate(-90 ${xx - fs * .35} ${Y((a + b) / 2)})">${L}</text>`;
  }).join('');
  return `<div class="card"><h2 class="h3">${esc(title)}</h2><svg viewBox="${x0 - M} ${-M} ${w + 2 * M} ${h + 2 * M}" role="img" aria-label="${esc(title)}">${hatch}${body}${dm}</svg></div>`;
}

const zoneLabel = z => z.type === 'door' ? `${Math.max(1, z.n) === 1 && z.swing === 'U' ? 'lift-up door' : Math.max(1, z.n) === 1 && z.swing === 'D' ? 'drop-down door' : `${Math.max(1, z.n)} door${Math.max(1, z.n) > 1 ? 's' : ''}`}${z.s ? ` · ${z.s} ${z.s > 1 ? 'shelves' : 'shelf'}` : ''}${z.rail ? ' · rail' : ''}`
  : z.type === 'drawers' ? `${Math.max(1, z.n)} drawer${Math.max(1, z.n) > 1 ? 's' : ''}` : `Open${z.s ? ` · ${z.s} ${z.s > 1 ? 'shelves' : 'shelf'}` : ''}${z.rail ? ' · rail' : ''}`;

/* tap-to-edit front view: every zone is a button */
function layoutMap(c, b, selSec, selZone) {
  const g = b.meta; if (!g.secs || !g.secs.length) return '';
  const W = g.W, H = g.H, t = g.t, Y = v => H - v, fs = Math.max(W, H) * 0.035, M = Math.max(W, H) * 0.06;
  let out = `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  if (g.P) out += `<rect x="0" y="${Y(g.P)}" width="${W}" height="${g.P}" fill="var(--line)" opacity=".6"/>`;
  g.secs.forEach((s, si) => {
    if (si > 0) out += `<rect x="${s.x - t}" y="${Y(g.H - t)}" width="${t}" height="${g.H - g.P - 2 * t}" fill="var(--mute)" opacity=".5"/>`;
    s.zones.forEach((z, zi) => {
      const on = si === selSec && zi === selZone, cx = s.x + s.w / 2, cy = z.y0 + z.h / 2;
      if (zi > 0) out += `<rect x="${s.x}" y="${Y(z.y0)}" width="${s.w}" height="${t}" fill="var(--mute)" opacity=".5"/>`;
      out += `<rect class="zone${on ? ' on' : ''}" data-sec="${si}" data-zone="${zi}" x="${s.x}" y="${Y(z.y0 + z.h)}" width="${s.w}" height="${z.h}" tabindex="0" role="button" aria-label="Section ${si + 1} zone ${zi + 1}: ${esc(zoneLabel(z))}"/>`;
      if (z.type === 'door') {
        const n = Math.max(1, z.n), sw = n === 2 ? 'P' : (z.swing || 'L'), x0 = s.x, x1 = s.x + s.w, ya = z.y0, yb = z.y0 + z.h, sym = (ax, ay, bx2, by2, cx, cy) => `<path d="M${ax} ${Y(ay)}L${cx} ${Y(cy)}L${bx2} ${Y(by2)}" fill="none" stroke="var(--acc)" stroke-width="1.2" stroke-dasharray="${fs * .35} ${fs * .25}" vector-effect="non-scaling-stroke" pointer-events="none" opacity=".8"/>`;
        if (sw === 'P') { const xm = (x0 + x1) / 2; out += sym(xm, ya, xm, yb, x0, (ya + yb) / 2) + sym(xm, ya, xm, yb, x1, (ya + yb) / 2); }
        else if (sw === 'L') out += sym(x1, ya, x1, yb, x0, (ya + yb) / 2);
        else if (sw === 'R') out += sym(x0, ya, x0, yb, x1, (ya + yb) / 2);
        else if (sw === 'U') out += sym(x0, ya, x1, ya, (x0 + x1) / 2, yb);
        else out += sym(x0, yb, x1, yb, (x0 + x1) / 2, ya);
        for (let i = 1; i < n; i++) { const x = s.x + s.w * i / n; out += `<line x1="${x}" y1="${Y(z.y0 + z.h)}" x2="${x}" y2="${Y(z.y0)}" stroke="var(--ink)" stroke-dasharray="${fs * .4} ${fs * .3}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`; } }
      if (z.type === 'drawers') { const n = Math.max(1, z.n); for (let i = 1; i < n; i++) { const y = z.y0 + z.h * i / n; out += `<line x1="${s.x}" y1="${Y(y)}" x2="${s.x + s.w}" y2="${Y(y)}" stroke="var(--ink)" stroke-dasharray="${fs * .4} ${fs * .3}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`; } }
      if (z.type !== 'drawers' && z.s > 0) for (let j = 0; j < z.s; j++) { const y = z.y0 + (z.shelfGap || 0) * (j + 1) + t * j; out += `<line x1="${s.x + s.w * .08}" y1="${Y(y)}" x2="${s.x + s.w * .92}" y2="${Y(y)}" stroke="var(--mute)" stroke-width="1.5" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
      if (z.rail) out += `<line x1="${s.x + s.w * .06}" y1="${Y(z.y0 + z.h - 60)}" x2="${s.x + s.w * .94}" y2="${Y(z.y0 + z.h - 60)}" stroke="var(--ink)" stroke-width="3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      const f = Math.min(fs, s.w / 9, z.h / 3.2);
      const halo = `paint-order="stroke" stroke="var(--panel)" stroke-width="${f * .35}" stroke-linejoin="round"`;
      out += `<text x="${cx}" y="${Y(cy) - f * .2}" font-size="${f}" text-anchor="middle" fill="var(--ink)" font-weight="600" pointer-events="none" ${halo}>${esc(zoneLabel(z))}</text><text x="${cx}" y="${Y(cy) + f * 1.05}" font-size="${f * .85}" text-anchor="middle" fill="var(--mute)" pointer-events="none" ${halo}>${Math.round(z.h)}${z.auto ? ' auto' : ''}</text>`;
    });
  });
  return `<svg class="lmap" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" role="group" aria-label="Cabinet layout. Tap a zone to edit it.">${out}</svg>`;
}

function drawings(c, b, selSec) {
  const g = b.meta, B = b.boxes; if (!B.length || !g.secs) return '';
  const fill = x => x.col, out = [];
  const front = noF => B.filter(x => !(noF && (x.kind === 'f' || x.kind === 'h'))).sort((p, q) => (p.z + p.sz) - (q.z + q.sz)).map(x => ({ x: x.x, y: x.y, w: x.sx, h: x.sy, fill: fill(x) }));
  const dimsF = [['h', 0, g.W, -g.H * 0.07, `${g.W}`], ['v', 0, g.H, -g.W * 0.09 - g.H * 0.02, `${g.H}`]];
  if (g.P) dimsF.push(['v', 0, g.P, g.W + g.H * 0.06, `${g.P}`]);
  out.push(svgView(front(false), dimsF, 'Front view'));
  const dimsI = [];
  g.secs.forEach(s => dimsI.push(['h', s.x, s.x + s.w, -g.H * 0.07, `${r1(s.w)}`]));
  const s0 = g.secs[Math.min(selSec || 0, g.secs.length - 1)];
  s0.zones.forEach(z => dimsI.push(['v', z.y0, z.y0 + z.h, g.W + g.H * 0.05, `${r1(z.h)}`]));
  out.push(svgView(front(true), dimsI, `Front view, fronts removed (heights: section ${s0.i + 1})`));
  const xs = s0.x + s0.w / 2, side = B.find(x => x.name.startsWith('Side'));
  const sec = [{ x: 0, y: side.y, w: g.D, h: side.sy, ghost: true }].concat(B.filter(x => !x.name.startsWith('Side') && x.x <= xs && x.x + x.sx >= xs).map(x => ({ x: x.z, y: x.y, w: x.sz, h: x.sy, fill: fill(x), cut: x.kind !== 'f' && x.kind !== 'h' })));
  const dimsS = [['h', 0, g.D, -g.H * 0.07, `${g.D}`], ['v', 0, g.H, -g.H * 0.08, `${g.H}`]];
  if (g.grooved) dimsS.push(['h', 0, g.gSet, g.H + g.H * 0.03, `${g.gSet}`]);
  if (c.plinthType !== 'none' && g.P) dimsS.push(['h', g.D - (+c.pSet), g.D, -g.H * 0.03, `${c.pSet}`]);
  out.push(svgView(sec, dimsS, `Side section through section ${s0.i + 1}`));
  const dz = s0.zones.find(z => z.type === 'drawers') || g.secs.flatMap(s => s.zones).find(z => z.type === 'drawers');
  if (dz) {
    const ds = g.secs.find(s => s.zones.includes(dz)), zc = dz.zb + dz.RL / 2, ylo = dz.y0 - g.t - 5, yhi = dz.y0 + dz.slot + 5;
    const cut = B.filter(x => x.kind !== 'f' && x.kind !== 'h' && x.z <= zc && x.z + x.sz >= zc && x.y < yhi && x.y + x.sy > ylo && x.x + x.sx > ds.x - g.t - 5 && x.x < ds.x + ds.w + g.t + 5)
      .map(x => { const y = Math.max(x.y, ylo), y2 = Math.min(x.y + x.sy, yhi), xa = Math.max(x.x, ds.x - g.t), xb = Math.min(x.x + x.sx, ds.x + ds.w + g.t); return { x: xa, y, w: xb - xa, h: y2 - y, fill: fill(x), cut: true }; });
    out.push(svgView(cut, [['h', ds.x, ds.x + dz.rClr, yhi + ds.w * 0.03, `${dz.rClr}`], ['h', ds.x + dz.rClr, ds.x + ds.w - dz.rClr, ylo - ds.w * 0.06, `Box ${r1(dz.bw)}`], ['v', dz.y0 + 15, dz.y0 + 15 + dz.bh, ds.x + ds.w * 0.5, `${dz.bh}`]], 'Section through one drawer'));
    const dt = B.filter(x => x.name && x.name.startsWith('Drawer') && x.kind !== 'f' && x.sec === ds.i && x.zone === dz.j && x.y < dz.y0 + dz.slot)
      .sort((p, q) => (p.name === 'Drawer base' ? 0 : 1) - (q.name === 'Drawer base' ? 0 : 1)).map(x => ({ x: x.x, y: x.z, w: x.sx, h: x.sz, fill: fill(x), cut: x.name !== 'Drawer base' }));
    out.push(svgView(dt, [['h', ds.x + dz.rClr, ds.x + ds.w - dz.rClr, dz.zb - ds.w * 0.06, `${r1(dz.bw)}`], ['v', dz.zb, dz.zb + dz.RL, ds.x + dz.rClr - ds.w * 0.06, `${dz.RL}`]], 'Drawer box, plan view'));
  }
  return out.join('');
}


/* ---------- panel saw cutting maps ---------- */
const COLS = ['#d7e8d9', '#f0dcc2', '#d9e2ef', '#efd9d9', '#e5e0f0', '#e9ecd0'];
function sheetSVG(m, sh, T, cuts) {
  const L = m.L, W = m.W, top = 70, fsM = 34;
  let o = `<rect x="0" y="${top}" width="${L}" height="${W}" fill="#fbfaf7" stroke="#555" stroke-width="4"/><rect x="${T}" y="${top + T}" width="${L - 2 * T}" height="${W - 2 * T}" fill="none" stroke="#aaa" stroke-dasharray="12 8" stroke-width="2"/>`;
  o += `<path d="M0 ${top - 8}h${L}" stroke="#1f5a3a" stroke-width="6"/><text x="${L / 2}" y="${top - 22}" font-size="${fsM}" text-anchor="middle" fill="#1f5a3a" font-weight="700">FENCE SIDE · ${L} mm${m.grain ? ' · grain runs this way ↔' : ''}</text>`;
  o += `<path d="M0 ${top}l70 0l-70 70z" fill="#c8371e"/><text x="12" y="${top + 100}" font-size="26" fill="#c8371e" font-weight="700">START</text>`;
  sh.offcuts.forEach(f => { o += `<rect x="${T + f.x}" y="${top + T + f.y}" width="${f.w}" height="${f.h}" fill="#eeeeee" stroke="#bbb" stroke-width="2"/>${f.w > 160 && f.h > 60 ? `<text x="${T + f.x + f.w / 2}" y="${top + T + f.y + f.h / 2}" font-size="${Math.min(30, f.h / 3)}" text-anchor="middle" dominant-baseline="middle" fill="#888">offcut ${f.w}×${f.h}</text>` : ''}`; });
  sh.parts.forEach(q => {
    const ci = parseInt(q.code) % COLS.length, fs = Math.max(18, Math.min(60, Math.min(q.w, q.h) / 4)), cx = T + q.x + q.w / 2, cy = top + T + q.y + q.h / 2;
    o += `<rect x="${T + q.x}" y="${top + T + q.y}" width="${q.w}" height="${q.h}" fill="${COLS[ci]}" stroke="#333" stroke-width="3"/><text x="${cx}" y="${cy}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" fill="#1a1a1a" font-weight="700">${esc(q.code)}</text>${q.h > fs * 3 && q.w > fs * 5 ? `<text x="${cx}" y="${cy + fs * 1.1}" font-size="${fs * .75}" text-anchor="middle" dominant-baseline="middle" fill="#444">${q.w}×${q.h}${q.rot ? ' ↻' : ''}</text>` : ''}`;
  });
  if (cuts) sh.cuts.forEach((c, i) => {
    const mx = T + (c.x1 + c.x2) / 2, my = top + T + (c.y1 + c.y2) / 2;
    o += `<line x1="${T + c.x1}" y1="${top + T + c.y1}" x2="${T + c.x2}" y2="${top + T + c.y2}" stroke="#c8371e" stroke-width="3"/><circle cx="${mx}" cy="${my}" r="24" fill="#c8371e"/><text x="${mx}" y="${my + 1}" font-size="26" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-weight="700">${i + 1}</text>`;
  });
  return `<svg viewBox="0 0 ${L} ${W + top}" role="img" aria-label="Cutting map">${o}</svg>`;
}
function cutTable(sh, m) {
  return `<table class="ct"><thead><tr><th class="n">Cut</th><th>Type</th><th class="n">Set to (mm)</th><th class="n">Cut length (mm)</th></tr></thead><tbody>${sh.cuts.map((c, i) => `<tr><td class="n">${i + 1}</td><td>${c.dir === 'H' ? `Rip, along the ${m.L} edge` : 'Cross cut'}</td><td class="n">${c.d}</td><td class="n">${c.len}</td></tr>`).join('')}</tbody></table><p class="note">Set to = distance from the edge of the piece on the fence side (rips) or the start end (cross cuts). Cut in this order.</p>`;
}

/* ---------- printable cutting report (OptiCut style) ---------- */
function report(P, S, mat, today) {
  const sqft = a => (a / 92903.04).toFixed(1), m2 = a => (a / 1e6).toFixed(2);
  const edgeTxt = r => [r.el ? r.el + 'L' : '', r.ew ? r.ew + 'W' : ''].filter(Boolean).join(' ') || '—';
  const head = (t, sub) => `<div class="rh"><div><b>SP Home Construction (Pvt) Ltd</b><br>${esc(S.project || 'Project')} · ${esc(today)}</div><div class="rt">${esc(t)}${sub ? `<br><span>${esc(sub)}</span>` : ''}</div></div>`;
  let out = `<section class="pg">${head('Cutting list', `Saw kerf ${S.kerf} mm · sheet trim ${S.trim} mm`)}<table><thead><tr><th>Code</th><th>Material</th><th>Cabinet</th><th>Part</th><th class="n">L</th><th class="n">W</th><th class="n">Qty</th><th>Edge</th></tr></thead><tbody>${P.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(mat(r.mat).name)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td class="n">${r.cl}</td><td class="n">${r.cw}</td><td class="n">${r.qty}</td><td>${edgeTxt(r)}</td></tr>`).join('')}<tr class="tot"><td colspan="6">Total pieces</td><td class="n">${P.rows.reduce((a, r) => a + r.qty, 0)}</td><td></td></tr></tbody></table></section>`;
  let maps = [], n = 0;
  P.plans.forEach(p => p.n.groups.forEach(g => { n++; maps.push({ n, p, g }); }));
  const totSheets = P.plans.reduce((a, p) => a + p.n.sheets.length, 0), totArea = P.plans.reduce((a, p) => a + p.n.sheets.length * p.m.L * p.m.W, 0);
  const used = P.plans.reduce((a, p) => a + p.n.sheets.reduce((b, s) => b + s.parts.reduce((c, q) => c + q.w * q.h, 0), 0), 0);
  const cutM = P.plans.reduce((a, p) => a + p.n.sheets.reduce((b, s) => b + s.cutLen, 0), 0) / 1000, edgeM = P.plans.reduce((a, p) => a + p.edge, 0);
  const failed = P.plans.flatMap(p => p.n.bad.map(b => ({ m: p.m, b })));
  out += `<section class="pg">${head('Summary')}<h3>Required boards</h3><table><thead><tr><th>Material</th><th>Size</th><th class="n">Sheets</th><th class="n">Area m²</th><th class="n">Area sq ft</th></tr></thead><tbody>${P.plans.map(p => `<tr><td>${esc(p.m.name)}</td><td>${p.m.L} × ${p.m.W}</td><td class="n">${p.n.sheets.length}</td><td class="n">${m2(p.n.sheets.length * p.m.L * p.m.W)}</td><td class="n">${sqft(p.n.sheets.length * p.m.L * p.m.W)}</td></tr>`).join('')}</tbody></table>
<h3>Cutting maps</h3><table><thead><tr><th class="n">Map</th><th>Material</th><th class="n">Make</th><th class="n">Pieces</th><th class="n">Waste</th><th class="n">Cuts</th><th class="n">Cutting m</th></tr></thead><tbody>${maps.map(x => { const u = x.g.sheet.parts.reduce((a, q) => a + q.w * q.h, 0) / (x.p.m.L * x.p.m.W); return `<tr><td class="n">${x.n}</td><td>${esc(x.p.m.name)}</td><td class="n">×${x.g.copies}</td><td class="n">${x.g.sheet.parts.length}</td><td class="n">${Math.round((1 - u) * 100)}%</td><td class="n">${x.g.sheet.cuts.length}</td><td class="n">${(x.g.sheet.cutLen / 1000).toFixed(1)}</td></tr>`; }).join('')}</tbody></table>
<h3>Totals</h3><table><tbody><tr><td>Sheets</td><td class="n">${totSheets}</td></tr><tr><td>Board area</td><td class="n">${m2(totArea)} m² (${sqft(totArea)} sq ft)</td></tr><tr><td>Parts area</td><td class="n">${m2(used)} m² (${sqft(used)} sq ft)</td></tr><tr><td>Waste</td><td class="n">${totArea ? Math.round((1 - used / totArea) * 100) : 0}%</td></tr><tr><td>Saw cutting length</td><td class="n">${cutM.toFixed(1)} m</td></tr><tr><td>Edge banding</td><td class="n">${edgeM.toFixed(1)} m</td></tr></tbody></table>
${failed.length ? `<h3>Not placed</h3><p>${failed.map(f => `${esc(f.b.code)} ${f.b.w}×${f.b.h} (${esc(f.m.name)}): bigger than the sheet`).join('<br>')}</p>` : ''}</section>`;
  maps.forEach(x => {
    const sh = x.g.sheet, m = x.p.m, u = sh.parts.reduce((a, q) => a + q.w * q.h, 0) / (m.L * m.W);
    out += `<section class="pg">${head(`Map ${x.n} of ${maps.length}`, `${m.name} · ${m.L} × ${m.W} · make ×${x.g.copies}`)}
<p class="howto"><b>How to place the board:</b> face side up, the ${m.L} mm edge against the saw fence, the red START corner at the fence end. ${m.grain ? `Grain runs along the ${m.L} mm edge; parts are not turned. ` : 'Parts marked ↻ are turned 90°. '}First trim ${S.trim} mm off the fence edge and the start end. Then make the numbered cuts in order. Blade ${S.kerf} mm.</p>
${sheetSVG(m, sh, +S.trim, true)}
<p class="note">${sh.parts.length} pieces · waste ${Math.round((1 - u) * 100)}% · ${sh.cuts.length} cuts · ${(sh.cutLen / 1000).toFixed(1)} m of cutting${sh.offcuts.length ? ` · keep offcuts: ${sh.offcuts.map(f => `${f.w}×${f.h}`).join(', ')}` : ''}</p>
<div class="two"><div>${cutTable(sh, m)}</div><div><table><thead><tr><th>Code</th><th>Part</th><th>Cabinet</th><th class="n">Size</th></tr></thead><tbody>${[...new Map(sh.parts.map(q => [q.code, q])).values()].map(q => { const r = P.rows.find(z => z.code === q.code); return `<tr><td>${esc(q.code)}</td><td>${esc(q.name)}</td><td>${esc(r ? r.cab : '')}</td><td class="n">${q.w}×${q.h}</td></tr>`; }).join('')}</tbody></table></div></div></section>`;
  });
  return out + phase4Report(P, S, today);
}

/* ---------- drilling sheets ---------- */
function drillSVG(r) {
  const L = r.cl, W = r.cw, isDoor = r.holes.some(h => h.type === 'cup'), pad = 60, sc = 1;
  let o = `<rect x="0" y="0" width="${L}" height="${W}" fill="#fbfaf7" stroke="#333" stroke-width="3"/>`;
  o += isDoor ? `<line x1="0" y1="0" x2="${L}" y2="0" stroke="#1f5a3a" stroke-width="10"/><text x="${L / 2}" y="-18" font-size="30" text-anchor="middle" fill="#1f5a3a" font-weight="700">HINGE EDGE (back face up)</text>`
    : `<line x1="0" y1="${W}" x2="${L}" y2="${W}" stroke="#1f5a3a" stroke-width="10"/><text x="${L / 2}" y="${W + 42}" font-size="30" text-anchor="middle" fill="#1f5a3a" font-weight="700">FRONT EDGE</text><text x="10" y="-14" font-size="26" fill="#555">0 = bottom end</text>`;
  r.holes.forEach(h => {
    if (h.type === 'cup') o += `<circle cx="${h.x}" cy="${h.y}" r="${h.d / 2}" fill="#c8371e" fill-opacity=".25" stroke="#c8371e" stroke-width="3"/><text x="${h.x}" y="${h.y + h.d / 2 + 34}" font-size="28" text-anchor="middle" fill="#c8371e">${h.x}</text>`;
    if (h.type === 'pins') h.y.forEach(yy => { for (let x = h.x0; x <= h.x1 + 0.1; x += h.pitch) o += `<circle cx="${x}" cy="${yy}" r="6" fill="#333"/>`; });
    if (h.type === 'plate') o += `<circle cx="${h.x - 16}" cy="${h.y}" r="7" fill="#c8371e"/><circle cx="${h.x + 16}" cy="${h.y}" r="7" fill="#c8371e"/>`;
    if (h.type === 'line') o += `<line x1="${h.x}" y1="0" x2="${h.x}" y2="${W}" stroke="#1f5a3a" stroke-width="3" stroke-dasharray="14 10"/>`;
  });
  return `<svg viewBox="${-pad} ${-pad} ${L + 2 * pad} ${W + 2 * pad}" role="img" aria-label="Drilling layout">${o}</svg>`;
}
function drillRows(r) {
  const out = [];
  r.holes.forEach(h => {
    if (h.type === 'cup') out.push(['Hinge cup', `Ø${h.d} × ${h.dep} deep`, h.along || `${h.x} from end`, h.across || `${h.y} from hinge edge`]);
    if (h.type === 'pins') out.push([`Shelf pins (${h.face})`, 'Ø5 × 12 deep', `${h.x0} to ${h.x1}, every ${h.pitch}`, `${h.y.join(' and ')} from back edge`]);
    if (h.type === 'plate') out.push([`Hinge plate (${h.face})`, '2 screws, 32 apart', `${h.x} (centre)`, `${h.y} from back edge`]);
    if (h.type === 'line') out.push([`${h.label} (${h.face})`, 'mark line', `${h.x}`, '—']);
  });
  return out;
}
function drillSheets(P, S, today, onlyCi) {
  const rows = P.rows.filter(r => r.holes && r.holes.length && (onlyCi == null || r.ci === onlyCi));
  if (!rows.length) return '<p class="note">No drilling on these parts.</p>';
  return rows.map(r => `<section class="pg drill"><div class="rh"><div><b>SP Home Construction (Pvt) Ltd</b><br>${esc(S.project || 'Project')} · ${esc(today)}</div><div class="rt">Drilling: ${esc(r.code)}<br><span>${esc(r.name)} · ${esc(r.cab)} · ${r.cl} × ${r.cw} · make ${r.qty}</span></div></div>
${drillSVG(r)}<p class="note">Positions in mm. Along the part: measured from the bottom end (walls) or the top end (doors). Across: measured from the edge named. Shelf pin rows sit 37 mm in from the front edge and 37 mm in from the back${r.name.startsWith('Side') ? ' (inside the back groove)' : ''}.</p>
<table><thead><tr><th>Hole</th><th>Size</th><th>Along the part</th><th>Across the part</th></tr></thead><tbody>${drillRows(r).map(x => `<tr>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('');
}

/* ---------- part labels with QR, A4 sheet 3 × 8 (70 × 37 mm) ---------- */
function qrSVG(text, size) {
  if (typeof qrcode === 'undefined') return '';
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" width="${size}" height="${size}" shape-rendering="crispEdges"><path d="${d}" fill="#000"/></svg>`;
}
function edgeMark(r) {
  const t = r.el, w = r.ew;
  return `<svg viewBox="0 0 60 36" width="16mm" height="9.6mm"><rect x="4" y="4" width="52" height="28" fill="none" stroke="#999" stroke-width="1"/>${t >= 1 ? '<line x1="4" y1="4" x2="56" y2="4" stroke="#000" stroke-width="4"/>' : ''}${t >= 2 ? '<line x1="4" y1="32" x2="56" y2="32" stroke="#000" stroke-width="4"/>' : ''}${w >= 1 ? '<line x1="4" y1="4" x2="4" y2="32" stroke="#000" stroke-width="4"/>' : ''}${w >= 2 ? '<line x1="56" y1="4" x2="56" y2="32" stroke="#000" stroke-width="4"/>' : ''}</svg>`;
}
function labels(P, S, mat) {
  const list = [];
  P.rows.forEach(r => { for (let i = 0; i < r.qty; i++) list.push({ r, i: i + 1 }); });
  const pages = [];
  for (let i = 0; i < list.length; i += 24) pages.push(list.slice(i, i + 24));
  return pages.map(pg => `<section class="pg lsheet">${pg.map(({ r, i }) => `<div class="lab"><div class="lq">${qrSVG(`SPFS|${S.project || ''}|${r.code}|${r.cl}x${r.cw}|${i}/${r.qty}`, '22mm')}</div><div class="lt"><b>${esc(r.code)}</b> <span>${i}/${r.qty}</span><br>${esc(r.name)}<br><small>${esc(r.cab)}</small><br><b>${r.cl} × ${r.cw}</b><br><small>${esc(mat(r.mat).name)}</small></div><div class="le">${edgeMark(r)}</div></div>`).join('')}</section>`).join('');
}

/* ---------- quotation on SP Home letterhead ---------- */
function quotation(P, S, mat, today) {
  const q = S.quote || {}, lkr = n => 'Rs. ' + Math.round(n).toLocaleString('en-US');
  const grip = { handle: 'with handles', jgroove: 'handleless, J-groove', bevel: 'handleless, finger bevel', gola: 'handleless, Gola profile', push: 'push-to-open', lip: 'lip pull' };
  const desc = c => {
    if (c.kind === 'steel') return `${c.W} W × ${c.H} H × ${c.D} D mm steel ${c.type} frame, ${c.finish === 'galv' ? 'galvanised and powder coated' : 'powder coated'}${c.topMat !== 'none' ? `, ${mat(c.topMat).name} top` : ''}${c.outdoor ? ', outdoor grade' : ''}.`;
    if (c.kind === 'uph') return `${c.W} W × ${c.D} D × ${c.H} H mm ${c.type}${c.type === 'sofa' ? `, ${c.n} seats` : ''}. ${mat(c.frameMat).name} frame, foam ${c.dSeat} density seat, ${c.fabName} fabric${c.outdoor ? ', outdoor grade' : ''}.`;
    const z = c.cols.flatMap(s => s.zones), nd = z.filter(x => x.type === 'door').reduce((a, x) => a + Math.max(1, x.n), 0), nr = z.filter(x => x.type === 'drawers').reduce((a, x) => a + Math.max(1, x.n), 0), ns = z.reduce((a, x) => a + (x.type !== 'drawers' ? x.s : 0), 0), rail = z.some(x => x.rail);
    return `${c.W} W × ${c.H} H × ${c.D} D mm. ${[nd ? `${nd} door${nd > 1 ? 's' : ''}` : '', nr ? `${nr} drawer${nr > 1 ? 's' : ''}` : '', ns ? `${ns} shelves` : '', rail ? 'hanging rail' : ''].filter(Boolean).join(', ')}. Carcass ${mat(c.carc).name}, fronts ${mat(c.door).name}, ${grip[c.grip] || ''}.`;
  };
  const sub = P.cabPrice.reduce((a, x) => a + x.total, 0), disc = sub * (+q.disc || 0) / 100, vat = (sub - disc) * (+q.vat || 0) / 100, tot = sub - disc + vat;
  const logo = S.logo ? `<img src="${S.logo}" alt="SP Home logo" class="qlogo">` : `<div class="qmark">SP<span>HOME</span></div>`;
  return `<section class="pg quote"><div class="qhead">${logo}<div class="qco"><b>SP HOME CONSTRUCTION (PVT) LTD</b><br>No 14, Cross Road, Galwanguwa, Narammala<br>Tel 077 806 0860 · 076 101 0860 · 037 224 9361<br>sphomepvtltd@gmail.com · PV 00201798</div></div>
<h1 class="qt">QUOTATION</h1>
<table class="qmeta"><tbody><tr><td><b>To</b><br>${esc(q.client || '')}${q.addr ? '<br>' + esc(q.addr).replace(/\n/g, '<br>') : ''}</td><td class="n"><b>No</b> ${esc(q.no || '')}<br><b>Date</b> ${esc(today)}<br><b>Project</b> ${esc(S.project || '')}</td></tr></tbody></table>
<table class="qitems"><thead><tr><th>#</th><th>Description</th><th class="n">Qty</th><th class="n">Unit price</th><th class="n">Amount</th></tr></thead><tbody>${S.cabs.map((c, i) => `<tr><td>${i + 1}</td><td><b>${esc(c.name)}</b><br><small>${esc(desc(c))}</small></td><td class="n">${Math.max(1, c.qty | 0)}</td><td class="n">${lkr(P.cabPrice[i].unit)}</td><td class="n">${lkr(P.cabPrice[i].total)}</td></tr>`).join('')}
<tr><td colspan="4" class="n">Sub total</td><td class="n">${lkr(sub)}</td></tr>${disc ? `<tr><td colspan="4" class="n">Discount ${q.disc}%</td><td class="n">− ${lkr(disc)}</td></tr>` : ''}${vat ? `<tr><td colspan="4" class="n">VAT ${q.vat}%</td><td class="n">${lkr(vat)}</td></tr>` : ''}<tr class="tot"><td colspan="4" class="n">Total</td><td class="n">${lkr(tot)}</td></tr></tbody></table>
${q.terms ? `<h3>Terms</h3><p>${esc(q.terms).replace(/\n/g, '<br>')}</p>` : ''}
<div class="qsign"><div>Prepared by<br><br>..............................<br>SP Home Construction (Pvt) Ltd</div><div>Accepted by<br><br>..............................<br>Client</div></div></section>`;
}

/* ---------- Phase 4 views ---------- */
function genericDrawings(c, b) {
  const B = b.boxes; if (!B.length) return '';
  const g = b.meta, fr = B.slice().sort((p, q) => (p.z + p.sz) - (q.z + q.sz)).map(x => ({ x: x.x, y: x.y, w: x.sx, h: x.sy, fill: x.col }));
  let maxY = 0, maxX = 0, maxZ = 0; B.forEach(x => { maxY = Math.max(maxY, x.y + x.sy); maxX = Math.max(maxX, x.x + x.sx); maxZ = Math.max(maxZ, x.z + x.sz); });
  const sd = B.slice().sort((p, q) => (q.x + q.sx) - (p.x + p.sx)).map(x => ({ x: x.z, y: x.y, w: x.sz, h: x.sy, fill: x.col }));
  const tp = B.slice().sort((p, q) => (p.y + p.sy) - (q.y + q.sy)).map(x => ({ x: x.x, y: maxZ - x.z - x.sz, w: x.sx, h: x.sz, fill: x.col }));
  return svgView(fr, [['h', 0, maxX, -maxY * 0.07, `${Math.round(maxX)}`], ['v', 0, maxY, -maxX * 0.08, `${Math.round(maxY)}`]], 'Front view')
    + svgView(sd, [['h', 0, maxZ, -maxY * 0.07, `${Math.round(maxZ)}`], ['v', 0, maxY, -maxZ * 0.12, `${Math.round(maxY)}`]], 'Side view')
    + svgView(tp, [['h', 0, maxX, -maxZ * 0.1, `${Math.round(maxX)}`], ['v', 0, maxZ, -maxX * 0.06, `${Math.round(maxZ)}`]], 'Top view');
}
const BCOL = ['#c9d3da', '#e3d3bd', '#d5e2d5', '#e6d6e6', '#d9dfef', '#efe3c8'];
function steelSVG(p, g) {
  const L = +p.sec.stock || 6000, rowH = 120, n = 1;
  let o = `<rect x="0" y="0" width="${L}" height="${rowH}" fill="#f4f4f4" stroke="#666" stroke-width="4"/>`, x = 0;
  g.bar.cuts.forEach((c, i) => { const ci = parseInt(c.code.slice(1)) % BCOL.length; o += `<rect x="${x}" y="0" width="${c.len}" height="${rowH}" fill="${BCOL[ci]}" stroke="#333" stroke-width="3"/>${c.len > 260 ? `<text x="${x + c.len / 2}" y="${rowH / 2 - 8}" font-size="44" text-anchor="middle" dominant-baseline="middle" font-weight="700">${esc(c.code)}</text><text x="${x + c.len / 2}" y="${rowH / 2 + 34}" font-size="34" text-anchor="middle" dominant-baseline="middle" fill="#444">${c.len}</text>` : ''}`; x += c.len + (i < g.bar.cuts.length - 1 ? 3 : 0); });
  if (g.bar.left > 0) o += `<text x="${x + g.bar.left / 2}" y="${rowH / 2 + 12}" font-size="34" text-anchor="middle" fill="#888">left ${Math.round(g.bar.left)}</text>`;
  return `<svg viewBox="-10 -10 ${L + 20} ${rowH + 20}" role="img" aria-label="Bar cutting">${o}</svg>`;
}
function fabricSVG(p) {
  const len = Math.max(500, p.metres * 1000), w = p.width;
  let o = `<rect x="0" y="0" width="${len}" height="${w}" fill="#f7f4ee" stroke="#666" stroke-width="6"/>`;
  p.sheet.parts.forEach(q => { const ci = parseInt(q.code.slice(1)) % BCOL.length, fs = Math.max(30, Math.min(80, Math.min(q.w, q.h) / 4)); o += `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${BCOL[ci]}" stroke="#333" stroke-width="4"/>${q.w > fs * 3 && q.h > fs * 1.5 ? `<text x="${q.x + q.w / 2}" y="${q.y + q.h / 2}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" font-weight="700">${esc(q.code)}</text>` : ''}`; });
  for (let m = 1000; m < len; m += 1000) o += `<line x1="${m}" y1="${w}" x2="${m}" y2="${w + 60}" stroke="#333" stroke-width="4"/><text x="${m}" y="${w + 120}" font-size="70" text-anchor="middle">${m / 1000} m</text>`;
  return `<svg viewBox="-20 -20 ${len + 40} ${w + 170}" role="img" aria-label="Fabric layout">${o}</svg>`;
}
function phase4Report(P, S, today) {
  const head = t => `<div class="rh"><div><b>SP Home Construction (Pvt) Ltd</b><br>${esc(S.project || 'Project')} · ${esc(today)}</div><div class="rt">${esc(t)}</div></div>`;
  let out = '';
  if (P.steel.rows.length) out += `<section class="pg">${head('Steel cutting')}<table><thead><tr><th>Code</th><th>Item</th><th>Member</th><th>Section</th><th class="n">Length</th><th class="n">Qty</th></tr></thead><tbody>${P.steel.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td>${esc((P.steel.plans.find(p => p.rows.includes(r)) || {}).sec?.name || '')}</td><td class="n">${r.len}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table>${P.steel.plans.map(p => `<h3>${esc(p.sec.name)}: ${p.n.bars.length} bars of ${p.sec.stock} mm · ${p.kg.toFixed(1)} kg</h3>${p.n.groups.map(g => `<p class="note">Cut ×${g.copies}${g.bar.left > 0 ? ` · offcut ${Math.round(g.bar.left)} mm` : ''}</p>${steelSVG(p, g)}`).join('')}`).join('')}</section>`;
  if (P.fabric.plans.length) out += `<section class="pg">${head('Fabric and foam')}${P.fabric.plans.map(p => `<h3>${esc(p.name)} · roll ${p.width} mm · ${p.metres} m</h3>${fabricSVG(p)}<table><thead><tr><th>Code</th><th>Item</th><th>Panel (incl. 15 mm seams)</th><th class="n">Size</th><th class="n">Qty</th></tr></thead><tbody>${p.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td class="n">${r.L} × ${r.W}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table>`).join('')}
${P.foam.rows.length ? `<h3>Foam</h3><table><thead><tr><th>Code</th><th>Item</th><th>Piece</th><th class="n">L × W × T</th><th class="n">Density</th><th class="n">Qty</th></tr></thead><tbody>${P.foam.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td class="n">${r.L} × ${r.W} × ${r.T}</td><td class="n">${r.d}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table>` : ''}</section>`;
  return out;
}

/* ---------- project, room and proposal views ---------- */
const KCOL = { cabinet: '#e9d9b8', steel: '#cfd6db', uph: '#dcc6a6' };
function thumbSVG(b) {
  const B = b.boxes; if (!B.length) return '';
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  B.forEach(x => { x0 = Math.min(x0, x.x); y0 = Math.min(y0, x.y); x1 = Math.max(x1, x.x + x.sx); y1 = Math.max(y1, x.y + x.sy); });
  const w = x1 - x0, h = y1 - y0, m = Math.max(w, h) * 0.04;
  return `<svg viewBox="${x0 - m} ${-m} ${w + 2 * m} ${h + 2 * m}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${B.slice().sort((p, q) => (p.z + p.sz) - (q.z + q.sz)).map(x => `<rect x="${x.x}" y="${y1 - x.y - x.sy}" width="${Math.max(x.sx, .5)}" height="${Math.max(x.sy, .5)}" fill="${x.col}" stroke="#333" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
}
function itemFront(c, b) {
  const g = b.meta, B = b.boxes; if (!B.length) return '';
  let x1 = 0, y1 = 0; B.forEach(x => { x1 = Math.max(x1, x.x + x.sx); y1 = Math.max(y1, x.y + x.sy); });
  const rects = B.slice().sort((p, q) => (p.z + p.sz) - (q.z + q.sz)).map(x => ({ x: x.x, y: x.y, w: x.sx, h: x.sy, fill: x.col }));
  return svgView(rects, [['h', 0, x1, -y1 * 0.07, `${Math.round(x1)}`], ['v', 0, y1, -x1 * 0.09 - y1 * 0.02, `${Math.round(y1)}`]], 'Front view');
}
const dimsOf = c => ({ W: +c.W || 0, D: +c.D || 0 });
// Width and depth of the box an item takes up when turned r degrees (any angle).
const footprint = (w, d, r) => { const a = (+r || 0) * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); return { bw: w * cs + d * sn, bd: w * sn + d * cs }; };
function roomPlan(S, sel, interactive) {
  const R = S.room || { W: 3600, D: 3000 }, W = +R.W, D = +R.D, T = 100, fs = Math.max(W, D) * 0.022, M = Math.max(W, D) * 0.12;
  let o = `<rect x="${-T}" y="${-T}" width="${W + 2 * T}" height="${D + 2 * T}" fill="#3a3f3b"/><rect x="0" y="0" width="${W}" height="${D}" fill="#fbfaf6"/>`;
  for (let x = 500; x < W; x += 500) o += `<line x1="${x}" y1="0" x2="${x}" y2="${D}" stroke="#ece8de" stroke-width="2"/>`;
  for (let y = 500; y < D; y += 500) o += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#ece8de" stroke-width="2"/>`;
  (R.open || []).forEach(op => {
    const w = +op.w || 900, x = +op.x || 0, horiz = op.wall === 'N' || op.wall === 'S';
    const gx = op.wall === 'W' ? -T : op.wall === 'E' ? W : x, gy = op.wall === 'N' ? -T : op.wall === 'S' ? D : x;
    o += horiz ? `<rect x="${gx}" y="${gy}" width="${w}" height="${T}" fill="#fbfaf6"/>` : `<rect x="${gx}" y="${gy}" width="${T}" height="${w}" fill="#fbfaf6"/>`;
    if (op.type === 'window') o += horiz ? `<line x1="${gx}" y1="${gy + T / 2}" x2="${gx + w}" y2="${gy + T / 2}" stroke="#4a7fb0" stroke-width="12"/>` : `<line x1="${gx + T / 2}" y1="${gy}" x2="${gx + T / 2}" y2="${gy + w}" stroke="#4a7fb0" stroke-width="12"/>`;
    else {
      const r = w; let d = '';
      if (op.wall === 'N') d = `M${gx} ${0}L${gx} ${r} A${r} ${r} 0 0 0 ${gx + r} 0`;
      if (op.wall === 'S') d = `M${gx} ${D}L${gx} ${D - r} A${r} ${r} 0 0 1 ${gx + r} ${D}`;
      if (op.wall === 'W') d = `M0 ${gy}L${r} ${gy} A${r} ${r} 0 0 1 0 ${gy + r}`;
      if (op.wall === 'E') d = `M${W} ${gy}L${W - r} ${gy} A${r} ${r} 0 0 0 ${W} ${gy + r}`;
      o += `<path d="${d}" fill="none" stroke="#8a6d3b" stroke-width="6" stroke-dasharray="20 14"/>`;
    }
  });
  const order = S.cabs.map((c, i) => i).filter(i => S.cabs[i].pos && (!R.id || S.cabs[i].room === R.id)).sort((a, b) => (+S.cabs[a].elev || 0) - (+S.cabs[b].elev || 0));
  order.forEach(i => {
    const c = S.cabs[i], p = c.pos, { W: w, D: d } = dimsOf(c), hung = (+c.elev || 0) > 0, k = c.kind || 'cabinet';
    o += `<g class="it${i === sel ? ' on' : ''}" data-i="${i}" transform="translate(${p.x} ${p.y}) rotate(${p.r || 0})"><rect class="body" x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" fill="${KCOL[k]}" fill-opacity="${hung ? .55 : .95}" stroke="#333" stroke-width="2" ${hung ? 'stroke-dasharray="24 14"' : ''} vector-effect="non-scaling-stroke"/><line x1="${-w / 2}" y1="${d / 2}" x2="${w / 2}" y2="${d / 2}" stroke="#1d6b3f" stroke-width="5" vector-effect="non-scaling-stroke"/>${interactive && i === sel ? rotHandle(w, d, fs, p.r) : ''}</g>`;
  });
  let x0 = -M, y0 = -M, x1 = W + M, y1 = D + M;
  order.forEach(i => {
    const c = S.cabs[i], p = c.pos, dm = dimsOf(c), { bw, bd } = footprint(dm.W, dm.D, p.r), hung = (+c.elev || 0) > 0;
    x0 = Math.min(x0, p.x - bw / 2 - fs); x1 = Math.max(x1, p.x + bw / 2 + fs); y0 = Math.min(y0, p.y - bd / 2 - fs); y1 = Math.max(y1, p.y + bd / 2 + fs); if (interactive && i === sel) { const ext = Math.hypot(dm.W, dm.D) / 2 + Math.max(fs * 1.35, 150) * 3.3; x0 = Math.min(x0, p.x - ext); x1 = Math.max(x1, p.x + ext); y0 = Math.min(y0, p.y - ext); y1 = Math.max(y1, p.y + ext); }
    const f = Math.min(fs, Math.max(bw, 300) / 5.5), fit = Math.max(3, Math.floor(bw / (f * .58)));
    let lab = c.name.length <= fit ? c.name : (c.boq ? String(c.boq) : '') || c.name.slice(0, fit - 1) + '…';
    if (lab.length > fit) lab = String(i + 1);
    const ty = hung ? p.y - bd / 2 + f * .95 : p.y;
    o += `<text x="${p.x}" y="${ty}" font-size="${f}" text-anchor="middle" dominant-baseline="middle" fill="#151714" font-weight="700" pointer-events="none" paint-order="stroke" stroke="#fbfaf6" stroke-width="${f * .3}">${esc(lab)}</text><text x="${p.x}" y="${ty + f * 1.05}" font-size="${f * .75}" text-anchor="middle" dominant-baseline="middle" fill="#555" pointer-events="none">${Math.round(dm.W)}${hung ? ' · wall' : ''}</text>`;
  });
  o += `<text x="${W / 2}" y="${-T - fs * .8}" font-size="${fs}" text-anchor="middle" fill="#c8371e">${W}</text><text x="${-T - fs * .8}" y="${D / 2}" font-size="${fs}" text-anchor="middle" fill="#c8371e" transform="rotate(-90 ${-T - fs * .8} ${D / 2})">${D}</text>`;
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="Room plan"${interactive ? ' id="rplan"' : ''}>${o}</svg>`;
}
// Turn handle on the selected item in the room plan: a knob in front of the item; drag it round to turn the item.
function rotHandle(w, d, fs, ang) {
  const r = Math.max(fs * 1.35, 150), y = d / 2 + r * 2.1, a = Math.round(+ang || 0);
  return `<text class="rotlab" x="0" y="0" transform="translate(${r * 1.6} ${y}) rotate(${-a})" font-size="${r * 0.95}" text-anchor="start" dominant-baseline="middle" fill="#c8371e" font-weight="800" paint-order="stroke" stroke="#fbfaf6" stroke-width="${r * .25}" pointer-events="none">${a}°</text><g class="rot" aria-label="Drag to turn"><line x1="0" y1="${d / 2}" x2="0" y2="${y - r}" stroke="#c8371e" stroke-width="3" vector-effect="non-scaling-stroke"/><circle cx="0" cy="${y}" r="${r * 1.9}" fill="transparent"/><circle cx="0" cy="${y}" r="${r}" fill="#c8371e" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M ${-r * .5} ${y - r * .1} A ${r * .5} ${r * .5} 0 1 1 ${r * .15} ${y + r * .48}" fill="none" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/><path d="M ${-r * .72} ${y - r * .32} L ${-r * .5} ${y + r * .08} L ${-r * .18} ${y - r * .22}" fill="none" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/></g>`;
}
function proposal(P, S, mat, today, builds, img3d, layout, edit) {
  const q = S.quote || {}, lkr = n => 'Rs. ' + Math.round(n).toLocaleString('en-US');
  /* texts the user can change (S.prop); in edit mode every one is tappable, empty ones show a hint */
  const pr = S.prop || {}, it = pr.items || {}, noP = !!pr.hidePrices;
  const ed = (k, v, hint, tag = 'span', cls = '') => { const t = String(v == null ? '' : v); if (!t.trim() && !edit) return ''; return `<${tag} class="${cls}${edit ? ' ed' : ''}${edit && !t.trim() ? ' edph' : ''}" data-ed="${k}"${edit ? ` data-hint="${esc(hint)}"` : ''}>${esc(t).replace(/\n/g, '<br>')}</${tag}>`; };
  const logo = S.logo ? `<img src="${S.logo}" alt="SP Home logo" class="qlogo">` : `<div class="qmark">SP<span>HOME</span></div>`;
  const head = `<div class="qhead">${logo}<div class="qco"><b>SP HOME CONSTRUCTION (PVT) LTD</b><br>No 14, Cross Road, Galwanguwa, Narammala<br>Tel 077 806 0860 · 076 101 0860 · 037 224 9361<br>sphomepvtltd@gmail.com · PV 00201798</div></div>`;
  const spec = (c, b) => {
    if (c.kind === 'steel') return [['Type', `Steel ${c.type}`], ['Size', `${c.W} W × ${c.H} H × ${c.D} D mm`], ['Finish', c.finish === 'galv' ? 'Galvanised + powder coat' : 'Powder coat'], ['Top', c.topMat !== 'none' ? mat(c.topMat).name : 'No top'], ['Weight', `about ${b.meta.kg} kg`]];
    if (c.kind === 'uph') return [['Type', c.type], ['Size', `${c.W} W × ${c.D} D × ${c.H} H mm`], ['Seat height', `${c.seatH} mm`], ['Frame', mat(c.frameMat).name], ['Foam', `seat density ${c.dSeat}, back ${c.dBack}`], ['Fabric', c.fabName]];
    const z = c.cols.flatMap(s => s.zones);
    return [['Size', `${c.W} W × ${c.H} H × ${c.D} D mm`], ['Layout', c.cols.map(s => s.zones.map(zoneLabel).join(' / ')).join(' | ')], ['Carcass', mat(c.carc).name], ['Fronts', `${mat(c.door).name}, ${c.doorFit === 'inset' ? 'inset' : 'full overlay'}`], ['Opening', { handle: 'Handles', jgroove: 'Handleless J-groove', bevel: 'Handleless finger bevel', gola: 'Handleless Gola profile', push: 'Push to open', lip: 'Lip pull' }[c.grip] || ''], ['Hardware', `Soft-close hinges${z.some(x => x.type === 'drawers') ? ', full-extension runners' : ''}`]];
  };
  const tot = P.cabPrice.reduce((a, x) => a + x.total, 0), imgs = img3d && typeof img3d === 'object' ? img3d : {};
  const rooms = (S.rooms && S.rooms.length ? S.rooms : [S.room || { id: '', name: 'Room' }]).filter(r => !r.id || S.cabs.some(c => c.room === r.id || !c.room));
  const inR = (c, r) => !r.id || c.room === r.id || (!c.room && r === rooms[0]);
  let no = 0; const num = {}; rooms.forEach(r => S.cabs.forEach((c, i) => { if (inR(c, r) && !(i in num)) num[i] = ++no; }));
  const first = rooms.map(r => imgs[r.id]).find(Boolean);
  let out = `<section class="pg prop">${head}<h1 class="qt">${ed('title', pr.title == null ? 'DESIGN PROPOSAL' : pr.title, 'Title')}</h1>
<table class="qmeta"><tbody><tr><td><b>Client</b> ${esc(q.client || '')}<br><b>Site</b> ${esc(S.site || '')}</td><td class="n"><b>Project</b> ${esc(S.project || '')}<br><b>Date</b> ${esc(today)}</td></tr></tbody></table>
${ed('intro', pr.intro, 'Tap to add a message to the client', 'p', 'pintro')}
${first ? `<img src="${first}" alt="3D view" class="p3d">` : ''}
<table class="qitems"><thead><tr><th>#</th><th>Item</th><th>Size (mm)</th><th class="n">Qty</th>${noP ? '' : '<th class="n">Price</th>'}</tr></thead><tbody>${rooms.map(r => `${rooms.length > 1 ? `<tr class="rhd"><td colspan="5"><b>${esc(r.name)}</b></td></tr>` : ''}${S.cabs.map((c, i) => inR(c, r) ? `<tr><td>${num[i]}</td><td><b>${esc(c.name)}</b></td><td>${c.W} × ${c.H} × ${c.D}</td><td class="n">${Math.max(1, c.qty | 0)}</td>${noP ? '' : `<td class="n">${lkr(P.cabPrice[i].total)}</td>`}</tr>` : '').join('')}`).join('')}${noP ? '' : `<tr class="tot"><td colspan="4" class="n">Total</td><td class="n">${lkr(tot)}</td></tr>`}</tbody></table>
${ed('note', pr.note == null ? 'Prices are an estimate for the designs shown. A formal quotation follows on approval.' : pr.note, 'Tap to add a note', 'p', 'note')}</section>`;
  rooms.forEach(r => {
    if (layout === false || !S.cabs.some(c => inR(c, r) && c.pos)) return;
    const view = { room: r, rooms: S.rooms, cabs: S.cabs };
    out += `<section class="pg prop"><h2 class="ph">${esc(r.name || 'Room')} layout</h2>${imgs[r.id] && rooms.length > 1 ? `<img src="${imgs[r.id]}" alt="${esc(r.name)} in 3D" class="p3d pl3d">` : ''}${roomPlan(view, -1, false)}<p class="note">Plan view, sizes in mm. Green edge = front of each item. Dashed items hang on the wall.</p></section>`;
  });
  const order = Object.keys(num).map(Number).sort((x, y) => num[x] - num[y]);
  const per = Object.keys(imgs).some(k => k.startsWith('i:')) ? 1 : 2; // with 3D pictures, one item per page
  for (let k = 0; k < order.length; k += per) {
    out += `<section class="pg prop">${order.slice(k, k + per).map(i => { const c = S.cabs[i], b = builds[i]; return `<div class="pitem"><h2 class="ph">${num[i]}. ${esc(c.name)}${rooms.length > 1 && c.roomName ? ` <small>· ${esc(c.roomName)}</small>` : ''}</h2>${ed('i:' + c.id, it[c.id], 'Tap to describe this item for the client', 'p', 'pdesc')}${imgs['i:' + i] ? `<img src="${imgs['i:' + i]}" alt="${esc(c.name)} in 3D" class="pi3d">` : ''}<div class="pgr"><div class="pdraw${imgs['i:' + i] ? ' has3d' : ''}">${itemFront(c, b)}</div><table class="pspec"><tbody>${spec(c, b).map(([a, v]) => `<tr><td>${esc(a)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}<tr><td>Quantity</td><td><b>${Math.max(1, c.qty | 0)}</b></td></tr>${noP ? '' : `<tr><td>Price</td><td><b>${lkr(P.cabPrice[i].total)}</b></td></tr>`}</tbody></table></div></div>`; }).join('')}</section>`;
  }
  const terms = ed('terms', pr.terms, 'Tap to add terms: delivery time, advance payment, warranty…', 'div', 'pterms');
  if (terms) out += `<section class="pg prop"><h2 class="ph">Notes and terms</h2>${terms}</section>`;
  return out;
}

root.SPV = { footprint, thumbSVG, itemFront, roomPlan, proposal, genericDrawings, steelSVG, fabricSVG, phase4Report, esc, svgView, layoutMap, drawings, zoneLabel, sheetSVG, cutTable, report, drillSVG, drillSheets, labels, quotation, qrSVG };
})(typeof window !== 'undefined' ? window : globalThis);

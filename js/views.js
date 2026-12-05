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

const zoneLabel = z => z.type === 'door' ? `${Math.max(1, z.n)} door${Math.max(1, z.n) > 1 ? 's' : ''}${z.s ? ` · ${z.s} shelf${z.s > 1 ? 'ves' : ''}` : ''}${z.rail ? ' · rail' : ''}`
  : z.type === 'drawers' ? `${Math.max(1, z.n)} drawer${Math.max(1, z.n) > 1 ? 's' : ''}` : `Open${z.s ? ` · ${z.s} shelf${z.s > 1 ? 'ves' : ''}` : ''}${z.rail ? ' · rail' : ''}`;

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
      if (z.type === 'door') { const n = Math.max(1, z.n); for (let i = 1; i < n; i++) { const x = s.x + s.w * i / n; out += `<line x1="${x}" y1="${Y(z.y0 + z.h)}" x2="${x}" y2="${Y(z.y0)}" stroke="var(--ink)" stroke-dasharray="${fs * .4} ${fs * .3}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`; } }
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
  const xs = s0.x + s0.w / 2, side = B.find(x => x.name === 'Side');
  const sec = [{ x: 0, y: side.y, w: g.D, h: side.sy, ghost: true }].concat(B.filter(x => x.name !== 'Side' && x.x <= xs && x.x + x.sx >= xs).map(x => ({ x: x.z, y: x.y, w: x.sz, h: x.sy, fill: fill(x), cut: x.kind !== 'f' && x.kind !== 'h' })));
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
  return out;
}

root.SPV = { esc, svgView, layoutMap, drawings, zoneLabel, sheetSVG, cutTable, report };
})(typeof window !== 'undefined' ? window : globalThis);

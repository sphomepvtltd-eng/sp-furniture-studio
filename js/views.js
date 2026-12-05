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

root.SPV = { esc, svgView, layoutMap, drawings, zoneLabel };
})(typeof window !== 'undefined' ? window : globalThis);

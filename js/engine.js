/* SP Furniture Studio — design engine.
   Pure functions, no DOM. Runs in the browser (window.SPE) and in Node (module.exports) for tests.
   Units: millimetres. 3D axes: x = width (left 0), y = height (floor 0), z = depth (back 0, front D). */
(function (root) {
'use strict';

const r1 = v => Math.round(v * 10) / 10;
const uid = () => Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- defaults ---------- */
const CD = {
  qty: 1, carc: 'm1', door: 'm2', back: 'm4',
  backFix: 'groove', gD: 8, gSet: 10, gClr: 0.5,
  doorFit: 'overlay', gap: 3,
  plinthType: 'board', plinth: 100, pSet: 60,
  joint: 'confirmat', top: 'full',
  runner: 'side', rClr: 13, dBase: 'groove', bgD: 6, bgUp: 10,
  grip: 'handle', gripH: 25, gripD: 15, golaH: 30, lip: 20,
  paint: 'none', paintOn: 'fronts',
  ctop: false, ctMat: '', ohL: 0, ohR: 0, ohF: 0, ohB: 0, dbH: 0
};
const Z = (type, n, s, h, rail) => ({ type, n: n || 0, s: s || 0, h: h || 0, rail: !!rail });
const PRE = {
  pantry:   { name: 'Pantry cupboard', W: 600, H: 2100, D: 560, plinthType: 'board', plinth: 100, top: 'full', cols: [{ w: 0, zones: [Z('door', 2, 5)] }] },
  wardrobe: { name: 'Wardrobe', W: 1200, H: 2100, D: 600, plinthType: 'board', plinth: 100, top: 'full', cols: [{ w: 0, zones: [Z('drawers', 2, 0, 380), Z('door', 1, 3)] }, { w: 0, zones: [Z('door', 1, 1, 0, true)] }] },
  base:     { name: 'Base unit', W: 800, H: 870, D: 560, plinthType: 'legs', plinth: 150, top: 'rails', cols: [{ w: 0, zones: [Z('door', 2, 1)] }] },
  basedrw:  { name: 'Base, drawer over doors', W: 800, H: 870, D: 560, plinthType: 'legs', plinth: 150, top: 'rails', cols: [{ w: 0, zones: [Z('door', 2, 1), Z('drawers', 1, 0, 140)] }] },
  drawer:   { name: 'Drawer unit', W: 600, H: 870, D: 560, plinthType: 'legs', plinth: 150, top: 'rails', cols: [{ w: 0, zones: [Z('drawers', 3)] }] },
  wall:     { name: 'Wall unit', W: 800, H: 720, D: 320, plinthType: 'none', plinth: 0, top: 'full', grip: 'lip', cols: [{ w: 0, zones: [Z('door', 2, 2)] }] },
  tv:       { name: 'TV unit', W: 1800, H: 450, D: 420, plinthType: 'legs', plinth: 100, top: 'full', grip: 'push', cols: [{ w: 0, zones: [Z('drawers', 1)] }, { w: 600, zones: [Z('open', 0, 1)] }, { w: 0, zones: [Z('drawers', 1)] }] }
};
const PRESET_NAMES = { pantry: 'Pantry cupboard', wardrobe: 'Wardrobe', base: 'Kitchen base unit', basedrw: 'Base, drawer over doors', drawer: 'Drawer unit', wall: 'Kitchen wall unit', tv: 'TV unit' };
const HWD = { hinge: 350, handle: 450, push: 900, runS: 1800, runU: 4500, pin: 10, leg: 250, rail: 1500, confirmat: 15, dowel: 5, minifix: 60, gola: 2500, route: 150, lift: 4500, stay: 1800, weld: 150, glide: 150, powder: 450, galv: 180, webbing: 120, wadding: 350 };
const HWN = { hinge: 'Häfele hinges', handle: 'Handles', push: 'Push-to-open units', runS: 'Häfele side-mount runners (pair)', runU: 'Häfele undermount runners (pair)', pin: 'Shelf pins', leg: 'Adjustable legs', rail: 'Hanging rails with supports', confirmat: 'Confirmat screws', dowel: 'Dowels', minifix: 'Minifix sets', gola: 'Gola profile (per m)', route: 'Grip routing (per m)', lift: 'Lift-up stays (pair)', stay: 'Flap stays', weld: 'Weld joints', glide: 'Levelling glides', powder: 'Powder coat (per m²)', galv: 'Hot-dip galvanising (per kg)', webbing: 'Seat webbing (per m)', wadding: 'Wadding (per m²)' };
const HW_METRES = { gola: true, route: true };
const HWU = { gola: 'm', route: 'm', powder: 'm²', galv: 'kg', webbing: 'm', wadding: 'm²' };
const JN = { confirmat: 'Confirmat screws 7×50', dowel: 'Dowels 8×35 with glue', minifix: 'Minifix cam and bolt' };
const GRIPS = { handle: 'Handles', jgroove: 'J-groove routed in the front', bevel: 'Back bevel finger pull', gola: 'Gola channel profile', push: 'Push-to-open', lip: 'Lip (door hangs below)' };
const MATS = () => [
  { id: 'm1', name: 'Melamine MDF 18 White', t: 18, L: 2440, W: 1220, price: 14500, edge: 45, grain: false, col: '#eeebe3' },
  { id: 'm2', name: 'Melamine MDF 18 Walnut', t: 18, L: 2440, W: 1220, price: 16500, edge: 60, grain: true, col: '#8a5a3a' },
  { id: 'm3', name: 'Plywood 18', t: 18, L: 2440, W: 1220, price: 12500, edge: 50, grain: true, col: '#d9b47e' },
  { id: 'm4', name: 'HDF 6 back', t: 6, L: 2440, W: 1220, price: 3800, edge: 0, grain: false, col: '#b9a585' },
  { id: 'm5', name: 'PU painted MDF 18', t: 18, L: 2440, W: 1220, price: 21000, edge: 0, grain: false, col: '#d8dcd6' },
  { id: 'm6', name: 'Marine ply 18', t: 18, L: 2440, W: 1220, price: 18500, edge: 60, grain: true, col: '#c49a6c' },
  { id: 'm7', name: 'HDPE board 19 (outdoor)', t: 19, L: 2440, W: 1220, price: 38000, edge: 0, grain: false, col: '#e8e6e1' }
];

const FAM = () => (typeof module !== 'undefined' && module.exports) ? require('./families.js') : root.SPF;
function normalize(c) {
  if (c && (c.kind === 'steel' || c.kind === 'uph')) return FAM().normalizeF(c);
  const o = Object.assign({}, CD, c || {});
  o.kind = 'cabinet'; o.outdoor = !!o.outdoor;
  /* front gaps: between fronts (gap), between drawer fronts, at the top, at the sides and bottom. Old items keep their look. */
  const gv = v => v !== undefined && v !== null && v !== '' && isFinite(+v) && +v >= 0;
  const g0 = gv(o.gap) ? +o.gap : 3, edge0 = o.doorFit === 'inset' ? g0 : g0 / 2;
  o.ctop = !!o.ctop; if (!o.ctMat) o.ctMat = o.carc; for (const k of ['ohL', 'ohR', 'ohF', 'ohB']) o[k] = +o[k] || 0; o.dbH = Math.max(0, +o.dbH || 0);
  o.gapDr = gv(o.gapDr) ? +o.gapDr : g0; o.gapTop = gv(o.gapTop) ? +o.gapTop : edge0; const ge = gv(o.gapEdge) ? +o.gapEdge : edge0; delete o.gapEdge;
  for (const k of ['gapBot', 'gapL', 'gapR']) o[k] = gv(o[k]) ? +o[k] : ge; o.paint = String(o.paint || 'none'); if (!PAINT_ON[o.paintOn]) o.paintOn = 'fronts';
  o.id = o.id || uid();
  o.name = String(o.name || 'Cabinet').slice(0, 80);
  for (const k of ['W', 'H', 'D', 'qty', 'plinth', 'pSet', 'gap', 'gD', 'gSet', 'gClr', 'rClr', 'bgD', 'bgUp', 'gripH', 'gripD', 'golaH', 'lip']) o[k] = +o[k] || 0;
  if (o.qty < 1) o.qty = 1;
  if (!Array.isArray(o.cols) || !o.cols.length) o.cols = [{ w: 0, zones: [Z('open', 0, 0)] }];
  o.cols = o.cols.map(s => ({
    w: Math.max(0, +(s && s.w) || 0),
    zones: (s && Array.isArray(s.zones) && s.zones.length ? s.zones : [Z('open', 0, 0)]).map(z => ({
      type: ['door', 'drawers', 'open'].includes(z && z.type) ? z.type : 'open',
      n: Math.max(0, Math.round(+(z && z.n) || 0)), s: Math.max(0, Math.round(+(z && z.s) || 0)),
      h: Math.max(0, +(z && z.h) || 0), bh: Math.max(0, +(z && z.bh) || 0), gT: zg(z, 'gT'), gB: zg(z, 'gB'), gL: zg(z, 'gL'), gR: zg(z, 'gR'), rail: !!(z && z.rail), swing: ['L', 'R', 'U', 'D'].includes(z && z.swing) ? z.swing : 'L'
    }))
  }));
  return o;
}
/* a zone's own front gap: a number, or null to use the item's gaps */
function zg(z, k) { const v = z && z[k]; return v === undefined || v === null || v === '' || !isFinite(+v) || +v < 0 ? null : +v; }
const newCab = k => normalize(Object.assign({ id: uid() }, clone(PRE[k] || PRE.pantry)));
/* paint finishes (Rs. per sqft of painted face) and where an item is painted */
const PAINTS = () => [{ id: 'pt1', name: '1K paint (NC / duco)', rate: 1000 }, { id: 'pt2', name: '2K PU paint', rate: 2000 }];
const PAINT_ON = { fronts: 'Fronts only', outside: 'Fronts + outer sides and top', all: 'Every board' };
const SQFT = 92903.04; /* mm² in one square foot */
const OUTER = /^(Side \(left\)|Side \(right\)|Top|Top panel|Plinth board|Kick board)$/;
/* painted area of one built item (one unit), in sqft */
function paintArea(c, b) {
  if (!c || !c.paint || c.paint === 'none' || !b) return 0;
  const on = c.paintOn || 'fronts';
  let a = 0;
  (b.parts || []).forEach(p => {
    const f = p.L * p.W * p.qty;
    if (p.k === 'f') a += 2 * f;
    else if (on === 'all' && p.k !== 'b') a += 2 * f;
    else if (on === 'outside' && OUTER.test(p.name)) a += f;
  });
  return a / SQFT;
}
const DEF = () => ({
  v: 5, cabs: [newCab('pantry'), newCab('wardrobe'), newCab('basedrw')], sel: 0, selSec: 0, selZone: 0,
  mats: MATS(), hw: Object.assign({}, HWD), kerf: 3, trim: 10, edgeT: 0, module: 100, cupD: 32, cupEdge: 22, runLens: '350, 400, 450', project: 'New project',
  labour: 25, margin: 20, doors3d: true, tab: 'ai',
  steel: FAM() ? FAM().STEEL() : [], cushRates: FAM() ? FAM().CUSH() : {}, paints: PAINTS(), sKerf: 3
});

const hingeXs = (dh, hn) => hn <= 2 ? [100, dh - 100] : Array.from({ length: hn }, (_, i) => 100 + i * (dh - 200) / (hn - 1));

/* ---------- the parametric cabinet ---------- */
function build(c, S) {
  if (c.kind === 'steel') return FAM().buildSteel(c, S);
  if (c.kind === 'uph') return FAM().buildUph(c, S);
  const mat = id => S.mats.find(m => m.id === id) || S.mats[0];
  const cm = mat(c.carc), t = +cm.t, dm = mat(c.door), bm = c.back === 'none' ? null : mat(c.back);
  /* top panel laid over the carcass (worktop / cover top): the item's height includes it */
  const ctm = c.ctop ? mat(c.ctMat || c.carc) : null, ctT = ctm ? +ctm.t : 0;
  const W = +c.W, H = +c.H - ctT, D = +c.D, pt = c.plinthType, P = pt === 'none' ? 0 : Math.max(0, +c.plinth || 0), pSet = +c.pSet || 0;
  const IW = W - 2 * t, gap = Math.max(0, +c.gap || 0), gDr = Math.max(0, c.gapDr == null ? gap : +c.gapDr || 0), gTop = c.gapTop == null ? (c.doorFit === 'inset' ? gap : gap / 2) : Math.max(0, +c.gapTop || 0), eg0 = c.doorFit === 'inset' ? gap : gap / 2, gE = k => c[k] == null ? eg0 : Math.max(0, +c[k] || 0), gBot = gE('gapBot'), gL = gE('gapL'), gR = gE('gapR'), inset = c.doorFit === 'inset', jn = c.joint in JN ? c.joint : 'confirmat';
  const grip = c.grip in GRIPS ? c.grip : 'handle';
  const parts = [], boxes = [], err = [], steps = [], hw = {};
  for (const k in HWD) hw[k] = 0;
  const meta = { t, W, H: H + ctT, Hc: H, D, P, IW, inset, secs: [] };
  if (W < 150 || H < 150 || D < 100) { err.push('Width, height and depth must be at least 150, 150 and 100 mm.'); return { parts, boxes, err, hw, steps, meta }; }
  const add = (name, mt, L, Wd, qty, el, ew, kind, bx, mc, tag) => {
    if (qty < 1) return null;
    const p = { name, mat: mt.id, L: r1(L), W: r1(Wd), qty, el, ew, mc: mc || '', holes: [], k: kind };
    parts.push(p);
    bx.forEach(b => boxes.push(Object.assign({ kind, col: mt.col, name, sec: -1, zone: -1 }, tag || {}, b)));
    return p;
  };
  const nj = dep => Math.max(2, Math.ceil(dep / 250));
  const fix = n => { hw[jn] += n; };

  /* back panel */
  const grooved = !!bm && c.backFix === 'groove', bt = bm ? +bm.t : 0, gD = +c.gD || 0, gSet = +c.gSet || 0, gw = r1(bt + (+c.gClr || 0));
  if (grooved && gD > t - 6) err.push(`Back groove depth ${gD} mm is too deep for ${t} mm board. Keep it ${t - 6} mm or less.`);
  const z0 = grooved ? gSet + gw : 0, gTxt = `Groove ${gw} wide × ${gD} deep, ${gSet} mm from back edge`;
  Object.assign(meta, { z0, grooved, gw, gD, gSet });

  /* layout: sections (columns) left to right, zones bottom to top */
  const cols = c.cols, k = cols.length - 1;
  const fixedW = cols.reduce((a, s) => a + (s.w > 0 ? +s.w : 0), 0), nAuto = cols.filter(s => !(s.w > 0)).length;
  const spare = IW - k * t - fixedW, autoW = nAuto ? spare / nAuto : 0;
  if (!nAuto && Math.abs(spare) > 1) err.push(`Section widths add up to ${r1(fixedW)} mm but the inside is ${r1(IW - k * t)} mm. Set one section width to 0 (auto).`);
  const yIn0 = P + t, yIn1 = H - t, IH = yIn1 - yIn0;
  let xc = t;
  const secs = cols.map((s, i) => {
    const w = s.w > 0 ? +s.w : autoW;
    if (w < 100) err.push(`Section ${i + 1} is narrower than 100 mm.`);
    const nz = s.zones.length, fixedH = s.zones.reduce((a, z) => a + (z.h > 0 ? +z.h : 0), 0);
    let autoIdx = s.zones.map((z, j) => z.h > 0 ? -1 : j).filter(j => j >= 0);
    if (!autoIdx.length) autoIdx = [nz - 1];
    const fixedNoAuto = s.zones.reduce((a, z, j) => a + (autoIdx.includes(j) ? 0 : +z.h), 0);
    const autoH = (IH - (nz - 1) * t - fixedNoAuto) / autoIdx.length;
    let y = yIn0;
    const zones = s.zones.map((z, j) => {
      const h = autoIdx.includes(j) ? autoH : +z.h;
      if (h < 60) err.push(`Section ${i + 1}, zone ${j + 1} is only ${Math.round(h)} mm high. Reduce the other zone heights.`);
      const o = { j, y0: y, h, type: z.type, n: z.n, s: z.s, bh: z.bh, gT: z.gT, gB: z.gB, gL: z.gL, gR: z.gR, rail: z.rail, auto: autoIdx.includes(j) };
      y += h + t; return o;
    });
    const o = { i, x: xc, w, zones };
    xc += w + t; return o;
  });
  meta.secs = secs;
  if (fixedW && nAuto && autoW < 100) err.push('Fixed section widths leave too little room for the auto sections.');

  /* carcass */
  const legs = pt === 'legs' && P > 0, sy0 = legs ? P : 0, SH = H - sy0;
  const anyShelf = secs.some(s => s.zones.some(z => z.type !== 'drawers' && z.s > 0)), anyDoor = secs.some(s => s.zones.some(z => z.type === 'door')), anyDrw = secs.some(s => s.zones.some(z => z.type === 'drawers'));
  const sideMc = [grooved ? gTxt + ' (full length)' : '', anyShelf ? 'Shelf pin holes Ø5, 32 mm system, rows 37 mm from front and back' : '', anyDoor ? 'Hinge mounting plate holes' : '', anyDrw ? 'Runner screw lines' : ''].filter(Boolean).join('; ');
  const sideL = add('Side (left)', cm, SH, D, 1, 1, 0, 'c', [{ x: 0, y: sy0, z: 0, sx: t, sy: SH, sz: D }], sideMc);
  const sideR = add('Side (right)', cm, SH, D, 1, 1, 0, 'c', [{ x: W - t, y: sy0, z: 0, sx: t, sy: SH, sz: D }], sideMc);
  add('Bottom', cm, IW, D, 1, 1, 0, 'c', [{ x: t, y: P, z: 0, sx: IW, sy: t, sz: D }], grooved ? gTxt : ''); fix(2 * nj(D));
  if (c.top === 'rails') { add('Top rail', cm, IW, 100, 2, 1, 0, 'c', [{ x: t, y: H - t, z: D - 100, sx: IW, sy: t, sz: 100 }, { x: t, y: H - t, z: z0, sx: IW, sy: t, sz: 100 }], 'Rear rail sits in front of the back'); fix(8); }
  else { add('Top', cm, IW, D, 1, 1, 0, 'c', [{ x: t, y: H - t, z: 0, sx: IW, sy: t, sz: D }], grooved ? gTxt : ''); fix(2 * nj(D)); }
  if (ctm) {
    /* overhang past the carcass: + sticks out, − is set back (recess) */
    const oL = +c.ohL || 0, oR = +c.ohR || 0, oF = +c.ohF || 0, oB = +c.ohB || 0, TL = W + oL + oR, TD = D + oF + oB;
    if (TL < 150 || TD < 100) err.push('The top panel is too small. Check its overhangs and set-backs.');
    else {
      const ov = (v, n) => v > 0 ? `${n} ${v} mm over` : v < 0 ? `${n} set back ${-v} mm` : `${n} flush`;
      add('Top panel', ctm, TL, TD, 1, oB > 0 ? 2 : 1, 2, 'c', [{ x: -oL, y: H, z: -oB, sx: TL, sy: ctT, sz: TD }], `On top of the carcass: ${[ov(oL, 'left'), ov(oR, 'right'), ov(oF, 'front'), ov(oB, 'back')].join(', ')}. Fix from below through the ${c.top === 'rails' ? 'rails' : 'top'}.`);
      fix(c.top === 'rails' ? 8 : 6);
    }
  }
  if (pt === 'board' && P > 0) { add('Plinth board', cm, IW, P, 1, 1, 0, 'c', [{ x: t, y: 0, z: D - pSet - t, sx: IW, sy: P, sz: t }], `Fixed between sides, ${pSet} mm back from front`); fix(4); }
  if (legs) {
    const n = W > 900 ? 6 : 4; hw.leg += n;
    const lx = W > 900 ? [40, W / 2 - 20, W - 80] : [40, W - 80], lz = [40, Math.max(40, D - pSet - t - 60)];
    lx.forEach(x => lz.forEach(z => boxes.push({ kind: 'h', col: '#5b5b5b', name: 'Leg', sec: -1, zone: -1, x, y: 0, z, sx: 40, sy: P, sz: 40 })));
    if (P > 8) add('Kick board', cm, W, P - 5, 1, 1, 0, 'c', [{ x: 0, y: 0, z: D - pSet - t, sx: W, sy: P - 5, sz: t }], 'Clips onto legs');
  }
  if (bm) {
    if (grooved) {
      const yb = P + t - gD + 1, yt = c.top === 'rails' ? H - 2 : H - t + gD - 1, bw = IW + 2 * (gD - 1);
      add('Back', bm, yt - yb, bw, 1, 0, 0, 'b', [{ x: t - gD + 1, y: yb, z: gSet, sx: bw, sy: yt - yb, sz: bt }], 'Slides into the grooves, 1 mm play each side');
    } else add('Back', bm, H - P - 4, W - 4, 1, 0, 0, 'b', [{ x: 2, y: P + 2, z: -bt, sx: W - 4, sy: H - P - 4, sz: bt }], 'Nail or staple at 150 mm centres');
  }

  /* partitions between sections */
  const partP = [];
  for (let i = 1; i < secs.length; i++) {
    const x = secs[i].x - t, sh = secs[i - 1].zones.some(z => z.s > 0) || secs[i].zones.some(z => z.s > 0);
    partP.push(add(`Partition ${i}`, cm, IH, D - z0, 1, 1, 0, 'c', [{ x, y: yIn0, z: z0, sx: t, sy: IH, sz: D - z0 }], sh ? 'Shelf pin holes, see drilling sheet' : '')); fix(2 * nj(D));
  }

  /* fronts, shelves, drawers per zone */
  const routeTxt = (isDoor, tall) => grip === 'jgroove' ? `J-groove ${c.gripH} high × ${c.gripD} deep along the ${isDoor && tall ? 'opening' : 'top'} edge; routed edge painted, not edge banded`
    : grip === 'bevel' ? `45° back bevel ${c.gripD} mm on the ${isDoor && tall ? 'opening' : 'top'} edge; not edge banded`
      : grip === 'gola' ? 'Plain front; Gola channel above' : grip === 'push' ? 'Push-to-open: no handle holes' : grip === 'lip' ? 'Lip: pull from the bottom edge' : 'Handle holes';
  let nFronts = 0;
  secs.forEach((s, ci) => {
    const nz = s.zones.length;
    s.zones.forEach((zn, zi) => {
      const tag = { sec: ci, zone: zi };
      if (zi < nz - 1) { add('Fixed shelf', cm, s.w, D - z0, 1, 1, 0, 'c', [{ x: s.x, y: zn.y0 + zn.h, z: z0, sx: s.w, sy: t, sz: D - z0 }], '', tag); fix(2 * nj(D)); }
      let fx0, fx1, fy0, fy1;
      /* gap at each edge of this zone's fronts: the zone's own gap, else the item's edge gap at the outside, else half the gap between fronts */
      const inn = inset ? gap : gap / 2, zv = (v, d) => v == null ? d : v;
      const eL = zv(zn.gL, ci === 0 ? gL : inn), eR = zv(zn.gR, ci === k ? gR : inn), eB = zv(zn.gB, zi === 0 ? gBot : inn), eT = zv(zn.gT, zi === nz - 1 ? gTop : inn);
      if (inset) { fx0 = s.x + eL; fx1 = s.x + s.w - eR; fy0 = zn.y0 + eB; fy1 = zn.y0 + zn.h - eT; }
      else {
        fx0 = s.x - (ci === 0 ? t : t / 2) + eL; fx1 = s.x + s.w + (ci === k ? t : t / 2) - eR;
        fy0 = zn.y0 - (zi === 0 ? t : t / 2) + eB; fy1 = zn.y0 + zn.h + (zi === nz - 1 ? t : t / 2) - eT;
      }
      if (fx1 - fx0 < 50 || fy1 - fy0 < 30) err.push(`Section ${ci + 1}, zone ${zi + 1}: the front gaps leave no room for the front.`);
      const fz = inset ? D - dm.t : D, fw = fx1 - fx0;
      zn.front = { x0: fx0, x1: fx1, y0: fy0, y1: fy1 };
      if (zn.type === 'door' || zn.type === 'open') {
        if (zn.s > 0) {
          const sf = (zn.type === 'door' && inset) ? D - dm.t - 5 : D - 20, sd = sf - z0 - 2, gp = (zn.h - zn.s * t) / (zn.s + 1), bx = [];
          if (gp < 100) err.push(`Section ${ci + 1}, zone ${zi + 1}: shelves are closer than 100 mm.`);
          for (let j = 0; j < zn.s; j++) bx.push({ x: s.x + 1, y: zn.y0 + gp * (j + 1) + t * j, z: z0 + 2, sx: s.w - 2, sy: t, sz: sd });
          add('Shelf', cm, s.w - 2, sd, zn.s, 1, 0, 'c', bx, 'Rests on 4 shelf pins', tag); hw.pin += 4 * zn.s; zn.shelfGap = gp;
        }
        if (zn.rail) {
          hw.rail += 1;
          boxes.push(Object.assign({ kind: 'h', col: '#9aa0a6', name: 'Hanging rail', x: s.x, y: zn.y0 + zn.h - 70, z: z0 + (D - z0) / 2 - 12, sx: s.w, sy: 25, sz: 25 }, tag));
        }
      }
      if (zn.type === 'door') {
        const n = Math.max(1, zn.n || 1); let y0 = fy0, y1 = fy1;
        if (grip === 'lip' && zi === 0 && !inset) y0 -= +c.lip || 0;
        if (grip === 'gola' && zi === nz - 1) { y1 -= +c.golaH || 0; hw.gola += fw / 1000; }
        const dw = (fw - (n - 1) * gap) / n, dh = y1 - y0, tall = dh > 900, bx = [];
        const sw = n === 1 ? (['L', 'R', 'U', 'D'].includes(zn.swing) ? zn.swing : 'L') : 'P', flap = sw === 'U' || sw === 'D';
        const hingeOf = i => n === 2 ? (i === 0 ? 'L' : 'R') : sw;
        for (let i = 0; i < n; i++) {
          const x0 = fx0 + i * (dw + gap), h = hingeOf(i);
          const open = h === 'L' ? { axis: 'y', px: x0, py: 0, pz: fz + dm.t, ang: -1.75 } : h === 'R' ? { axis: 'y', px: x0 + dw, py: 0, pz: fz + dm.t, ang: 1.75 }
            : h === 'U' ? { axis: 'x', px: 0, py: y0 + dh, pz: fz + dm.t, ang: -1.6 } : { axis: 'x', px: 0, py: y0, pz: fz + dm.t, ang: 1.5 };
          bx.push({ x: x0, y: y0, z: fz, sx: dw, sy: dh, sz: dm.t, open, hinge: h });
        }
        const hn = flap ? (dw <= 600 ? 2 : 3) : dh <= 900 ? 2 : dh <= 1600 ? 3 : 4, routed = grip === 'jgroove' || grip === 'bevel';
        if (!flap && dw > 650) err.push(`Section ${ci + 1}, zone ${zi + 1}: doors wider than 650 mm may sag. Use 2 doors.`);
        if (flap && dh > 600) err.push(`Section ${ci + 1}, zone ${zi + 1}: a ${sw === 'U' ? 'lift-up' : 'drop-down'} door over 600 mm high is heavy. Check the stay's weight range.`);
        const swTxt = { L: 'hinged on the left', R: 'hinged on the right', U: 'lift-up flap, hinged at the top, with lift stays', D: 'drop-down flap, hinged at the bottom, with flap stays', P: 'pair: left door hinged left, right door hinged right' }[sw];
        const cupTxt = flap ? `${hn} hinge cups Ø${+S.cupD || 35} × 12 deep along the ${sw === 'U' ? 'top' : 'bottom'} edge, centre ${+S.cupEdge || 22} mm in, 100 mm from each side`
          : `${hn} hinge cups Ø${+S.cupD || 35} × 12 deep, centre ${+S.cupEdge || 22} mm from hinge edge, 100 mm from top and bottom${hn > 2 ? ', rest evenly spaced' : ''}`;
        const dp = add('Door', dm, dh, dw, n, routed && tall ? 1 : 2, routed && !tall ? 1 : 2, 'f', bx, `${swTxt}; ${cupTxt}; ${routeTxt(true, tall)}`, tag);
        const hx = flap ? hingeXs(dw, hn) : hingeXs(dh, hn), ce = +S.cupEdge || 22;
        if (dp) dp.holes = flap ? hx.map(x => ({ type: 'cup', x: r1(sw === 'U' ? ce : dh - ce), y: r1(x), d: +S.cupD || 35, dep: 12, along: `${sw === 'U' ? ce : r1(dh - ce)} from top end`, across: `${r1(x)} from left edge` }))
          : hx.map(x => ({ type: 'cup', x: r1(x), y: ce, d: +S.cupD || 35, dep: 12 }));
        zn.doors = flap ? [] : Array.from({ length: n }, (_, i) => ({ y0, dh, hx, hinge: hingeOf(i) }));
        if (flap) { if (sw === 'U') hw.lift += 1; else hw.stay += 1; }
        hw.hinge += n * hn; nFronts += n; if (routed) hw.route += n * (tall ? dh : dw) / 1000;
        zn.swing = sw;
        zn.doorW = dw; zn.doorH = dh; zn.hn = hn;
      }
      if (zn.type === 'drawers') {
        const n = Math.max(1, zn.n || 1), fh = (fy1 - fy0 - (n - 1) * gDr) / n, routed = grip === 'jgroove' || grip === 'bevel';
        const fr = [], sd = [], fb = [], bs = [];
        const avail = fz - z0 - 10, lens = String(S.runLens || '').split(/[^0-9.]+/).map(Number).filter(x => x >= 150).sort((a, b) => b - a);
        let RL = lens.length ? lens.find(l => l <= avail) : Math.max(250, Math.min(600, Math.floor(avail / 50) * 50));
        if (!RL) { RL = lens[lens.length - 1]; err.push(`Cabinet is too shallow for the shortest runner (${RL} mm). The drawer space is ${Math.round(avail)} mm deep.`); }
        else if (!lens.length && avail < 250) err.push('Cabinet is too shallow for a 250 mm drawer runner.');
        const rClr = +c.rClr || 0, bw = s.w - 2 * rClr, slot = zn.h / n, bhAuto = Math.max(60, Math.floor(slot - 40)), bhWant = +zn.bh > 0 ? +zn.bh : +c.dbH > 0 ? +c.dbH : 0, bhMax = Math.floor(slot - 20), zb = fz - RL;
        if (bhWant && bhWant > bhMax) err.push(`Section ${ci + 1}, zone ${zi + 1}: drawer box ${bhWant} mm high does not fit; the most is ${bhMax} mm for these drawers.`);
        const bh = bhWant ? Math.max(40, Math.min(bhWant, bhMax)) : bhAuto; zn.boxH = bh;
        const bgD = Math.min(+c.bgD || 0, t - 6), bgUp = +c.bgUp || 0, baseG = !!bm && c.dBase === 'groove', bbw = r1(bt + (+c.gClr || 0));
        let fH = fh;
        if (grip === 'gola') { fH = fh - (+c.golaH || 0); hw.gola += n * fw / 1000; }
        for (let j = 0; j < n; j++) {
          const yb = zn.y0 + j * slot + 15;
          const sl = { slide: Math.round(RL * 0.75) };
          fr.push({ x: fx0, y: fy0 + j * (fh + gDr), z: fz, sx: fw, sy: fH, sz: dm.t, open: sl });
          sd.push({ x: s.x + rClr, y: yb, z: zb, sx: t, sy: bh, sz: RL, open: sl }, { x: s.x + s.w - rClr - t, y: yb, z: zb, sx: t, sy: bh, sz: RL, open: sl });
          fb.push({ x: s.x + rClr + t, y: yb, z: zb, sx: bw - 2 * t, sy: bh, sz: t, open: sl }, { x: s.x + rClr + t, y: yb, z: fz - t, sx: bw - 2 * t, sy: bh, sz: t, open: sl });
          if (bm) bs.push(Object.assign(baseG ? { x: s.x + rClr + t - bgD + 1, y: yb + bgUp, z: zb + t - bgD + 1, sx: bw - 2 * t + 2 * (bgD - 1), sy: bt, sz: RL - 2 * t + 2 * (bgD - 1) } : { x: s.x + rClr, y: yb - bt, z: zb, sx: bw, sy: bt, sz: RL }, { open: sl }));
        }
        if (bw < 120) err.push(`Section ${ci + 1}: drawer box is only ${Math.round(bw)} mm wide.`);
        const bgT = baseG ? `Base groove ${bbw} wide × ${bgD} deep, ${bgUp} mm from bottom edge` : '';
        add('Drawer front', dm, fw, fH, n, routed ? 1 : 2, 2, 'f', fr, `Fix to box front with 4 screws from inside; ${routeTxt(false, false)}`, tag);
        add('Drawer side', cm, RL, bh, 2 * n, 1, 0, 'c', sd, [bgT, `${c.runner === 'under' ? 'Undermount' : 'Side-mount'} runner, ${RL} mm`].filter(Boolean).join('; '), tag);
        add('Drawer box front/back', cm, bw - 2 * t, bh, 2 * n, 1, 0, 'c', fb, bgT, tag);
        if (bm) add('Drawer base', bm, baseG ? RL - 2 * t + 2 * (bgD - 1) : RL, baseG ? bw - 2 * t + 2 * (bgD - 1) : bw, n, 0, 0, 'b', bs, baseG ? 'Slides into box grooves' : 'Glue and nail under the box', tag);
        if (c.runner === 'under') hw.runU += n; else hw.runS += n;
        fix(8 * n); nFronts += n; if (routed) hw.route += n * fw / 1000;
        Object.assign(zn, { RL, bw, bh, zb, rClr, baseG, bgD, bgUp, bbw, slot, fH, fz });
      }
    });
  });
  /* drilling on the walls of each section: shelf pins, hinge plates, runner lines */
  const walls = (i) => [i === 0 ? { p: sideL, yb: sy0, W: D, back: z0, face: 'inside face' } : { p: partP[i - 1], yb: yIn0, W: D - z0, back: 0, face: 'right face' },
    i === k ? { p: sideR, yb: sy0, W: D, back: z0, face: 'inside face' } : { p: partP[i], yb: yIn0, W: D - z0, back: 0, face: 'left face' }];
  secs.forEach((s, i) => {
    const [wl, wr] = walls(i);
    s.zones.forEach(zn => {
      [wl, wr].forEach((w, side) => {
        if (!w || !w.p) return;
        if (zn.type !== 'drawers' && zn.s > 0) {
          const a = zn.y0 - w.yb + 48, n = Math.floor((zn.h - 96) / 32);
          if (n >= 1) w.p.holes.push({ type: 'pins', x0: r1(a), x1: r1(a + n * 32), pitch: 32, y: [r1(w.W - 37), r1(w.back + 37)], face: w.face });
        }
        if (zn.type === 'drawers' && zn.bh) for (let j = 0; j < Math.max(1, zn.n); j++) w.p.holes.push({ type: 'line', x: r1(zn.y0 + j * zn.slot + 15 + zn.bh / 2 - w.yb), y: r1(w.W - 37), face: w.face, label: `Runner centre line, drawer ${j + 1}` });
        if (zn.type === 'door' && zn.doors) zn.doors.filter(d => (d.hinge === 'L') === (side === 0)).forEach(d => d.hx.forEach(x => w.p.holes.push({ type: 'plate', x: r1(d.y0 + x - w.yb), y: r1(w.W - 37), face: w.face })));
      });
    });
  });
  if (grip === 'handle') hw.handle += nFronts;
  if (grip === 'push') hw.push += nFronts;
  hw.gola = r1(hw.gola); hw.route = r1(hw.route);

  if (c.outdoor) {
    [cm, dm].concat(bm ? [bm] : []).filter((m, i, a) => a.indexOf(m) === i).forEach(m => { if (/mdf|melamine|particle|chip|hdf/i.test(m.name)) err.push(`Outdoor: ${m.name} will swell in rain and sun. Use HDPE board or marine ply.`); });
    if (c.joint !== 'confirmat') err.push('Outdoor: use stainless screws; glue and dowels fail in the weather.');
  }
  /* assembly sequence */
  const nShelves = secs.reduce((a, s) => a + s.zones.reduce((b, z) => b + (z.type !== 'drawers' ? z.s : 0), 0), 0);
  const nDrw = secs.reduce((a, s) => a + s.zones.reduce((b, z) => b + (z.type === 'drawers' ? Math.max(1, z.n) : 0), 0), 0);
  const nDoor = secs.reduce((a, s) => a + s.zones.reduce((b, z) => b + (z.type === 'door' ? Math.max(1, z.n) : 0), 0), 0);
  const nFix = secs.reduce((a, s) => a + s.zones.length - 1, 0), dz = secs.flatMap(s => s.zones).find(z => z.type === 'drawers');
  steps.push(['Cut and edge band', 'Cut all parts from the cut list. Edge band the front edges of carcass parts and the edges of fronts marked in the cut list.']);
  steps.push(['Machine before assembly', [grooved ? `Run the back groove (${gw} wide × ${gD} deep, ${gSet} mm in from the back edge) along both sides, the bottom${c.top === 'rails' ? '' : ' and the top'}.` : '', nShelves ? 'Drill shelf pin rows (32 mm system) on sides and partitions.' : '', nDoor ? 'Bore hinge cups in the doors and mark hinge plate positions.' : '', nDrw ? 'Mark runner lines.' : '', (grip === 'jgroove' || grip === 'bevel') ? `Route the ${grip === 'jgroove' ? 'J-groove' : 'back bevel'} on the fronts, then paint the routed edge.` : '', dz && dz.baseG ? `Run the drawer base groove (${dz.bbw} × ${dz.bgD} deep, ${dz.bgUp} mm up) in all drawer box parts.` : ''].filter(Boolean).join(' ')]);
  steps.push(['Join bottom to sides', `Fix the bottom between the sides${P ? ` with its underside ${P} mm above the floor` : ''} using ${JN[jn].toLowerCase()}, ${nj(D)} per joint.`]);
  if (k) steps.push(['Fix partitions', `Fix ${k} partition${k > 1 ? 's' : ''} on the bottom at ${secs.slice(0, -1).map(s => Math.round(s.x + s.w)).join(', ')} mm from the left outside edge.`]);
  if (nFix) steps.push(['Fix the fixed shelves', `Fix ${nFix} fixed shelf panel${nFix > 1 ? 's' : ''} between the zones (heights shown on the front drawing).`]);
  if (bm) steps.push(['Fit the back', grooved ? 'Lay the carcass on its front. Slide the back down the side grooves into the bottom groove before the top goes on.' : 'Square the carcass (check diagonals) and nail the back on at 150 mm centres.']);
  steps.push([c.top === 'rails' ? 'Fix the top rails' : 'Fix the top', c.top === 'rails' ? 'Fix the front rail flush with the front edge and the rear rail just in front of the back, 2 fixings per end.' : `Fix the top between the sides${grooved ? ', engaging the back in its groove' : ''}, ${nj(D)} fixings per joint.`]);
  if (pt === 'board' && P) steps.push(['Plinth', `Fix the ${P} mm plinth board between the sides, ${pSet} mm back from the front.`]);
  if (legs) steps.push(['Legs and kick board', `Screw ${W > 900 ? 6 : 4} adjustable legs under the bottom. Level the cabinet, then clip on the ${P - 5} mm kick board ${pSet} mm back from the front.`]);
  if (dz) steps.push(['Build and fit drawers', `Box: sides overlap the box front and back, 2 fixings per corner. ${dz.baseG ? 'Slide the base into its groove before fixing the last side.' : 'Glue and nail the base underneath.'} Fit ${c.runner === 'under' ? 'undermount' : 'side-mount'} ${dz.RL} mm runners with ${dz.rClr} mm clearance each side. Hold each ${inset ? 'inset' : 'overlay'} front in place with ${gap} mm gaps and screw it from inside with 4 screws.`]);
  if (nDoor) steps.push(['Hang doors', `Fit ${inset ? 'inset' : 'full overlay'} hinges, hang the ${nDoor} door${nDoor > 1 ? 's' : ''} and adjust to ${gap} mm even gaps.${grip === 'push' ? ' Fit push-to-open units and set the door 2 mm proud.' : ''}`]);
  if (grip === 'gola') steps.push(['Fit Gola profiles', 'Fix the Gola channel profiles above the fronts before hanging doors and drawers.']);
  if (nShelves || hw.rail) steps.push(['Shelves and rails', [nShelves ? `Place ${nShelves} shelves on pins.` : '', hw.rail ? `Fit ${hw.rail} hanging rail${hw.rail > 1 ? 's' : ''}.` : ''].filter(Boolean).join(' ')]);
  if (c.outdoor) steps.push(['Outdoor', 'Use stainless steel hinges, runners and screws, seal all cut edges, and keep a 10 mm gap under the carcass for water.']);
  return { parts, boxes, err, hw, steps, meta };
}

/* ---------- cutting optimiser: guillotine packing, several sort orders, keep the best ---------- */
function fit(sh, opts) { let b = null; sh.free.forEach((f, i) => { for (const [w, h, rot] of opts) if (w <= f.w && h <= f.h) { const sc = Math.min(f.w - w, f.h - h); if (!b || sc < b.sc) b = { i, w, h, rot, sc }; } }); return b; }
function place(sh, pl, r, k) {
  const f = sh.free.splice(pl.i, 1)[0]; sh.parts.push({ x: f.x, y: f.y, w: pl.w, h: pl.h, code: r.code, name: r.name, rot: pl.rot });
  const cut = (dir, x1, y1, x2, y2, d) => { if (dir === 'H' ? x2 - x1 > 0.5 : y2 - y1 > 0.5) sh.cuts.push({ dir, x1, y1, x2, y2, d: Math.round(d * 10) / 10, len: Math.round((dir === 'H' ? x2 - x1 : y2 - y1) * 10) / 10 }); };
  let a, b;
  const rw = f.w - pl.w, rh = f.h - pl.h;
  if (rw < rh) { /* cut across the whole piece first, then trim the part off */
    if (rh > 0.5) cut('H', f.x, f.y + pl.h, f.x + f.w, f.y + pl.h, pl.h);
    if (rw > 0.5) cut('V', f.x + pl.w, f.y, f.x + pl.w, f.y + pl.h, pl.w);
    a = { x: f.x + pl.w + k, y: f.y, w: rw - k, h: pl.h }; b = { x: f.x, y: f.y + pl.h + k, w: f.w, h: rh - k };
  } else {
    if (rw > 0.5) cut('V', f.x + pl.w, f.y, f.x + pl.w, f.y + f.h, pl.w);
    if (rh > 0.5) cut('H', f.x, f.y + pl.h, f.x + pl.w, f.y + pl.h, pl.h);
    a = { x: f.x + pl.w + k, y: f.y, w: rw - k, h: f.h }; b = { x: f.x, y: f.y + pl.h + k, w: pl.w, h: rh - k };
  }
  [a, b].forEach(n => { if (n.w >= 30 && n.h >= 30) sh.free.push(n); });
}
function pack(list, UW, UH, k) {
  const sheets = [], bad = [];
  for (const r of list) {
    const opts = [[r.w, r.h, false]]; if (r.rot) opts.push([r.h, r.w, true]);
    if (!opts.some(([w, h]) => w <= UW && h <= UH)) { bad.push(r); continue; }
    let pl = null; for (const sh of sheets) { pl = fit(sh, opts); if (pl) { place(sh, pl, r, k); break; } }
    if (!pl) { const sh = { free: [{ x: 0, y: 0, w: UW, h: UH }], parts: [], cuts: [] }; sheets.push(sh); place(sh, fit(sh, opts), r, k); }
  }
  const last = sheets[sheets.length - 1];
  return { sheets, bad, lastUsed: last ? last.parts.reduce((a, p) => a + p.w * p.h, 0) : 0 };
}
function nest(rects, m, S) {
  const UW = m.L - 2 * S.trim, UH = m.W - 2 * S.trim, k = +S.kerf;
  const ords = [(a, b) => b.w * b.h - a.w * a.h, (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h), (a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w - a.w || b.h - a.h, (a, b) => (b.w + b.h) - (a.w + a.h)];
  let best = null;
  for (const o of ords) { const r = pack([...rects].sort(o), UW, UH, k); if (!best || r.sheets.length < best.sheets.length || (r.sheets.length === best.sheets.length && r.lastUsed < best.lastUsed)) best = r; }
  best.sheets.forEach(sh => {
    sh.offcuts = sh.free.filter(f => f.w >= 100 && f.h >= 100).map(f => ({ x: f.x, y: f.y, w: Math.round(f.w), h: Math.round(f.h) }));
    sh.cutLen = sh.cuts.reduce((a, c) => a + c.len, 0);
    sh.sig = sh.parts.map(p => [p.code, p.x, p.y, p.w, p.h].join(':')).join('|');
  });
  const groups = [];
  best.sheets.forEach(sh => { const g = groups.find(x => x.sheet.sig === sh.sig); if (g) g.copies++; else groups.push({ sheet: sh, copies: 1 }); });
  best.groups = groups;
  return best;
}

/* ---------- whole project ---------- */
function compute(S) {
  const mat = id => S.mats.find(m => m.id === id) || S.mats[0];
  const rows = [], hw = {}, errs = [];
  for (const x in HWD) hw[x] = 0;
  const steelRows = [], foamRows = [], fabRows = [], paintRows = [];
  const paints = Array.isArray(S.paints) ? S.paints : [];
  S.cabs.forEach((c, ci) => {
    const b = build(c, S), q = Math.max(1, c.qty | 0), seen = {};
    (b.steel || []).forEach((m, i) => steelRows.push({ code: 'S' + (ci + 1) + '-' + String(i + 1).padStart(2, '0'), ci, cab: (c.roomName && S.rooms && S.rooms.length > 1 ? c.roomName + ' · ' : '') + c.name, name: m.name, sec: m.sec, len: m.len, qty: m.qty * q, ends: m.ends }));
    (b.foam || []).forEach((f, i) => foamRows.push({ code: 'F' + (ci + 1) + '-' + String(i + 1).padStart(2, '0'), ci, cab: (c.roomName && S.rooms && S.rooms.length > 1 ? c.roomName + ' · ' : '') + c.name, name: f.name, L: f.L, W: f.W, T: f.T, qty: f.qty * q, d: f.d, vol: f.L * f.W * f.T * f.qty * q / 1e9, sqft: f.L * f.W * f.qty * q / SQFT }));
    (b.fabric || []).forEach((f, i) => fabRows.push({ code: 'C' + (ci + 1) + '-' + String(i + 1).padStart(2, '0'), ci, cab: (c.roomName && S.rooms && S.rooms.length > 1 ? c.roomName + ' · ' : '') + c.name, name: f.name, L: f.L, W: f.W, qty: f.qty * q, fab: c.fabName || 'Fabric', fabW: +c.fabW || 1400, price: +c.fabPrice || 0, nap: !!c.nap }));
    b.err.forEach(e => errs.push([ci, e]));
    const pf = c.kind !== 'steel' && c.kind !== 'uph' && c.paint !== 'none' && paints.find(x => x.id === c.paint);
    if (pf) { const sqft = paintArea(c, b) * q; if (sqft > 0) paintRows.push({ ci, cab: (c.roomName && S.rooms && S.rooms.length > 1 ? c.roomName + ' · ' : '') + c.name, pid: pf.id, finish: pf.name, on: c.paintOn, rate: +pf.rate || 0, sqft, cost: sqft * (+pf.rate || 0) }); }
    let n = 0;
    b.parts.forEach(p => {
      if (p.qty < 1 || p.L <= 0 || p.W <= 0) return;
      const m = mat(p.mat), e = +S.edgeT || 0, key = [p.name, p.mat, p.L, p.W, p.el, p.ew, p.mc].join('|');
      if (seen[key]) { seen[key].qty += p.qty * q; seen[key].em += (p.el * p.L + p.ew * p.W) * p.qty * q / 1000; return; }
      const row = { code: (ci + 1) + '-' + String(++n).padStart(2, '0'), ci, cab: (c.roomName && S.rooms && S.rooms.length > 1 ? c.roomName + ' · ' : '') + c.name, name: p.name, mat: p.mat, cl: r1(p.L - p.ew * e), cw: r1(p.W - p.el * e), qty: p.qty * q, el: p.el, ew: p.ew, mc: p.mc, holes: p.holes || [], grain: !!m.grain, em: (p.el * p.L + p.ew * p.W) * p.qty * q / 1000 };
      seen[key] = row; rows.push(row);
    });
    for (const x in b.hw) hw[x] += b.hw[x] * q;
  });
  const byMat = {}; rows.forEach(r => (byMat[r.mat] = byMat[r.mat] || []).push(r));
  const plans = Object.keys(byMat).map(id => {
    const m = mat(id), rects = [];
    byMat[id].forEach(r => { for (let i = 0; i < r.qty; i++) rects.push({ code: r.code, name: r.name, w: r.cl, h: r.cw, rot: !m.grain }); });
    const n = nest(rects, m, S), area = rects.reduce((a, r) => a + r.w * r.h, 0);
    return { m, rows: byMat[id], n, used: n.sheets.length ? area / (n.sheets.length * m.L * m.W) : 0, edge: byMat[id].reduce((a, r) => a + r.em, 0) };
  });
  /* steel bars */
  const lib = S.steel && S.steel.length ? S.steel : (FAM() ? FAM().STEEL() : []), secOf = id => lib.find(x => x.id === id) || lib[0];
  const bySec = {}; steelRows.forEach(r => (bySec[r.sec] = bySec[r.sec] || []).push(r));
  const steelPlans = Object.keys(bySec).map(id => {
    const sec = secOf(id), pieces = []; bySec[id].forEach(r => { for (let i = 0; i < r.qty; i++) pieces.push({ code: r.code, name: r.name, len: r.len, ci: r.ci }); });
    const n = FAM().nestBars(pieces, +sec.stock || 6000, +S.sKerf || 3);
    return { sec, rows: bySec[id], n, cost: n.bars.length * (+sec.price || 0), len: pieces.reduce((a, p) => a + p.len, 0), kg: pieces.reduce((a, p) => a + p.len / 1000 * FAM().kgm(sec), 0) };
  });
  /* cushion work: Rs. per sqft of cushion face, by foam density */
  const rates = S.cushRates || {}, rateOf = d => { const ks = Object.keys(rates).map(Number).sort((a, b) => a - b); if (!ks.length) return 0; const k = ks.reduce((b, x) => Math.abs(x - d) < Math.abs(b - d) ? x : b, ks[0]); return +rates[k] || 0; };
  foamRows.forEach(r => { r.rate = rateOf(r.d); r.cost = r.sqft * r.rate; });
  const foamCost = foamRows.reduce((a, r) => a + r.cost, 0);
  /* fabric rolls */
  const byFab = {}; fabRows.forEach(r => (byFab[r.fab] = byFab[r.fab] || []).push(r));
  const fabPlans = Object.keys(byFab).map(name => {
    const rs = byFab[name], w = rs[0].fabW, rects = []; rs.forEach(r => { for (let i = 0; i < r.qty; i++) rects.push({ code: r.code, name: r.name, w: r.L, h: r.W, rot: !r.nap }); });
    const res = pack([...rects].sort((a, b) => b.w * b.h - a.w * a.h), 200000, w, 0), sh = res.sheets[0] || { parts: [] };
    const used = sh.parts.reduce((a, q) => Math.max(a, q.x + q.w), 0), metres = Math.ceil(used / 100) / 10;
    return { name, width: w, metres, cost: metres * rs[0].price, sheet: sh, bad: res.bad, rows: rs, area: rects.reduce((a, q) => a + q.w * q.h, 0) };
  });
  const steelCost = steelPlans.reduce((a, p) => a + p.cost, 0), fabCost = fabPlans.reduce((a, p) => a + p.cost, 0);
  const boards = plans.reduce((a, p) => a + p.n.sheets.length * p.m.price, 0), edge = plans.reduce((a, p) => a + p.edge * p.m.edge, 0);
  /* price per cabinet: board cost shared by part area, edge banding and hardware direct */
  const cabCost = S.cabs.map(() => 0), brk = S.cabs.map(() => ({ boards: 0, edge: 0, hw: 0, steel: 0, foam: 0, paint: 0, fabric: 0 }));
  const addC = (ci, k, v) => { cabCost[ci] += v; brk[ci][k] += v; };
  plans.forEach(p => { const A = p.rows.reduce((a, r) => a + r.cl * r.cw * r.qty, 0) || 1, C = p.n.sheets.length * p.m.price; p.rows.forEach(r => { addC(r.ci, 'boards', C * r.cl * r.cw * r.qty / A); addC(r.ci, 'edge', r.em * p.m.edge); }); });
  S.cabs.forEach((c, ci) => { const b = build(c, S), q = Math.max(1, c.qty | 0); for (const x in b.hw) addC(ci, 'hw', b.hw[x] * q * (+S.hw[x] || 0)); });
  steelPlans.forEach(p => { const L = p.len || 1; p.rows.forEach(r => { addC(r.ci, 'steel', p.cost * r.len * r.qty / L); }); });
  foamRows.forEach(r => { addC(r.ci, 'foam', r.cost); });
  paintRows.forEach(r => { addC(r.ci, 'paint', r.cost); });
  const paintCost = paintRows.reduce((a, r) => a + r.cost, 0), paintBy = {};
  paintRows.forEach(r => { const x = paintBy[r.pid] = paintBy[r.pid] || { id: r.pid, name: r.finish, rate: r.rate, sqft: 0, cost: 0 }; x.sqft += r.sqft; x.cost += r.cost; });
  fabPlans.forEach(p => { const A = p.area || 1; p.rows.forEach(r => { addC(r.ci, 'fabric', p.cost * r.L * r.W * r.qty / A); }); });
  /* each item's price with what it is made of (material costs before labour and margin, then the price) */
  const k1 = (1 + S.labour / 100) * (1 + S.margin / 100), cabPrice = cabCost.map((v, ci) => ({ total: v * k1, unit: v * k1 / Math.max(1, S.cabs[ci].qty | 0), cost: v, parts: brk[ci], extra: v * (k1 - 1) }));
  let hwc = 0; for (const x in hw) hwc += hw[x] * (+S.hw[x] || 0);
  const matl = boards + edge + hwc + steelCost + foamCost + fabCost + paintCost, lab = matl * S.labour / 100, sub = matl + lab, mar = sub * S.margin / 100;
  return { rows, hw, errs, plans, boards, edge, hwc, matl, lab, sub, mar, total: sub + mar, cabPrice, steel: { rows: steelRows, plans: steelPlans, cost: steelCost }, foam: { rows: foamRows, cost: foamCost, sqft: foamRows.reduce((a, r) => a + r.sqft, 0) }, paint: { rows: paintRows, cost: paintCost, by: Object.values(paintBy) }, fabric: { rows: fabRows, plans: fabPlans, cost: fabCost } };
}

/* front height of a zone (each front) — used by module snapping */
function zoneFront(c, S, si, zi) {
  if (c.kind && c.kind !== 'cabinet') return null;
  const b = build(c, S), s = b.meta.secs[si], z = s && s.zones[zi];
  if (!z || !z.front || z.type === 'open') return null;
  const total = z.front.y1 - z.front.y0, n = z.type === 'drawers' ? Math.max(1, z.n) : 1, gap = z.type === 'drawers' ? (c.gapDr == null ? +c.gap || 0 : +c.gapDr || 0) : +c.gap || 0;
  return { each: (total - (n - 1) * gap) / n, n, h: z.h };
}

const API = { PAINTS, PAINT_ON, SQFT, paintArea, pack, HWU, hingeXs, r1, uid, clone, CD, Z, PRE, PRESET_NAMES, HWD, HWN, HW_METRES, JN, GRIPS, MATS, normalize, newCab, DEF, build, nest, compute, zoneFront };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SPE = API;
})(typeof window !== 'undefined' ? window : globalThis);

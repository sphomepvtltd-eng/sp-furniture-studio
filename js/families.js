/* SP Furniture Studio — Phase 4 product families: steel frames and upholstery, plus outdoor rules.
   Loaded after engine.js. Each builder returns the same shape as the cabinet build:
   { parts (board parts), boxes (3D), err, hw, steps, meta, steel, foam, fabric }. Units: mm. */
(function (root) {
'use strict';
const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.SPE;
const r1 = E.r1;

/* ---------- libraries (sample prices, LKR) ---------- */
const STEEL = () => [
  { id: 's1', name: 'Box bar 25×25×1.2', shape: 'box', w: 25, h: 25, t: 1.2, stock: 6000, price: 3200 },
  { id: 's2', name: 'Box bar 38×38×1.5', shape: 'box', w: 38, h: 38, t: 1.5, stock: 6000, price: 5600 },
  { id: 's3', name: 'Box bar 50×25×1.5', shape: 'box', w: 50, h: 25, t: 1.5, stock: 6000, price: 5400 },
  { id: 's4', name: 'Round tube Ø25×1.5', shape: 'round', w: 25, h: 25, t: 1.5, stock: 6000, price: 3500 },
  { id: 's5', name: 'Flat bar 40×5', shape: 'flat', w: 40, h: 5, t: 5, stock: 6000, price: 4200 }
];
const FOAM = () => ({ 16: 55000, 24: 72000, 32: 95000, 40: 120000 }); /* old: Rs per m³ by density (kept for old saves) */
const CUSH = () => ({ 16: 500, 24: 700, 32: 900, 40: 1100 }); /* cushion work, Rs per sqft of cushion face, by foam density */
const kgm = s => { const a = s.shape === 'round' ? Math.PI / 4 * (s.w ** 2 - (s.w - 2 * s.t) ** 2) : s.shape === 'flat' ? s.w * s.h : s.w * s.h - (s.w - 2 * s.t) * (s.h - 2 * s.t); return a * 0.00785; };
const perim = s => (s.shape === 'round' ? Math.PI * s.w : 2 * (s.w + s.h)) / 1000; /* m² of surface per m of length */

const STEEL_D = { kind: 'steel', qty: 1, type: 'table', sec: 's2', sec2: 's1', levels: 4, rails: 1, topMat: 'none', topT: 18, finish: 'powder', feet: 'glide', outdoor: false };
const UPH_D = { kind: 'uph', qty: 1, type: 'sofa', n: 3, seatH: 440, armW: 150, armH: 620, backT: 180, foamT: 100, dSeat: 32, backFoamT: 100, dBack: 24, frameMat: 'm3', deck: 'ply', fabName: 'Fabric 1', fabW: 1400, fabPrice: 2500, nap: false, outdoor: false };
const FPRE = {
  st_table: { name: 'Steel table base', type: 'table', W: 1500, H: 750, D: 800, sec: 's2', topMat: 'm3', rails: 0 },
  st_rack: { name: 'Steel shelf rack', type: 'rack', W: 1200, H: 1800, D: 400, sec: 's1', levels: 5, topMat: 'm1' },
  st_bed: { name: 'Steel bed frame', type: 'bed', W: 1550, H: 300, D: 2050, sec: 's3', sec2: 's1', rails: 9 },
  st_frame: { name: 'Steel box frame', type: 'frame', W: 900, H: 900, D: 450, sec: 's1', rails: 1 },
  up_sofa: { name: 'Sofa, 3 seat', type: 'sofa', W: 2100, D: 900, H: 850, n: 3 },
  up_chair: { name: 'Armchair', type: 'chair', W: 850, D: 850, H: 850, n: 1 },
  up_head: { name: 'Headboard', type: 'headboard', W: 1600, D: 80, H: 1100, n: 1 },
  up_bench: { name: 'Upholstered bench', type: 'bench', W: 1200, D: 450, H: 450, n: 1 }
};
const FPRE_NAMES = { st_table: 'Steel table base', st_rack: 'Steel shelf rack', st_bed: 'Steel bed frame', st_frame: 'Steel box frame', up_sofa: 'Sofa (upholstery)', up_chair: 'Armchair (upholstery)', up_head: 'Headboard (upholstery)', up_bench: 'Bench (upholstery)' };

function normalizeF(c) {
  const d = c.kind === 'steel' ? STEEL_D : UPH_D, o = Object.assign({}, d, c);
  o.id = o.id || E.uid(); o.name = String(o.name || 'Item').slice(0, 80);
  for (const k of Object.keys(d)) if (typeof d[k] === 'number') o[k] = Math.max(0, +o[k] || 0);
  for (const k of ['W', 'H', 'D']) o[k] = Math.max(0, +o[k] || 0);
  if (o.qty < 1) o.qty = 1;
  o.outdoor = !!o.outdoor; o.nap = !!o.nap;
  return o;
}
function newItem(k) { const p = FPRE[k]; return normalizeF(Object.assign({ kind: k.startsWith('st_') ? 'steel' : 'uph' }, E.clone(p))); }
const isMDF = m => /mdf|melamine|particle|chip/i.test(m.name);

/* ---------- steel frames ---------- */
function buildSteel(c, S) {
  const lib = S.steel && S.steel.length ? S.steel : STEEL(), sec = lib.find(s => s.id === c.sec) || lib[0], sec2 = lib.find(s => s.id === c.sec2) || sec;
  const W = +c.W, H = +c.H, D = +c.D, a = sec.w, b2 = sec2.w, err = [], boxes = [], parts = [], steel = [], steps = [], hw = {};
  for (const k in E.HWD) hw[k] = 0;
  const meta = { kind: 'steel', W, H, D };
  if (W < 200 || H < 100 || D < 150) { err.push('Width, height and depth must be at least 200, 100 and 150 mm.'); return { parts, boxes, err, hw, steps, meta, steel, foam: [], fabric: [] }; }
  const col = '#6d7377', col2 = '#8d949a';
  const mem = (name, s, len, qty, bx, ends) => { if (qty < 1 || len <= 0) return; steel.push({ name, sec: s.id, len: r1(len), qty, ends: ends || '90°' }); bx.forEach(x => boxes.push(Object.assign({ kind: 'c', col: s === sec ? col : col2, name, sec: -1, zone: -1 }, x))); };
  const ring = (y, s, name) => { const t = s.w; mem(name + ' (front/back)', s, W - 2 * a, 2, [{ x: a, y, z: 0, sx: W - 2 * a, sy: s.h, sz: t }, { x: a, y, z: D - t, sx: W - 2 * a, sy: s.h, sz: t }]); mem(name + ' (sides)', s, D - 2 * a, 2, [{ x: 0, y, z: a, sx: t, sy: s.h, sz: D - 2 * a }, { x: W - t, y, z: a, sx: t, sy: s.h, sz: D - 2 * a }]); return 8; };
  let welds = 0, legs = 4, topBoards = [];
  const topM = c.topMat !== 'none' ? (S.mats.find(m => m.id === c.topMat) || null) : null, tt = topM ? +topM.t : 0;
  if (c.type === 'table') {
    const L = H - tt; mem('Leg', sec, L, 4, [[0, 0], [W - a, 0], [0, D - a], [W - a, D - a]].map(([x, z]) => ({ x, y: 0, z, sx: a, sy: L, sz: a })));
    welds += ring(L - sec.h, sec, 'Apron');
    if (c.rails > 0) welds += ring(150, sec2, 'Lower stretcher');
    if (topM) topBoards.push({ name: 'Table top', L: W, W: D, y: L });
  } else if (c.type === 'rack') {
    mem('Post', sec, H, 4, [[0, 0], [W - a, 0], [0, D - a], [W - a, D - a]].map(([x, z]) => ({ x, y: 0, z, sx: a, sy: H, sz: a })));
    const n = Math.max(1, c.levels | 0);
    for (let i = 0; i < n; i++) { const y = n === 1 ? H - sec.h : 100 + i * (H - sec.h - 100) / (n - 1); welds += ring(y, sec, 'Shelf rail'); if (topM) topBoards.push({ name: 'Shelf board', L: W - 2, W: D - 2, y: y + sec.h }); }
  } else if (c.type === 'bed') {
    const L = H - sec.h; legs = 6;
    mem('Leg', sec, L, 6, [[0, 0], [W - a, 0], [0, D - a], [W - a, D - a], [0, D / 2 - a / 2], [W - a, D / 2 - a / 2]].map(([x, z]) => ({ x, y: 0, z, sx: a, sy: L, sz: a })));
    welds += ring(L, sec, 'Side rail') + 2;
    mem('Centre rail', sec, D - 2 * a, 1, [{ x: W / 2 - a / 2, y: L, z: a, sx: a, sy: sec.h, sz: D - 2 * a }]);
    const ns = Math.max(0, c.rails | 0);
    if (ns) { const bx = []; for (let i = 0; i < ns; i++) bx.push({ x: a, y: H, z: a + (i + 0.5) * (D - 2 * a) / ns - b2 / 2, sx: W - 2 * a, sy: sec2.h, sz: b2 }); mem('Slat', sec2, W - 2 * a, ns, bx); welds += 4 * ns; }
  } else {
    mem('Post', sec, H, 4, [[0, 0], [W - a, 0], [0, D - a], [W - a, D - a]].map(([x, z]) => ({ x, y: 0, z, sx: a, sy: H, sz: a })));
    welds += ring(0, sec, 'Bottom rail') + ring(H - sec.h, sec, 'Top rail');
    for (let i = 1; i <= (c.rails | 0); i++) welds += ring(i * (H - sec.h) / ((c.rails | 0) + 1), sec2, 'Mid rail');
  }
  { const mm = {}; steel.forEach(m => { const k = m.name + '|' + m.sec + '|' + m.len; if (mm[k]) mm[k].qty += m.qty; else mm[k] = m; }); steel.length = 0; Object.values(mm).forEach(m => steel.push(m)); }
  topBoards.forEach(t => { parts.push({ name: t.name, mat: topM.id, L: r1(t.L), W: r1(t.W), qty: 1, el: 2, ew: 2, mc: 'Fix to the frame with screws from below', holes: [] }); boxes.push({ kind: 'f', col: topM.col, name: t.name, sec: -1, zone: -1, x: (W - t.L) / 2, y: t.y, z: (D - t.W) / 2, sx: t.L, sy: tt, sz: t.W }); });
  const merged = {}; parts.forEach(p => { const k = p.name + p.L + p.W; if (merged[k]) merged[k].qty++; else merged[k] = p; }); parts.length = 0; Object.values(merged).forEach(p => parts.push(p));
  hw.weld = welds; if (c.feet === 'glide') hw.glide = legs;
  const kg = steel.reduce((a2, m) => a2 + m.len / 1000 * m.qty * kgm(lib.find(s => s.id === m.sec)), 0), area = steel.reduce((a2, m) => a2 + m.len / 1000 * m.qty * perim(lib.find(s => s.id === m.sec)), 0);
  hw.powder = r1(area); if (c.finish === 'galv') hw.galv = r1(kg);
  meta.kg = r1(kg); meta.area = r1(area);
  if (c.outdoor && c.finish !== 'galv') err.push('Outdoor: use hot-dip galvanising before powder coat (set Finish to Galvanised + powder coat).');
  if (c.outdoor && topM && isMDF(topM)) err.push(`Outdoor: ${topM.name} will swell in rain. Use marine ply, HDPE or teak for the top.`);
  steps.push(['Cut', `Cut ${steel.reduce((a2, m) => a2 + m.qty, 0)} members from the steel cut list (all ends square).`]);
  steps.push(['Jig and tack', 'Clamp each rectangle on a flat table, check diagonals are equal, then tack weld the corners.']);
  steps.push(['Weld', `Weld ${welds} joints. Grind the welds flush where they show.`]);
  steps.push(['Finish', c.finish === 'galv' ? `Hot-dip galvanise (about ${r1(kg)} kg), then powder coat (${r1(area)} m²).` : `Clean, degrease and powder coat (${r1(area)} m²).`]);
  if (c.feet === 'glide') steps.push(['Feet', `Fit ${legs} levelling glides.`]);
  if (topBoards.length) steps.push(['Tops', `Fix ${topBoards.length} ${topM.name} board${topBoards.length > 1 ? 's' : ''} with screws from below.`]);
  return { parts, boxes, err, hw, steps, meta, steel, foam: [], fabric: [] };
}

/* ---------- upholstery ---------- */
function buildUph(c, S) {
  const W = +c.W, D = +c.D, H = +c.H, err = [], boxes = [], parts = [], foam = [], fabric = [], steps = [], hw = {};
  for (const k in E.HWD) hw[k] = 0;
  const meta = { kind: 'uph', W, H, D };
  const fm = S.mats.find(m => m.id === c.frameMat) || S.mats[0], t = +fm.t;
  if (W < 300 || H < 200 || D < 50) { err.push('Size is too small.'); return { parts, boxes, err, hw, steps, meta, steel: [], foam, fabric }; }
  const P = (name, L, Wd, qty, bx, mc) => { if (qty < 1 || L <= 0 || Wd <= 0) return; parts.push({ name, mat: fm.id, L: r1(L), W: r1(Wd), qty, el: 0, ew: 0, mc: mc || '', holes: [] }); bx.forEach(x => boxes.push(Object.assign({ kind: 'c', col: fm.col, name, sec: -1, zone: -1 }, x))); };
  const F = (name, L, Wd, T, qty, dens, bx) => { if (qty < 1) return; foam.push({ name, L: r1(L), W: r1(Wd), T: r1(T), qty, d: dens }); (bx || []).forEach(x => boxes.push(Object.assign({ kind: 'f', col: '#d7c9a7', name, sec: -1, zone: -1 }, x))); };
  const C = (name, L, Wd, qty) => { if (qty >= 1) fabric.push({ name, L: r1(L + 30), W: r1(Wd + 30), qty }); };
  const type = c.type, arms = type === 'sofa' || type === 'chair', back = type === 'sofa' || type === 'chair';
  if (type === 'headboard') {
    P('Headboard panel', W, H, 1, [{ x: 0, y: 0, z: 0, sx: W, sy: H, sz: t }], 'Fix to wall or bed with cleats');
    F('Headboard foam', W, H, 50, 1, 32, [{ x: 0, y: 0, z: t, sx: W, sy: H, sz: 50 }]);
    fabric.push({ name: 'Headboard cover (wraps the back)', L: W + 2 * (t + 50) + 60, W: H + 2 * (t + 50) + 60, qty: 1 });
    hw.wadding = r1(W * H / 1e6);
    steps.push(['Panel', `Cut the ${W} × ${H} panel. Round the front edges.`], ['Foam', 'Glue 50 mm foam to the front, then a layer of wadding.'], ['Cover', 'Stretch the fabric round to the back and staple at 50 mm centres, corners first.']);
  } else {
    const aw = arms ? +c.armW : 0, ah = arms ? Math.max(+c.armH, +c.seatH + 50) : 0, bT = back ? +c.backT : 0, IW = W - 2 * aw, bH = Math.max(100, +c.seatH - +c.foamT), n = Math.max(1, c.n | 0), cw = IW / n, cd = D - bT;
    if (IW < 300) err.push('Arms are too wide for this width.');
    if (cd < 300) err.push('Seat depth is under 300 mm. Increase the depth or reduce the back thickness.');
    P('Base rail (front/back)', IW, bH, 2, [{ x: aw, y: 0, z: bT, sx: IW, sy: bH, sz: t }, { x: aw, y: 0, z: D - t, sx: IW, sy: bH, sz: t }]);
    if (!arms) P('Base end', D - 2 * t, bH, 2, [{ x: 0, y: 0, z: t, sx: t, sy: bH, sz: D - 2 * t }, { x: W - t, y: 0, z: t, sx: t, sy: bH, sz: D - 2 * t }]);
    if (c.deck === 'ply') P('Seat deck', IW, cd, 1, [{ x: aw, y: bH - t, z: bT, sx: IW, sy: t, sz: cd }], 'Drill 25 mm air holes at 150 mm centres');
    else { const strips = Math.ceil(IW / 70) + Math.ceil(cd / 70); hw.webbing = r1((Math.ceil(IW / 70) * cd + Math.ceil(cd / 70) * IW) / 1000); steps.push(['Webbing', `Fit ${strips} strips of seat webbing, woven, stretched 10%.`]); }
    if (arms) {
      P('Arm panel (inner/outer)', D, ah, 4, [{ x: 0, y: 0, z: 0, sx: t, sy: ah, sz: D }, { x: aw - t, y: 0, z: 0, sx: t, sy: ah, sz: D }, { x: W - aw, y: 0, z: 0, sx: t, sy: ah, sz: D }, { x: W - t, y: 0, z: 0, sx: t, sy: ah, sz: D }]);
      P('Arm top', D, aw - 2 * t, 2, [{ x: t, y: ah - t, z: 0, sx: aw - 2 * t, sy: t, sz: D }, { x: W - aw + t, y: ah - t, z: 0, sx: aw - 2 * t, sy: t, sz: D }]);
      F('Arm padding', D, ah, 25, 4, 24); F('Arm top padding', D, aw, 25, 2, 24);
      C('Arm outer/inner', D, ah, 4); C('Arm top and front', aw, D + ah, 2);
    }
    if (back) { P('Back panel', IW, H - bH, 1, [{ x: aw, y: bH, z: 0, sx: IW, sy: H - bH, sz: t }]); C('Outside back', W, H, 1); }
    const bxSeat = [], bxBack = [];
    for (let i = 0; i < n; i++) { bxSeat.push({ x: aw + i * cw + 2, y: bH, z: bT, sx: cw - 4, sy: +c.foamT, sz: cd }); if (back) bxBack.push({ x: aw + i * cw + 2, y: +c.seatH, z: t, sx: cw - 4, sy: H - +c.seatH - 20, sz: +c.backFoamT }); }
    F('Seat cushion', cw, cd, +c.foamT, n, +c.dSeat, bxSeat);
    C('Seat cushion top/bottom', cw, cd, 2 * n); C('Seat cushion boxing', 2 * (cw + cd), +c.foamT, n);
    if (back) { F('Back cushion', cw, H - +c.seatH - 20, +c.backFoamT, n, +c.dBack, bxBack); C('Back cushion front/back', cw, H - +c.seatH - 20, 2 * n); C('Back cushion boxing', 2 * (cw + H - +c.seatH - 20), +c.backFoamT, n); }
    C('Base front', IW, bH, 1);
    hw.wadding = r1(fabric.reduce((a, f) => a + f.L * f.W * f.qty, 0) / 1e6 * 0.6);
    steps.push(['Frame', `Cut the ${fm.name} frame parts. Glue and screw the base, ${arms ? 'arms, ' : ''}${back ? 'back, ' : ''}then the seat deck.`]);
    steps.push(['Pad', `Glue arm and back padding, then cover all show faces with wadding.`]);
    steps.push(['Cushions', `Cut ${n} seat cushion${n > 1 ? 's' : ''}${back ? ` and ${n} back cushion${n > 1 ? 's' : ''}` : ''} from foam (density in the foam list). Wrap with wadding.`]);
    steps.push(['Cover', 'Sew the cushion covers (15 mm seams). Upholster the frame: inside arms, outside arms, outside back last.']);
  }
  if (c.outdoor) {
    if (isMDF(fm)) err.push(`Outdoor: ${fm.name} will swell. Use marine ply or an aluminium frame.`);
    steps.push(['Outdoor', 'Use quick-dry (reticulated) foam, solution-dyed outdoor fabric, stainless staples and screws.']);
  }
  return { parts, boxes, err, hw, steps, meta, steel: [], foam, fabric };
}

/* ---------- 1D bar nesting (first fit decreasing) ---------- */
function nestBars(pieces, stock, kerf) {
  const bars = [], bad = [];
  [...pieces].sort((a, b) => b.len - a.len).forEach(p => {
    if (p.len > stock) { bad.push(p); return; }
    let bar = bars.find(b => b.left >= p.len + (b.cuts.length ? kerf : 0));
    if (!bar) { bar = { cuts: [], left: stock }; bars.push(bar); }
    bar.left -= p.len + (bar.cuts.length ? kerf : 0); bar.cuts.push(p);
  });
  bars.forEach(b => { b.left = r1(b.left); b.sig = b.cuts.map(c => c.code + ':' + c.len).join('|'); });
  const groups = []; bars.forEach(b => { const g = groups.find(x => x.bar.sig === b.sig); if (g) g.copies++; else groups.push({ bar: b, copies: 1 }); });
  return { bars, groups, bad };
}

const API = { STEEL, FOAM, CUSH, FPRE, FPRE_NAMES, STEEL_D, UPH_D, normalizeF, newItem, buildSteel, buildUph, nestBars, kgm, perim };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SPF = API;
})(typeof window !== 'undefined' ? window : globalThis);

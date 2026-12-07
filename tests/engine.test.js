/* Engine tests: run with `node tests/engine.test.js` */
const E = require('../js/engine.js');
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL:', msg); } };
const S = E.DEF();
const overlaps = b => {
  const bx = b.boxes.filter(x => x.kind !== 'h'), out = [];
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) {
    const a = bx[i], q = bx[j], e = 0.01;
    const ox = Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x), oy = Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y), oz = Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z);
    if (ox > e && oy > e && oz > e) { const n = [a.name, q.name].sort().join('/'); if (!/Back|Drawer base/.test(n)) out.push(`${n} ${ox.toFixed(1)}x${oy.toFixed(1)}x${oz.toFixed(1)}`); }
  }
  return [...new Set(out)];
};
const inside = (b, c) => b.boxes.filter(x => x.kind !== 'h' && x.kind !== 'f').every(x => x.x >= -0.01 && x.x + x.sx <= c.W + 0.01 && x.y >= -0.01 && x.y + x.sy <= c.H + 0.01);
const variants = [];
for (const k of Object.keys(E.PRE)) for (const fit of ['overlay', 'inset']) for (const grip of Object.keys(E.GRIPS)) variants.push([k, { doorFit: fit, gap: fit === 'inset' ? 2 : 3, grip }]);
variants.push(['pantry', { backFix: 'nail' }], ['wardrobe', { dBase: 'under', runner: 'under', rClr: 5 }], ['wardrobe', { back: 'none' }]);
for (const [k, o] of variants) {
  const c = Object.assign(E.newCab(k), o), b = E.build(c, S), ov = overlaps(b);
  ok(!b.err.length, `${k} ${JSON.stringify(o)} errors: ${b.err.join(' | ')}`);
  ok(!ov.length, `${k} ${JSON.stringify(o)} overlaps: ${ov.join(', ')}`);
  ok(inside(b, c), `${k} ${JSON.stringify(o)} carcass part outside the box`);
  ok(b.parts.every(p => p.L > 0 && p.W > 0 && isFinite(p.L) && isFinite(p.W)), `${k} bad part size`);
}
// geometry checks on the wardrobe
{
  const c = E.newCab('wardrobe'), b = E.build(c, S), sec = b.meta.secs;
  ok(Math.abs(sec[0].w - sec[1].w) < 0.01 && Math.abs(sec[0].w * 2 + 18 - (1200 - 36)) < 0.01, 'wardrobe sections split equally');
  const z = sec[0].zones; ok(Math.abs(z[0].h - 380) < 0.01, 'drawer zone height kept');
  ok(Math.abs(z[0].h + 18 + z[1].h - (2100 - 100 - 36)) < 0.01, 'zones fill the inside height');
  const back = b.parts.find(p => p.name === 'Back'); ok(back.L === 1978 && back.W === 1178, 'back in groove size ' + back.L + 'x' + back.W);
  // overlay fronts tile the face: total front widths + gaps = W
  const doors = b.boxes.filter(x => x.name === 'Door'); const top = doors.reduce((a, d) => a + d.sx, 0);
  ok(Math.abs(top + 2 * 3 - 1200) < 0.01, 'two door fronts + gaps = cabinet width, got ' + top);
}
// fixed widths that do not add up -> error
{ const c = E.newCab('tv'); c.cols.forEach(s => s.w = 500); ok(E.build(c, S).err.length > 0, 'mismatched widths flagged'); }
// normalize survives junk JSON
{ const c = E.normalize({ W: '900', cols: [{ w: 'x', zones: [{ type: 'bad', n: -3 }] }] }); ok(c.W === 900 && c.cols[0].zones[0].type === 'open' && c.cols[0].zones[0].n === 0, 'normalize cleans input'); }
// whole project computes and nests without overlap
{
  const P = E.compute(S);
  ok(P.total > 0 && P.plans.length > 0, 'compute total');
  P.plans.forEach(p => p.n.sheets.forEach(sh => { const a = sh.parts; for (let i = 0; i < a.length; i++) { const q = a[i]; ok(q.x + q.w <= p.m.L - 2 * S.trim + 0.01 && q.y + q.h <= p.m.W - 2 * S.trim + 0.01, 'part inside sheet'); for (let j = i + 1; j < a.length; j++) { const r = a[j]; ok(!(q.x < r.x + r.w && r.x < q.x + q.w && q.y < r.y + r.h && r.y < q.y + q.h), 'sheet parts overlap'); } } }));
  console.log('sample project:', P.rows.length, 'cut rows,', P.plans.reduce((a, p) => a + p.n.sheets.length, 0), 'sheets, Rs.', Math.round(P.total));
}
// module snapping helper
{ const c = E.newCab('basedrw'); const f = E.zoneFront(c, S, 0, 1); ok(f && f.n === 1 && f.each > 100, 'zoneFront drawer'); }
// Phase 4 families: steel and upholstery build cleanly, nest, and prices add up
{
  const F = require('../js/families.js'), S2 = E.DEF();
  Object.keys(F.FPRE).forEach(k => { const c = F.newItem(k), b = E.build(c, S2); ok(!b.err.length, k + ' errors: ' + b.err.join('|')); ok(b.boxes.length > 0, k + ' has 3D'); S2.cabs.push(c); });
  const P2 = E.compute(S2);
  ok(P2.steel.plans.length >= 2 && P2.steel.plans.every(p => p.n.bars.every(bar => bar.left >= -0.01)), 'steel bars fit');
  ok(P2.fabric.plans.length === 1 && P2.fabric.plans[0].metres > 0, 'fabric metres');
  ok(Math.abs(P2.cabPrice.reduce((a, x) => a + x.total, 0) - P2.total) < 1, 'item prices add up to the total');
  const o = Object.assign(F.newItem('st_table'), { outdoor: true }); ok(E.build(o, S2).err.length > 0, 'outdoor steel warns without galvanising');
}
// paint: Rs. per sqft of painted face, per item; cushion work: Rs. per sqft of cushion face
{
  const F = require('../js/families.js'), S3 = E.DEF();
  S3.cabs = [E.newCab('wardrobe')];
  const base = E.compute(S3).total;
  const c = S3.cabs[0], b = E.build(c, S3);
  const fronts = b.parts.filter(p => p.k === 'f').reduce((a, p) => a + p.L * p.W * p.qty, 0) * 2 / E.SQFT;
  c.paint = 'pt2'; c.paintOn = 'fronts';
  ok(Math.abs(E.paintArea(c, b) - fronts) < 1e-6 && fronts > 10, 'fronts paint area ' + fronts.toFixed(1) + ' sqft');
  const P3 = E.compute(S3), k1 = (1 + S3.labour / 100) * (1 + S3.margin / 100);
  ok(Math.abs(P3.paint.cost - fronts * 2000) < 0.5, 'paint cost at 2000 per sqft');
  ok(Math.abs(P3.total - base - fronts * 2000 * k1) < 1, 'paint goes into the price with labour and margin');
  ok(Math.abs(P3.cabPrice.reduce((a, x) => a + x.total, 0) - P3.total) < 1, 'item prices add up with paint');
  c.paintOn = 'outside'; const o = E.paintArea(c, b); c.paintOn = 'all'; const al = E.paintArea(c, b);
  ok(o > fronts && al > o, 'outside and all paint more area');
  c.paint = 'none'; ok(E.paintArea(c, b) === 0 && E.compute(S3).paint.cost === 0, 'no paint, no cost');
  const sofa = F.newItem(Object.keys(F.FPRE).find(k => F.FPRE[k].type === 'sofa')); S3.cabs = [sofa];
  const P4 = E.compute(S3), sq = P4.foam.rows.reduce((a, r) => a + r.L * r.W * r.qty, 0) / E.SQFT;
  ok(P4.foam.rows.length && Math.abs(P4.foam.sqft - sq) < 1e-6, 'cushion sqft');
  ok(Math.abs(P4.foam.cost - P4.foam.rows.reduce((a, r) => a + r.sqft * S3.cushRates[r.d], 0)) < 0.01 && P4.foam.cost > 0, 'cushion cost by sqft rate');
}
// front gaps: between drawer fronts, at the top, at the sides and bottom
{
  const S5 = E.DEF(), c = E.newCab('basedrw'), b0 = E.build(c, S5);
  ok(c.gapDr === c.gap && c.gapTop === c.gap / 2 && c.gapBot === c.gap / 2 && c.gapL === c.gap / 2 && c.gapR === c.gap / 2, 'old items keep their gaps');
  const fr = b => b.boxes.filter(x => x.name === 'Drawer front' || x.name === 'Door');
  const top = b => Math.max(...fr(b).map(x => x.y + x.sy)), left = b => Math.min(...fr(b).map(x => x.x));
  c.gapTop = 6; const b1 = E.build(c, S5); ok(Math.abs(top(b0) - top(b1) - (6 - c.gap / 2)) < 0.01, 'top gap moves the top front down');
  c.gapL = 4; const b2 = E.build(c, S5); ok(Math.abs(left(b2) - 4) < 0.01, 'left gap from the carcass edge');
  const bot = b => Math.min(...fr(b).map(x => x.y)), right = b => Math.max(...fr(b).map(x => x.x + x.sx));
  c.gapR = 7; c.gapBot = 9; const b3 = E.build(c, S5), m3 = b3.meta; ok(Math.abs(right(b3) - (c.W - 7)) < 0.01 && Math.abs(bot(b3) - (m3.P + 9)) < 0.01, 'right and bottom gaps');
  const dz = c.cols[0].zones.findIndex(z => z.type === 'door'); c.cols[0].zones[dz].gT = 12; c.cols[0].zones[dz].gB = 5;
  const c2 = E.normalize(c), b4 = E.build(c2, S5), door = b4.boxes.filter(x => x.name === 'Door'), dr = b4.boxes.filter(x => x.name === 'Drawer front');
  const zn = b4.meta.secs[0].zones[dz]; ok(door.length && Math.abs(door[0].y - (zn.y0 - S5.mats.find(m => m.id === c2.carc).t * (dz === 0 ? 1 : 0.5) + 5)) < 0.01, 'zone bottom gap on the door');
  ok(door.length && Math.abs(door[0].y + door[0].sy - (zn.y0 + zn.h + S5.mats.find(m => m.id === c2.carc).t * (dz === b4.meta.secs[0].zones.length - 1 ? 1 : 0.5) - 12)) < 0.01, 'zone top gap on the door');
  c2.cols[0].zones[dz].gT = null; ok(E.normalize(c2).cols[0].zones[dz].gT === null, 'blank zone gap uses the item gap');
  const n = E.build(c, S5).boxes.filter(x => x.name === 'Drawer front').length;
  c.gapDr = 10; const d = E.build(c, S5).boxes.filter(x => x.name === 'Drawer front').sort((a, b) => a.y - b.y);
  if (n > 1) ok(Math.abs(d[1].y - (d[0].y + d[0].sy) - 10) < 0.01, 'gap between drawer fronts');
  else { const c2 = E.newCab('drawer'); c2.gapDr = 10; const d2 = E.build(c2, S5).boxes.filter(x => x.name === 'Drawer front').sort((a, b) => a.y - b.y); ok(d2.length > 1 && Math.abs(d2[1].y - (d2[0].y + d2[0].sy) - 10) < 0.01, 'gap between drawer fronts'); }
}
// top panel over the carcass with overhangs and set-backs; drawer box height
{
  const S6 = E.DEF(), c = E.newCab('basedrw'); c.top = 'rails'; c.ctop = true; c.ohF = 20; c.ohL = -10; c.ohR = 15; c.ohB = 0;
  const b = E.build(c, S6), tp = b.parts.find(p => p.name === 'Top panel'), bx = b.boxes.find(x => x.name === 'Top panel'), t = S6.mats.find(m => m.id === c.ctMat).t;
  ok(tp && tp.L === c.W + 5 && tp.W === c.D + 20, 'top panel size with overhangs ' + (tp && tp.L + 'x' + tp.W));
  ok(bx && Math.abs(bx.y + bx.sy - c.H) < 0.01 && bx.x === 10, 'top panel sits at the item height, set back on the left');
  ok(b.parts.some(p => p.name === 'Top rail') && !b.err.length, 'rails and top panel together');
  const sideH = b.parts.find(p => p.name === 'Side (left)').L, c0 = E.newCab('basedrw'); ok(Math.abs(E.build(c0, S6).parts.find(p => p.name === 'Side (left)').L - sideH - t) < 0.01, 'carcass lower by the top thickness');
  const d = E.newCab('drawer'); const auto = E.build(d, S6).meta.secs[0].zones.find(z => z.type === 'drawers').boxH;
  d.dbH = 90; ok(E.build(d, S6).meta.secs[0].zones.find(z => z.type === 'drawers').boxH === 90, 'item drawer box height');
  d.cols[0].zones.find(z => z.type === 'drawers').bh = 70; ok(E.build(d, S6).meta.secs[0].zones.find(z => z.type === 'drawers').boxH === 70, 'zone drawer box height wins');
  d.dbH = 0; d.cols[0].zones.find(z => z.type === 'drawers').bh = 5000; const bb = E.build(d, S6); ok(bb.err.some(e => /does not fit/.test(e)) && bb.meta.secs[0].zones.find(z => z.type === 'drawers').boxH < 5000 && auto > 60, 'too-high drawer box warns and is limited');
  const side = bb.parts.find(p => p.name === 'Drawer side'); ok(side && side.W <= bb.meta.secs[0].zones.find(z => z.type === 'drawers').boxH + 0.01, 'drawer side follows the box height');
}
console.log(fails ? `${fails} check(s) failed` : `All checks passed (${variants.length} variants)`);
process.exit(fails ? 1 : 0);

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
console.log(fails ? `${fails} check(s) failed` : `All checks passed (${variants.length} variants)`);
process.exit(fails ? 1 : 0);

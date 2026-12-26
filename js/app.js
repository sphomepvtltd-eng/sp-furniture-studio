/* SP Furniture Studio — user interface, state and 3D view. */
{
const E = window.SPE, V = window.SPV, FM = window.SPF, esc = V.esc, r1 = E.r1;
const $ = s => document.querySelector(s);
const lkr = n => 'Rs. ' + Math.round(n).toLocaleString('en-US');
const KEY = 'spfs1';

/* ---------- state ---------- */
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
const sane = s => s && Array.isArray(s.cabs) && Array.isArray(s.mats) && s.mats.length;
const fixState = s => {
  const d = E.DEF();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  s.cabs = s.cabs.map(E.normalize); s.hw = Object.assign({}, E.HWD, s.hw);
  return s;
};
S = sane(S) ? fixState(S) : Object.assign(E.DEF(), { cabs: [], sel: 0 });
if ((S.v || 1) < 4) { E.MATS().forEach(m => { if (!S.mats.some(x => x.id === m.id)) S.mats.push(m); }); }
if ((S.v || 1) < 3) { if (+S.kerf === 4) S.kerf = 3; S.cabs.forEach(c => { if (+c.rClr === 12.7) c.rClr = 13; }); S.v = 4; } /* SP Home: 3 mm panel saw blade, Häfele 14/16/18 inch runners, 13 mm clearance */
if (S.v < 4) S.v = 4;
if (S.v < 5) { S.tab = 'ai'; S.v = 5; }
if (S.v < 6) { S.room = S.room || { name: 'Kitchen', W: 3600, D: 3000, H: 2700, open: [{ wall: 'S', x: 300, w: 900, type: 'door' }] }; S.site = S.site || ''; S.view3d = 'item'; S.sub = {}; S.v = 6; }
let P = null, B = null; // project result, build of the selected cabinet
/* ---------- projects and rooms ---------- */
const PKEYS = ['quick', 'prop', 'chat', 'project', 'site', 'phone', 'notes', 'base', 'confirm', 'useLayout', 'quote', 'rooms', 'roomSel', 'cabs', 'sel', 'selSec', 'selZone', 'view3d'];
const LIBK = 'spfs_lib', PK = id => 'spfs_p_' + id;
const newRoom = name => ({ id: 'r' + E.uid(), name, W: 3600, D: 3000, H: 2700, open: [{ wall: 'S', x: 300, w: 900, type: 'door' }] });
function fixRooms(s) {
  if (!Array.isArray(s.rooms) || !s.rooms.length) { s.rooms = [Object.assign(newRoom('Room 1'), s.room && typeof s.room === 'object' ? s.room : {})]; s.rooms[0].id = s.rooms[0].id || 'r' + E.uid(); }
  delete s.room;
  if (!(s.roomSel >= 0 && s.roomSel < s.rooms.length)) s.roomSel = 0;
  const ids = s.rooms.map(r => r.id);
  s.cabs.forEach(c => { if (!ids.includes(c.room)) c.room = s.rooms[s.roomSel].id; });
  Object.defineProperty(s, 'room', { get() { return this.rooms[this.roomSel] || this.rooms[0]; }, configurable: true, enumerable: false });
}
if (S.v < 7) { fixRooms(S); S.v = 7; } else fixRooms(S);
let LIB = null;
try { LIB = JSON.parse(localStorage.getItem(LIBK)); } catch (e) { LIB = null; }
if (!LIB || !Array.isArray(LIB.list)) LIB = { cur: null, list: [] };
const projData = () => { const o = {}; PKEYS.forEach(k => { o[k] = S[k]; }); return o; };
const roomName = c => { const r = S.rooms.find(x => x.id === c.room); return r ? r.name : ''; };
function libEntry() {
  let e = LIB.list.find(x => x.id === LIB.cur);
  if (!e) { e = { id: E.uid() }; LIB.list.unshift(e); LIB.cur = e.id; }
  Object.assign(e, { quick: !!S.quick, name: S.project || 'Project', client: (S.quote || {}).client || '', site: S.site || '', n: S.cabs.reduce((a, c) => a + Math.max(1, c.qty | 0), 0), rooms: S.rooms.map(r => r.name), total: P ? Math.round(P.total) : (e.total || 0), upd: new Date().toLocaleDateString('en-CA') });
  return e;
}
const save = () => {
  try {
    S.cabs.forEach(c => { c.roomName = roomName(c); });
    const e = libEntry();
    localStorage.setItem(PK(e.id), JSON.stringify(projData()));
    localStorage.setItem(LIBK, JSON.stringify(LIB));
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (err) { /* storage unavailable */ }
};
function loadProject(id) {
  let d = null; try { d = JSON.parse(localStorage.getItem(PK(id))); } catch (e) { d = null; }
  if (!d || !Array.isArray(d.cabs)) return false;
  ['phone', 'notes', 'base', 'confirm', 'useLayout', 'quick', 'prop', 'chat'].forEach(k => { S[k] = null; }); // keys that older saved projects do not have
  const q0 = S.quote || {}; S.quote = { no: '', terms: q0.terms, vat: q0.vat, disc: '', addr: '', client: '' }; // a project saved with no quote must not keep the last one's client
  PKEYS.forEach(k => { if (k in d) S[k] = d[k]; });
  S.cabs = S.cabs.map(E.normalize); S.sel = Math.min(S.sel | 0, Math.max(0, S.cabs.length - 1)); S.selSec = 0; S.selZone = 0;
  fixRooms(S); LIB.cur = id; return true;
}
if (!LIB.list.length || !LIB.list.some(x => x.id === LIB.cur)) { LIB.cur = null; libEntry(); }
else if (LIB.cur) loadProject(LIB.cur);
const mat = id => S.mats.find(m => m.id === id) || S.mats[0];
const cab = () => S.cabs[S.sel];
const clampSel = () => {
  if (S.sel >= S.cabs.length) S.sel = S.cabs.length - 1; if (S.sel < 0) S.sel = 0;
  const c = cab(); if (!c || (c.kind && c.kind !== 'cabinet')) { S.selSec = 0; S.selZone = 0; return; }
  if (S.selSec >= c.cols.length) S.selSec = c.cols.length - 1; if (S.selSec < 0) S.selSec = 0;
  const z = c.cols[S.selSec].zones; if (S.selZone >= z.length) S.selZone = z.length - 1; if (S.selZone < 0) S.selZone = 0;
};

/* ---------- top bar, chips ---------- */
function renderKpis() {
  const n = S.cabs.reduce((a, c) => a + Math.max(1, c.qty | 0), 0), pc = P.rows.reduce((a, r) => a + r.qty, 0), sh = P.plans.reduce((a, p) => a + p.n.sheets.length, 0);
  $('#kpis').innerHTML = [[n, 'items'], [pc, 'parts'], [sh, 'sheets']].map(([v, l]) => `<div class="kpi minor"><b>${esc(v)}</b><span>${l}</span></div>`).join('') + `<div class="kpi price"><b>${esc(lkr(P.total))}</b><span>estimate</span></div>`;
}
function renderChips() {
  const h = S.cabs.map((c, i) => `<button class="chip${i === S.sel ? ' on' : ''}" data-i="${i}">${esc(c.name)}${(c.qty | 0) > 1 ? ' ×' + (c.qty | 0) : ''}</button>`).join('') || '<p class="note">No cabinets yet. Add one below.</p>';
  $('#chips').innerHTML = h; $('#chips2').innerHTML = h;
  ['#chips', '#chips2'].forEach(s => { const box = $(s), on = box.querySelector('.chip.on'); if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; });
}

/* ---------- layout editor ---------- */
const isCab = c => c && (!c.kind || c.kind === 'cabinet');
function renderLmap() { const c = cab(); $('#laywrap').hidden = !isCab(c); $('#lmap').innerHTML = isCab(c) && B ? V.layoutMap(c, B, S.selSec, S.selZone) : ''; }
function zoneNote() {
  const c = cab(); if (!isCab(c) || !B) return '';
  const gz = B.meta.secs[S.selSec] && B.meta.secs[S.selSec].zones[S.selZone]; if (!gz) return '';
  const f = E.zoneFront(c, S, S.selSec, S.selZone);
  return `Opening ${Math.round(gz.h)} mm${gz.auto ? ' (auto)' : ''}${f ? ` · front ${r1(f.each)} mm${f.n > 1 ? ' each' : ''}` : ''} · section width ${Math.round(B.meta.secs[S.selSec].w)} mm`;
}
function renderZed() {
  const c = cab(); if (!isCab(c)) { $('#zed').innerHTML = ''; return; }
  const s = c.cols[S.selSec], z = s.zones[S.selZone], nz = s.zones.length, ns = c.cols.length;
  const opt = (v, l) => `<option value="${v}"${z.type === v ? ' selected' : ''}>${l}</option>`;
  $('#zed').innerHTML = `<div class="zhead">Section ${S.selSec + 1} of ${ns} · zone ${S.selZone + 1} of ${nz} (zone 1 is the bottom)</div>
<div class="form">
<label>Zone type<select data-z="type">${opt('door', 'Doors')}${opt('drawers', 'Drawers')}${opt('open', 'Open shelves')}</select></label>
${z.type !== 'open' ? `<label>${z.type === 'drawers' ? 'Number of drawers' : 'Number of doors'}<input type="number" inputmode="numeric" min="1" max="${z.type === 'drawers' ? 8 : 2}" data-z="n" value="${Math.max(1, z.n)}"></label>` : ''}
${z.type === 'door' && Math.max(1, z.n) === 1 ? `<label>Door opens<select data-z="swing">${[['L', 'Hinged left'], ['R', 'Hinged right'], ['U', 'Lift up (flap)'], ['D', 'Drop down (flap)']].map(([v, l]) => `<option value="${v}"${(z.swing || 'L') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
${z.type !== 'open' ? `<details class="zgaps"${['gT', 'gB', 'gL', 'gR'].some(k => z[k] != null) ? ' open' : ''}><summary>Front gaps for this zone</summary><p class="note">Leave blank to use the item's gaps (Fronts and grips).</p><div class="form">${[['gT', 'Top'], ['gB', 'Bottom'], ['gL', 'Left'], ['gR', 'Right']].map(([k, l]) => `<label>${l} gap<input type="number" inputmode="decimal" step="any" min="0" data-z="${k}" placeholder="item" value="${z[k] == null ? '' : esc(z[k])}"></label>`).join('')}</div></details>` : ''}
${z.type === 'drawers' ? (() => { const mz = B && B.meta.secs[S.selSec] && B.meta.secs[S.selSec].zones[S.selZone]; return `<label>Drawer box height (0 = item setting)<input type="number" inputmode="numeric" min="0" data-z="bh" value="${+z.bh || 0}"></label>${mz && mz.boxH ? `<p class="note" style="grid-column:1/-1">Drawer boxes here are ${Math.round(mz.boxH)} mm high.</p>` : ''}`; })() : ''}
${z.type === 'door' && Math.max(1, z.n) === 2 ? `<p class="note" style="grid-column:1/-1">Pair: the left door is hinged left, the right door hinged right.</p>` : ''}
${z.type !== 'drawers' ? `<label>Adjustable shelves<input type="number" inputmode="numeric" min="0" max="12" data-z="s" value="${z.s}"></label>` : ''}
<label>Height (0 = auto)<input type="number" inputmode="decimal" min="0" step="any" data-z="h" value="${z.h}"></label>
${z.type !== 'drawers' ? `<label class="cb"><input type="checkbox" data-z="rail"${z.rail ? ' checked' : ''}> Hanging rail</label>` : ''}
</div>
<p class="note" id="znote">${zoneNote()}</p>
<div class="row"><button class="btn" data-act="zone-above">Add zone above</button><button class="btn" data-act="zone-del"${nz < 2 ? ' disabled' : ''}>Delete zone</button>${z.type !== 'open' && S.module > 0 ? `<button class="btn" data-act="snap">Snap front to ${S.module} mm</button>` : ''}</div>
<div class="form"><label>Section width (0 = auto)<input type="number" inputmode="decimal" min="0" step="any" data-sw value="${s.w}"></label></div>
<div class="row"><button class="btn" data-act="sec-add">Add section right</button><button class="btn" data-act="sec-del"${ns < 2 ? ' disabled' : ''}>Delete section</button></div>`;
}
function selectZone(si, zi) { S.selSec = si; S.selZone = zi; clampSel(); renderZed(); renderLmap(); highlight3d(); renderDraw(); save(); }

/* ---------- cabinet form ---------- */
const O = a => a.map(x => x.split('|'));
const F = [['#', 'Size'], ['name', 'Name', 'text'], ['qty', 'Quantity', 'n'], ['_split', '', 'split'], ['W', 'Width', 'n'], ['H', 'Height (incl. plinth)', 'n'], ['D', 'Depth', 'n'], ['outdoor', 'Outdoor use', 'cb'],
  ['#', 'Fronts and grips'], ['doorFit', 'Front fitting', 'sel', O(['overlay|Full overlay', 'inset|Inset (in the carcass)'])], ['gap', 'Gap between fronts (doors, sections, zones)', 'n'], ['gapDr', 'Gap between drawer fronts', 'n'], ['gapTop', 'Gap at the top', 'n'], ['gapBot', 'Gap at the bottom', 'n'], ['gapL', 'Gap at the left side', 'n'], ['gapR', 'Gap at the right side', 'n'],
  ['grip', 'Grip type', 'sel', Object.entries(E.GRIPS)], ['gripH', 'J-groove height', 'n'], ['gripD', 'Groove / bevel depth', 'n'], ['golaH', 'Gola channel height', 'n'], ['lip', 'Lip below carcass', 'n'],
  ['#', 'Plinth'], ['plinthType', 'Plinth type', 'sel', O(['board|Sides to floor, plinth board', 'legs|Adjustable legs + kick board', 'none|No plinth'])], ['plinth', 'Plinth height', 'n'], ['pSet', 'Plinth setback', 'n'],
  ['#', 'Back panel'], ['back', 'Back board', 'matn'], ['backFix', 'Back fixing', 'sel', O(['groove|In a groove', 'nail|Nailed on the back'])], ['gD', 'Groove depth', 'n'], ['gSet', 'Groove from back edge', 'n'], ['gClr', 'Groove play (added to back thickness)', 'n'],
  ['#', 'Carcass joinery'], ['joint', 'Carcass joint', 'sel', O(['confirmat|Confirmat screws', 'dowel|Dowels and glue', 'minifix|Minifix cam fittings'])], ['top', 'Top', 'sel', O(['full|Full top panel', 'rails|Two rails (under worktop)'])],
  ['#', 'Top panel over the carcass'], ['ctop', 'Add a top panel (worktop / cover top) over the carcass', 'cb'], ['ctMat', 'Top panel board', 'mat'], ['ohF', 'Front overhang (− = set back)', 'nn'], ['ohB', 'Back overhang (− = set back)', 'nn'], ['ohL', 'Left side overhang (− = set back)', 'nn'], ['ohR', 'Right side overhang (− = set back)', 'nn'], ['_ct', '', 'ctnote'],
  ['#', 'Drawer construction'], ['runner', 'Runner type', 'sel', O(['side|Side-mount ball bearing', 'under|Undermount'])], ['rClr', 'Runner clearance each side', 'n'], ['dBase', 'Drawer base', 'sel', O(['groove|In a groove', 'under|Nailed underneath'])], ['dbH', 'Drawer box height (0 = auto)', 'n'], ['bgD', 'Base groove depth', 'n'], ['bgUp', 'Base groove from bottom', 'n'],
  ['#', 'Boards'], ['carc', 'Carcass board', 'mat'], ['door', 'Door and front board', 'mat'],
  ['#', 'Paint finish'], ['paint', 'Paint', 'paint'], ['paintOn', 'Paint on', 'sel', Object.entries(E.PAINT_ON)], ['_pn', '', 'pnote']];
const formOpen = new Set();
const steelOpts = () => (S.steel || []).map(s => [s.id, s.name]);
const FS = () => [['#', 'Size'], ['name', 'Name', 'text'], ['qty', 'Quantity', 'n'], ['_split', '', 'split'], ['W', 'Width', 'n'], ['H', 'Height', 'n'], ['D', 'Depth', 'n'],
  ['#', 'Steel frame'], ['type', 'Frame type', 'sel', O(['table|Table base', 'rack|Shelf rack', 'bed|Bed frame', 'frame|Box frame'])], ['sec', 'Main section', 'sel', steelOpts()], ['sec2', 'Rail / slat section', 'sel', steelOpts()], ['levels', 'Shelf levels (rack)', 'n'], ['rails', 'Stretchers / slats / mid rails', 'n'],
  ['#', 'Top and finish'], ['topMat', 'Top board', 'matn'], ['finish', 'Finish', 'sel', O(['powder|Powder coat', 'galv|Galvanised + powder coat'])], ['feet', 'Feet', 'sel', O(['glide|Levelling glides', 'none|None'])], ['outdoor', 'Outdoor use', 'cb']];
const FU = [['#', 'Size'], ['name', 'Name', 'text'], ['qty', 'Quantity', 'n'], ['_split', '', 'split'], ['type', 'Type', 'sel', O(['sofa|Sofa', 'chair|Armchair', 'headboard|Headboard', 'bench|Bench'])], ['W', 'Width', 'n'], ['D', 'Depth', 'n'], ['H', 'Height', 'n'], ['n', 'Seats', 'n'],
  ['#', 'Seat'], ['seatH', 'Seat height', 'n'], ['foamT', 'Seat foam thickness', 'n'], ['dSeat', 'Seat foam density', 'n'], ['deck', 'Seat deck', 'sel', O(['ply|Ply deck', 'webbing|Webbing'])],
  ['#', 'Arms and back'], ['armW', 'Arm width', 'n'], ['armH', 'Arm height', 'n'], ['backT', 'Back depth', 'n'], ['backFoamT', 'Back foam thickness', 'n'], ['dBack', 'Back foam density', 'n'],
  ['#', 'Materials'], ['frameMat', 'Frame board', 'mat'], ['fabName', 'Fabric name', 'text'], ['fabW', 'Fabric roll width', 'n'], ['fabPrice', 'Fabric price per metre (Rs.)', 'n'], ['nap', 'Fabric has a pattern or nap (no turning)', 'cb'], ['outdoor', 'Outdoor use', 'cb']];
function renderForm() {
  const c = cab(); if (!c) { $('#form').innerHTML = ''; return; }
  const fields = c.kind === 'steel' ? FS() : c.kind === 'uph' ? FU : F;
  const mo = (v, none) => (none ? `<option value="none"${v === 'none' ? ' selected' : ''}>${c.kind === 'steel' ? 'No top' : 'No back'}</option>` : '') + S.mats.map(m => `<option value="${esc(m.id)}"${m.id === v ? ' selected' : ''}>${esc(m.name)} (${esc(m.t)} mm)</option>`).join('');
  let opened = false, first = true;
  const field = ([k, l, ty, o]) => ty === 'split' ? ((c.qty | 0) > 1 ? `<div class="wide splitrow"><p class="note">This design is made <b>${c.qty | 0}</b> times. To change only some of them, split them off first; the rest stay as they are.</p><button class="btn" data-split>Change only some of the ${c.qty | 0}</button></div>` : '') : ty === 'ctnote' ? `<p class="note wide pnote">The item height (${esc(c.H)} mm) includes the top panel. Overhang sticks out past the carcass; a minus number sets it back.</p>` : ty === 'nn' ? `<label>${l}<input data-k="${k}" type="number" inputmode="decimal" step="any" value="${esc(c[k])}"></label>` : ty === 'pnote' ? paintNote(c) : ty === 'paint' ? `<label>${l}<select data-k="${k}"><option value="none"${c.paint === 'none' ? ' selected' : ''}>No paint (board finish)</option>${(S.paints || []).map(p => `<option value="${esc(p.id)}"${p.id === c.paint ? ' selected' : ''}>${esc(p.name)} (Rs. ${esc(p.rate)})</option>`).join('')}</select></label>` : ty === 'cb' ? `<label class="cb"><input type="checkbox" data-k="${k}"${c[k] ? ' checked' : ''}> ${l}</label>` : `<label>${l}${ty === 'sel' ? `<select data-k="${k}">${o.map(([v, t]) => `<option value="${v}"${c[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ty === 'mat' || ty === 'matn' ? `<select data-k="${k}">${mo(c[k], ty === 'matn')}</select>` : `<input data-k="${k}" ${ty === 'n' ? 'type="number" inputmode="decimal" step="any" min="0"' : 'type="text"'} value="${esc(c[k])}">`}</label>`;
  let html = '';
  fields.forEach(f => { if (f[0] === '#') { if (opened) html += '</div></details>'; const open = formOpen.has(f[1]) || (first && !formOpen.size); html += `<details data-g="${esc(f[1])}"${open ? ' open' : ''}><summary>${f[1]}</summary><div class="grid">`; opened = true; first = false; } else html += field(f); });
  if (opened) html += '</div></details>';
  $('#form').innerHTML = html;
}
function paintNote(c) {
  if (!c || c.paint === 'none') return `<p class="note wide pnote">Choose a paint finish for painted items. The painted area is measured from the panels and priced per sqft (rates in Settings → Paint finishes).</p>`;
  const r = P && P.paint.rows.find(x => x.ci === S.sel);
  if (!r) return `<p class="note wide pnote">This paint finish is not in Settings any more. Choose another.</p>`;
  return `<p class="note wide pnote"><b>${r.sqft.toFixed(1)} sqft</b> painted × Rs. ${Math.round(r.rate).toLocaleString('en-US')} = <b>${lkr(r.cost)}</b>${(cab().qty | 0) > 1 ? ` for ${cab().qty | 0} items` : ''}. ${c.paintOn === 'fronts' ? 'Doors and drawer fronts, both faces.' : c.paintOn === 'outside' ? 'Fronts both faces, plus the outer face of the sides, top and plinth.' : 'Every board both faces, except the back and drawer bases.'}</p>`;
}
function renderErrs() { const e = P.errs.filter(x => x[0] === S.sel).map(x => x[1]); $('#errs').innerHTML = e.length ? `<div class="err">${e.map(esc).join('<br>')}</div>` : ''; }

/* ---------- other tabs ---------- */
const edgeTxt = r => [r.el ? r.el + 'L' : '', r.ew ? r.ew + 'W' : ''].filter(Boolean).join(' ') || '—';
// Phones: tables turn into cards. Each cell gets its column name as a label.
function labelTables(root) { root.querySelectorAll('table').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(th => th.textContent); t.classList.add('rt'); t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (td.colSpan === 1) td.dataset.l = h[i] || ''; })); }); }
function renderCut() {
  const st = P.steel.rows.length ? `<h2 class="h3" style="margin-top:18px">Steel</h2><div class="scroll"><table><thead><tr><th>Code</th><th>Item</th><th>Member</th><th>Section</th><th class="n">Length</th><th class="n">Qty</th><th>Ends</th></tr></thead><tbody>${P.steel.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td>${esc(((S.steel || []).find(s => s.id === r.sec) || {}).name || r.sec)}</td><td class="n">${r.len}</td><td class="n">${r.qty}</td><td>${esc(r.ends)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const fo = P.foam.rows.length ? `<h2 class="h3" style="margin-top:18px">Foam</h2><div class="scroll"><table><thead><tr><th>Code</th><th>Item</th><th>Piece</th><th class="n">L</th><th class="n">W</th><th class="n">T</th><th class="n">Density</th><th class="n">Qty</th><th class="n">Sqft</th><th class="n">Cost</th></tr></thead><tbody>${P.foam.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td class="n">${r.L}</td><td class="n">${r.W}</td><td class="n">${r.T}</td><td class="n">${r.d}</td><td class="n">${r.qty}</td><td class="n">${r.sqft.toFixed(1)}</td><td class="n">${lkr(r.cost)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const pa = P.paint.rows.length ? `<h2 class="h3" style="margin-top:18px">Paint</h2><div class="scroll"><table><thead><tr><th>Item</th><th>Finish</th><th>Painted</th><th class="n">Sqft</th><th class="n">Rate</th><th class="n">Cost</th></tr></thead><tbody>${P.paint.rows.map(r => `<tr><td>${esc(r.cab)}</td><td>${esc(r.finish)}</td><td>${esc(E.PAINT_ON[r.on] || '')}</td><td class="n">${r.sqft.toFixed(1)}</td><td class="n">${lkr(r.rate)}</td><td class="n">${lkr(r.cost)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const fa = P.fabric.rows.length ? `<h2 class="h3" style="margin-top:18px">Fabric panels (with 15 mm seams)</h2><div class="scroll"><table><thead><tr><th>Code</th><th>Item</th><th>Panel</th><th>Fabric</th><th class="n">L</th><th class="n">W</th><th class="n">Qty</th></tr></thead><tbody>${P.fabric.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td>${esc(r.fab)}</td><td class="n">${r.L}</td><td class="n">${r.W}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table></div>` : '';
  $('#cutlist').innerHTML = P.plans.map(p => `<h2 class="h3" style="margin-top:18px">${esc(p.m.name)}</h2><div class="scroll"><table><thead><tr><th>Code</th><th>Cabinet</th><th>Part</th><th class="n">Cut L</th><th class="n">Cut W</th><th class="n">Qty</th><th>Edge</th><th>Grain</th><th>Machining</th></tr></thead><tbody>${p.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.cab)}</td><td>${esc(r.name)}</td><td class="n">${r.cl}</td><td class="n">${r.cw}</td><td class="n">${r.qty}</td><td>${edgeTxt(r)}</td><td>${r.grain ? 'Fixed' : 'Free'}</td><td class="w">${esc(r.mc || '—')}</td></tr>`).join('')}</tbody></table></div><p class="note">Edge banding: ${p.edge.toFixed(1)} m</p>`).join('') + st + fo + fa + pa || '<p class="note">Add a cabinet to see parts.</p>';
  labelTables($('#cutlist'));
}
function renderDraw() {
  const c = cab(); if (!c || !B) { $('#drawings').innerHTML = ''; $('#steps').innerHTML = ''; $('#mach').innerHTML = ''; return; }
  $('#drawnote').textContent = `${c.name}: drawings come from the same model as the 3D and the cut list. Dimensions in mm. Hatched parts are cut by the section. The section runs through the selected section (${S.selSec + 1}).`;
  $('#drawings').innerHTML = isCab(c) ? V.drawings(c, B, S.selSec) : V.genericDrawings(c, B);
  $('#steps').innerHTML = B.steps.map(([h, t]) => `<li><b>${esc(h)}</b>${esc(t)}</li>`).join('');
  const rows = P.rows.filter(r => r.ci === S.sel);
  $('#drill').innerHTML = V.drillSheets(P, S, '', S.sel); labelTables($('#drill'));
  $('#mach').innerHTML = `<table><thead><tr><th>Code</th><th>Part</th><th class="n">Qty</th><th>Machining</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="n">${r.qty}</td><td class="w">${esc(r.mc || '—')}</td></tr>`).join('')}</tbody></table>`; labelTables($('#mach'));
}
function renderPlan() {
  $('#plannote').textContent = `${S.kerf} mm saw blade, ${S.trim} mm trimmed off each sheet edge. Labels are the part codes from the cut list. Red numbers are the cut order for the panel saw. Boards marked grain are not turned.`;
  $('#project').value = S.project || '';
  let n = 0;
  const offs = P.plans.flatMap(p => p.n.groups.flatMap(g => g.sheet.offcuts.filter(f => f.w >= 300 && f.h >= 200).map(f => ({ m: p.m.name, w: Math.max(f.w, f.h), h: Math.min(f.w, f.h), k: g.copies })))).sort((x, y) => y.w * y.h - x.w * x.h);
  const nItems = S.cabs.reduce((t, c) => t + Math.max(1, c.qty | 0), 0), usedRooms = S.rooms.filter(r => S.cabs.some(c => c.room === r.id));
  $('#offnote').innerHTML = `<b>Whole project cut together:</b> all ${nItems} item${nItems === 1 ? '' : 's'}${usedRooms.length > 1 ? ` in ${usedRooms.length} rooms (${usedRooms.map(r => esc(r.name)).join(', ')})` : ''} share the same sheets, so the offcut from one item is used for parts of the others. Offcuts are not carried to other projects.${offs.length ? `<br>Usable offcuts left at the end (keep them for this job's repairs and extras): ${offs.slice(0, 12).map(o => `${o.w}×${o.h}${o.k > 1 ? ' ×' + o.k : ''} ${esc(o.m)}`).join(' · ')}${offs.length > 12 ? ` and ${offs.length - 12} more` : ''}.` : ''}`;
  $('#plan').innerHTML = P.plans.map(p => {
    const m = p.m;
    const bad = p.n.bad.length ? `<div class="err">${p.n.bad.length} part(s) are bigger than a ${m.L}×${m.W} sheet: ${esc([...new Set(p.n.bad.map(b => b.code))].join(', '))}</div>` : '';
    return `<div class="card"><h2 class="h3">${esc(m.name)}</h2><p class="note">${p.n.sheets.length} sheet(s) of ${m.L}×${m.W} · ${Math.round(p.used * 100)}% of board used · ${(p.n.sheets.reduce((a, s) => a + s.cutLen, 0) / 1000).toFixed(1)} m of saw cuts</p>${bad}<div class="sheets">${p.n.groups.map(g => {
      const sh = g.sheet, u = sh.parts.reduce((a, q) => a + q.w * q.h, 0) / (m.L * m.W); n++;
      return `<div class="sheet"><p><b>Map ${n}</b>${g.copies > 1 ? ` · make ×${g.copies}` : ''} · ${Math.round(u * 100)}% used · ${sh.cuts.length} cuts</p>${V.sheetSVG(m, sh, +S.trim, true)}<details><summary>Cut sequence</summary>${V.cutTable(sh, m)}</details></div>`;
    }).join('')}</div></div>`;
  }).join('') + P.steel.plans.map(p => `<div class="card"><h2 class="h3">${esc(p.sec.name)}</h2><p class="note">${p.n.bars.length} bar(s) of ${p.sec.stock} mm · ${p.kg.toFixed(1)} kg · ${S.sKerf} mm saw${p.n.bad.length ? ` · ${p.n.bad.length} piece(s) longer than a bar` : ''}</p>${p.n.groups.map(g => `<p class="note"><b>Cut ×${g.copies}</b>${g.bar.left > 0 ? ` · offcut ${Math.round(g.bar.left)} mm` : ''}</p>${V.steelSVG(p, g)}`).join('')}</div>`).join('') + P.fabric.plans.map(p => `<div class="card"><h2 class="h3">${esc(p.name)}</h2><p class="note">Roll ${p.width} mm wide · <b>${p.metres} m</b> needed${p.bad.length ? ` · ${p.bad.length} panel(s) wider than the roll` : ''}</p>${V.fabricSVG(p)}</div>`).join('') || '<div class="card"><p class="note">Nothing to cut yet.</p></div>';
}
function renderQuoteForm() { const q = S.quote || {}; document.querySelectorAll('#qform [data-q]').forEach(el => { el.value = q[el.dataset.q] || ''; }); }
function costRows() {
  const r = [];
  P.plans.forEach(p => r.push([p.m.name, p.n.sheets.length + ' sheets', p.m.price, p.n.sheets.length * p.m.price]));
  P.plans.forEach(p => { if (p.edge > 0 && p.m.edge > 0) r.push(['Edge banding, ' + p.m.name, p.edge.toFixed(1) + ' m', p.m.edge, p.edge * p.m.edge]); });
  P.steel.plans.forEach(p => r.push([p.sec.name, p.n.bars.length + ' bars', +p.sec.price || 0, p.cost]));
  P.fabric.plans.forEach(p => r.push([p.name, p.metres + ' m', p.rows[0].price, p.cost]));
  const fd = {}; P.foam.rows.forEach(x => { const o = fd[x.d] = fd[x.d] || { sqft: 0, cost: 0, rate: x.rate }; o.sqft += x.sqft; o.cost += x.cost; });
  Object.keys(fd).forEach(d => r.push([`Cushion work, foam density ${d}`, fd[d].sqft.toFixed(1) + ' sqft', fd[d].rate, fd[d].cost]));
  P.paint.by.forEach(x => r.push(['Paint, ' + x.name, x.sqft.toFixed(1) + ' sqft', x.rate, x.cost]));
  for (const k in E.HWN) if (P.hw[k]) r.push([E.HWN[k], E.HWU[k] ? r1(P.hw[k]) + ' ' + E.HWU[k] : P.hw[k], +S.hw[k] || 0, P.hw[k] * (+S.hw[k] || 0)]);
  return r;
}
function renderCost() {
  $('#labour').value = S.labour; $('#margin').value = S.margin; const r = costRows();
  const t = [['Materials and hardware', P.matl], ['Labour ' + S.labour + '%', P.lab], ['Overhead and profit ' + S.margin + '%', P.mar]];
  $('#cost').innerHTML = `<table><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>${r.map(x => `<tr><td class="f">${esc(x[0])}</td><td class="n">${esc(x[1])}</td><td class="n">${lkr(x[2])}</td><td class="n">${lkr(x[3])}</td></tr>`).join('')}${t.map(x => `<tr><td colspan="3">${esc(x[0])}</td><td class="n">${lkr(x[1])}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Quoted price</td><td class="n">${lkr(P.total)}</td></tr></tbody></table>`; labelTables($('#cost'));
}
const MK = [['name', 'Name', 'text'], ['t', 'Thick (mm)', 'n'], ['L', 'Sheet L', 'n'], ['W', 'Sheet W', 'n'], ['price', 'Price / sheet', 'n'], ['edge', 'Edge Rs./m', 'n'], ['grain', 'Grain', 'cb'], ['col', 'Colour', 'color']];
function renderSet() {
  $('#mats').innerHTML = `<table><thead><tr>${MK.map(x => `<th>${x[1]}</th>`).join('')}</tr></thead><tbody>${S.mats.map((m, i) => `<tr>${MK.map(([k, , ty]) => `<td><input data-mi="${i}" data-k="${k}" aria-label="${k}" ${ty === 'cb' ? `type="checkbox"${m[k] ? ' checked' : ''}` : ty === 'color' ? `type="color" value="${esc(m[k])}" style="width:56px;padding:2px"` : ty === 'n' ? `type="number" step="any" value="${esc(m[k])}" style="width:110px"` : `type="text" value="${esc(m[k])}" style="width:210px"`}></td>`).join('')}</tr>`).join('')}</tbody></table>`; labelTables($('#mats'));
  const H = Object.keys(E.HWN).map(k => ['hw.' + k, E.HWN[k] + ' (Rs.)']).concat([['kerf', 'Saw kerf (mm)'], ['trim', 'Sheet edge trim (mm)'], ['edgeT', 'Edge band thickness (mm)'], ['module', 'Front height module (mm, 0 = off)'], ['cupD', 'Hinge cup hole saw (mm)'], ['cupEdge', 'Hinge cup centre from door edge (mm)']]);
  renderSteelSet();
  $('#hw').innerHTML = H.map(([k, l]) => { const v = k.startsWith('hw.') ? S.hw[k.slice(3)] : S[k]; return `<label>${l}<input type="number" step="any" data-s="${k}" value="${esc(v)}"></label>`; }).join('') + `<label>Runner lengths you stock (mm)<input type="text" data-st="runLens" value="${esc(S.runLens || '')}"></label>`;
}
const SK = [['name', 'Section', 'text'], ['shape', 'Shape', 'text'], ['w', 'W', 'n'], ['h', 'H', 'n'], ['t', 'Wall', 'n'], ['stock', 'Bar length', 'n'], ['price', 'Price / bar', 'n']];
function renderSteelSet() {
  $('#steelset').innerHTML = `<table><thead><tr>${SK.map(x => `<th>${x[1]}</th>`).join('')}</tr></thead><tbody>${(S.steel || []).map((s, i) => `<tr>${SK.map(([k, , ty]) => `<td><input data-si="${i}" data-k="${k}" aria-label="${k}" type="${ty === 'n' ? 'number' : 'text'}" step="any" value="${esc(s[k])}" style="width:${ty === 'n' ? 90 : k === 'name' ? 200 : 80}px"></td>`).join('')}</tr>`).join('')}</tbody></table>`; labelTables($('#steelset'));
  $('#paintset').innerHTML = (S.paints || []).map((p, i) => `<div class="prow"><label>Paint finish<input data-pi="${i}" data-k="name" type="text" value="${esc(p.name)}"></label><label>Rs. per sqft<input data-pi="${i}" data-k="rate" type="number" inputmode="decimal" step="any" value="${esc(p.rate)}"></label><button class="btn sm" data-pdel="${i}">Remove</button></div>`).join('') || '<p class="note">No paint finishes yet.</p>';
  $('#cushset').innerHTML = Object.keys(S.cushRates || {}).map(d => `<label>Foam density ${esc(d)} (Rs. per sqft)<input type="number" inputmode="decimal" data-cd="${esc(d)}" value="${esc(S.cushRates[d])}"></label>`).join('');
  $('#foamset').innerHTML = `<label>Steel saw kerf (mm)<input type="number" data-fd="kerf" value="${esc(S.sKerf)}"></label>`;
}
const GROUPS = { home: ['plist'], job: ['client', 'proj', 'design', 'room', 'confirm', 'boq'], ai: ['ai'], output: ['out', 'draw', 'cut', 'plan', 'cost'], more: ['set'] };
/* The job, step by step: client → items → design → layout → confirm → output */
const STEPS = ['proj', 'room', 'confirm', 'out']; // client details and design open from Items
const areasOn = () => S.rooms.length > 1 || layoutOn();
/* the room layout is optional: on when chosen, or for older projects that already placed items */
function layoutOn() { return S.useLayout === true || (S.useLayout == null && S.cabs.some(c => c.pos)); }
function steps() { return layoutOn() ? STEPS : STEPS.filter(t => t !== 'room'); }
const STEPN = { client: 'Client', proj: 'Items', design: 'Design', room: 'Layout', confirm: 'Confirm', out: 'Send' };
const TABN = { out: 'Outputs', plist: 'Projects', proj: 'Items', room: 'Room plan', boq: 'Client BOQ', draw: 'Drawings', cut: 'Cut list', plan: 'Cutting plan', cost: 'Cost & quotation', set: 'Settings' };
const groupOf = t => Object.keys(GROUPS).find(g => GROUPS[g].includes(t)) || 'home';
function renderChatGo() { const j = isJob() || (S.quick && S.cabs.length); $('#chatjob').hidden = !j; if (j) $('#chatjob').textContent = `Chat about ${S.quick ? S.project : jobLabel()}`; }
$('#chatnew').addEventListener('click', () => { if (S.cabs.length || isJob()) { newProject({ name: 'New idea' }); S.quick = true; save(); } openChat(); });
$('#chatjob').addEventListener('click', () => openChat());
function renderAiCur() {
  renderChatGo();
  const job = isJob(); let m = $('#aimode').value; const c = cab();
  if (m === 'job' && !job) m = $('#aimode').value = 'new';
  if (m === 'edit' && !c) m = $('#aimode').value = job ? 'job' : 'new';
  $('#aijobpill').hidden = !job; $('#aijobpill').textContent = job ? 'Add to ' + ((S.quote || {}).client || S.project || 'job') : 'Add to job';
  $('#aimodes [data-mode="edit"]').hidden = !c; $('#aimodes [data-mode="ask"]').hidden = !S.cabs.length;
  if (m === 'ask' && !S.cabs.length) m = $('#aimode').value = 'new';
  document.querySelectorAll('#aimodes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#aicur').innerHTML = m === 'edit' && c ? `Changes the selected item: <b>${esc(c.name)}</b> (${esc(c.W)} × ${esc(c.H)} × ${esc(c.D)} mm)` : m === 'ask' ? `Ask anything about <b>${esc(S.quick ? S.project : jobLabel())}</b> (${S.cabs.length} item${S.cabs.length === 1 ? '' : 's'}): why a price is what it is, what to check, or a change to make. The AI sees every item and its price.` : m === 'job' ? `Adds the design to the job <b>${esc(jobLabel())}</b>.` : 'Makes a new design. Save it as a quick idea, and send it to a job later if you need to.';
  renderIdeas();
}
function renderTabs() {
  const g = groupOf(S.tab);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  const cur = ['boq', 'client', 'design'].includes(S.tab) ? 'proj' : S.tab;
  $('#subnav').classList.toggle('stepper', g === 'job');
  $('#quickbar').hidden = !(S.quick && (g === 'job' || g === 'output'));
  $('#subnav').innerHTML = g === 'job' ? steps().map((t, n) => { const d = stepDone(t), w = t === 'confirm' && changedSince(); return `<button data-t="${t}" class="st${t === cur ? ' on' : ''}${d ? ' done' : ''}${w ? ' warn' : ''}" aria-current="${t === cur ? 'step' : 'false'}"><i>${d ? '✓' : w ? '!' : n + 1}</i><span>${STEPN[t]}</span></button>`; }).join('')
    : GROUPS[g].length > 1 ? GROUPS[g].map(t => `<button data-t="${t}" class="${t === S.tab ? 'on' : ''}" role="tab" aria-selected="${t === S.tab}">${TABN[t]}</button>`).join('') : '';
  if (!document.getElementById('t-' + S.tab)) return go(startTab());
  if (S.tab === 'room' && !layoutOn()) { S.useLayout = true; save(); setTimeout(() => toast('Room layout is on for this project'), 50); }
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 't-' + S.tab));
  $('#kpis').hidden = ['ai', 'plist', 'set'].includes(S.tab); $('#goai').hidden = true;
  $('#fabai').hidden = true;
  const sb = $('#subnav .on'); if (sb) sb.scrollIntoView({ block: 'nearest', inline: 'center' });
  renderAiCur();
  if (S.tab === 'design') { if (need3d && R) { need3d = false; scene3d(); } setTimeout(fit3d, 0); }
  renderHeavy();
  if (S.tab === 'proj') renderProj();
  if (S.tab === 'plist') renderPlist();
  if (S.tab === 'room') renderRoom();
  if (S.tab === 'client') renderClient();
  if (S.tab === 'confirm') renderConfirm();
  if (S.tab === 'out') renderOut();
  if (S.tab === 'design') renderIdeas();
  renderScanRef();
  renderNext();
}

function refresh() {
  clampSel(); const c = cab(); B = c ? E.build(c, S) : null; S.cabs.forEach(c => { c.roomName = roomName(c); }); P = E.compute(S);
  if (S.tab === 'proj') renderProj();
  if (S.tab === 'plist') renderPlist(); if (S.tab === 'room') renderRoom();
  renderKpis(); renderErrs(); renderLmap(); const zn = $('#znote'); if (zn) zn.textContent = zoneNote();
  stale = new Set(Object.keys(HEAVY)); renderHeavy();
  if (S.tab === 'design') { scene3d(); need3d = false; } else need3d = true;
  ensureBase(); if (S.tab === 'confirm') renderConfirm(); if (S.tab === 'out') renderOut();
  renderNext();
  save();
}
/* heavy views (cut list, sheet maps, drawings, costs) are drawn only when their tab is open, so typing stays quick on phones */
const HEAVY = { cut: () => renderCut(), plan: () => renderPlan(), cost: () => renderCost(), draw: () => renderDraw() };
let stale = new Set(Object.keys(HEAVY)), need3d = true, rsT = 0;
function renderHeavy() { const f = HEAVY[S.tab]; if (f && stale.has(S.tab)) { stale.delete(S.tab); f(); } }
const refreshSoon = () => { clearTimeout(rsT); rsT = setTimeout(refresh, 140); };
function full() {
  if (!P) P = E.compute(S);
  S.cabs.forEach(c => { if (!S.rooms.some(r => r.id === c.room)) c.room = S.room.id; });
  clampSel(); renderChips(); renderForm(); renderSet(); renderTabs(); renderQuoteForm();
  if (!S.doorView) S.doorView = S.doors3d === false ? 'hidden' : 'closed';
  $('#vdoors').textContent = DV[S.doorView]; $('#vroom').textContent = S.view3d === 'room' ? 'Item' : 'Room';
  refresh(); renderZed();
}

/* ---------- 3D ---------- */
let R = null, lastSel = -1;
function init3d() {
  const el = $('#v3d'), cv = $('#cv');
  if (!window.THREE) { el.insertAdjacentHTML('beforeend', '<p class="note" style="position:absolute;inset:16px">The 3D view could not load. The layout editor, drawings, cut list and cost still work.</p>'); return; }
  let ren; try { ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { el.insertAdjacentHTML('beforeend', '<p class="note" style="position:absolute;inset:16px">This device cannot show 3D. Everything else works.</p>'); return; }
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 10, 60000);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 0.9)); const dl = new THREE.DirectionalLight(0xffffff, 0.55); dl.position.set(1, 2, 1.6); sc.add(dl);
  const grp = new THREE.Group(); sc.add(grp);
  R = { ren, sc, cam, grp, th: -0.55, ph: 0.3, dist: 3000, tgt: new THREE.Vector3(), ray: new THREE.Raycaster() };
  const pts = new Map(); let pd = 0, down = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) down = { x: e.clientX, y: e.clientY }; else down = null; });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId);
    if (pts.size === 1) { R.th -= (e.clientX - p.x) * 0.01; R.ph = Math.max(-0.2, Math.min(1.45, R.ph + (e.clientY - p.y) * 0.01)); }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (pd && dd) R.dist *= pd / dd; pd = dd; }
    draw3d();
  });
  const up = e => {
    if (down && pts.size === 1 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) pick(e);
    pts.delete(e.pointerId); pd = 0; if (!pts.size) down = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pd = 0; down = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); R.dist *= e.deltaY > 0 ? 1.1 : 0.9; draw3d(); }, { passive: false });
  const ro = new ResizeObserver(fit3d); ro.observe(el);
}
function pick(e) {
  const r = $('#cv').getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  R.ray.setFromCamera(v, R.cam);
  const hit = R.ray.intersectObjects(R.grp.children, true).find(h => h.object.isMesh && h.object.userData.sec != null && (h.object.userData.sec >= 0 || h.object.userData.item != null));
  if (!hit) return;
  const it = hit.object.userData.item;
  if (S.view3d === 'room' && it != null && it !== S.sel) { S.sel = it; S.selSec = 0; S.selZone = 0; renderChips(); renderForm(); refresh(); renderZed(); return; }
  selectZone(hit.object.userData.sec, hit.object.userData.zone);
}
function addBoxes(g, b, item) {
  const lineM = new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: .45 }), dv = S.doorView || 'closed';
  b.boxes.forEach(x => {
    if (x.kind === 'f' && dv === 'hidden') return;
    const geo = new THREE.BoxGeometry(Math.max(x.sx, 1), Math.max(x.sy, 1), Math.max(x.sz, 1));
    const me = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: x.col })); me.userData = { sec: x.sec, zone: x.zone, item };
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineM), cx = x.x + x.sx / 2, cy = x.y + x.sy / 2, cz = x.z + x.sz / 2;
    if (dv === 'open' && x.open && x.open.axis) { const pv = new THREE.Group(); pv.position.set(x.open.axis === 'y' ? x.open.px : cx, x.open.axis === 'x' ? x.open.py : cy, x.open.pz); me.position.set(cx - pv.position.x, cy - pv.position.y, cz - pv.position.z); ed.position.copy(me.position); pv.rotation[x.open.axis] = x.open.ang; pv.add(me); pv.add(ed); g.add(pv); return; }
    const dz = dv === 'open' && x.open && x.open.slide ? x.open.slide : 0;
    me.position.set(cx, cy, cz + dz); ed.position.copy(me.position); g.add(me); g.add(ed);
  });
}
function sceneRoom() {
  ensurePos();
  const g = R.grp, rm = S.room, W = +rm.W, D = +rm.D, H = +rm.H || 2700;
  const flr = new THREE.Mesh(new THREE.BoxGeometry(W, 10, D), new THREE.MeshLambertMaterial({ color: 0x3b4a40 })); flr.position.set(W / 2, -5, D / 2); g.add(flr);
  const wallM = new THREE.MeshLambertMaterial({ color: 0xd9d6cc, transparent: true, opacity: .55 });
  [[W / 2, -50, W + 200, 100], [-50, D / 2, 100, D]].forEach(([x, z, sx, sz]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, H, sz), wallM); m.position.set(x, H / 2, z); g.add(m); });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(100, H, D), wallM); m.position.set(W + 50, H / 2, D / 2); g.add(m); }
  (rm.open || []).forEach(op => { if (op.wall === 'S') return; const w = +op.w || 900, h = op.type === 'window' ? 1200 : 2100, y = op.type === 'window' ? 900 : 0, m = new THREE.Mesh(new THREE.BoxGeometry(op.wall === 'N' ? w : 110, h, op.wall === 'N' ? 110 : w), new THREE.MeshLambertMaterial({ color: op.type === 'window' ? 0x7fb3e0 : 0x8a6d3b })); m.position.set(op.wall === 'N' ? +op.x + w / 2 : op.wall === 'W' ? -50 : W + 50, y + h / 2, op.wall === 'N' ? -50 : +op.x + w / 2); g.add(m); });
  S.cabs.forEach((c, i) => {
    if (!c.pos || c.room !== rm.id) return;
    const b = i === S.sel && B ? B : E.build(c, S), outer = new THREE.Group(), inner = new THREE.Group();
    outer.position.set(c.pos.x, +c.elev || 0, c.pos.y); outer.rotation.y = -(c.pos.r || 0) * Math.PI / 180;
    inner.position.set(-(+c.W) / 2, 0, -(+c.D) / 2); addBoxes(inner, b, i); outer.add(inner); g.add(outer);
  });
  R.tgt.set(W / 2, 600, D / 2); if (lastSel !== 'room') { R.dist = Math.max(W, D) * 2.7; R.th = -0.35; R.ph = 0.72; lastSel = 'room'; }
  highlight3d();
}
function fit3d() { if (!R) return; const el = $('#v3d'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; R.ren.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); draw3d(); }
function draw3d() { if (!R) return; const { cam, ren, sc, tgt } = R; cam.position.set(tgt.x + R.dist * Math.cos(R.ph) * Math.sin(R.th), tgt.y + R.dist * Math.sin(R.ph), tgt.z + R.dist * Math.cos(R.ph) * Math.cos(R.th)); cam.lookAt(tgt); ren.render(sc, cam); }
function highlight3d() {
  if (!R) return;
  R.grp.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setHex(o.userData.sec === S.selSec && o.userData.zone === S.selZone && (!o.userData.item || o.userData.item === S.sel) ? 0x3a2a10 : 0x000000); });
  draw3d();
}
function scene3d() {
  if (!R) return; const g = R.grp;
  g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); while (g.children.length) g.remove(g.children[0]);
  const c = cab(); if (!c || !B) { draw3d(); return; }
  if (S.view3d === 'room') { sceneRoom(); return; }
  const lineM = new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: .5 });
  B.boxes.forEach(x => {
    const dv = S.doorView || 'closed';
    if (x.kind === 'f' && dv === 'hidden') return;
    const geo = new THREE.BoxGeometry(Math.max(x.sx, 1), Math.max(x.sy, 1), Math.max(x.sz, 1));
    const me = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: x.col })); me.userData = { sec: x.sec, zone: x.zone };
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineM);
    const cx = x.x + x.sx / 2, cy = x.y + x.sy / 2, cz = x.z + x.sz / 2;
    if (dv === 'open' && x.open && x.open.axis) {
      const pv = new THREE.Group(); pv.position.set(x.open.axis === 'y' ? x.open.px : cx, x.open.axis === 'x' ? x.open.py : cy, x.open.pz);
      me.position.set(cx - pv.position.x, cy - pv.position.y, cz - pv.position.z); ed.position.copy(me.position);
      pv.rotation[x.open.axis] = x.open.ang; pv.add(me); pv.add(ed); g.add(pv); return;
    }
    const dz = dv === 'open' && x.open && x.open.slide ? x.open.slide : 0;
    me.position.set(cx, cy, cz + dz); ed.position.copy(me.position); g.add(me); g.add(ed);
  });
  R.tgt.set(c.W / 2, c.H / 2, c.D / 2);
  if (lastSel !== S.sel) { R.dist = Math.max(+c.W, +c.H, +c.D) * 2.6; R.th = -0.55; R.ph = 0.3; lastSel = S.sel; }
  highlight3d();
}

/* ---------- events ---------- */
$('#preset').innerHTML = `<optgroup label="Cabinets">${Object.entries(E.PRESET_NAMES).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup><optgroup label="Steel frames">${Object.entries(FM.FPRE_NAMES).filter(([k]) => k.startsWith('st_')).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup><optgroup label="Upholstery">${Object.entries(FM.FPRE_NAMES).filter(([k]) => k.startsWith('up_')).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup>`;
function go(t) {
  if (S.tab === 'design' && t !== 'design' && pending()) { askPending(() => go(t)); return; }
  S.tab = t; S.sub = S.sub || {}; S.sub[groupOf(t)] = t; renderTabs(); save(); window.scrollTo(0, 0);
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g; S.sub = S.sub || {}; const t = S.sub[g]; go(g === 'job' ? (GROUPS.job.includes(t) && t !== 'design' && (t !== 'room' || layoutOn()) ? t : 'proj') : GROUPS[g].includes(t) ? t : GROUPS[g][0]); });
$('#subnav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.t); });
$('#v3dai').addEventListener('click', () => openChat());
$('#fabai').addEventListener('click', () => openChat());
$('#aimodes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#aimode').value = b.dataset.mode; renderAiCur(); });
$('#qex').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const q = $('#qcmd'); q.value = q.value ? q.value + ', ' + b.textContent : b.textContent; q.focus(); });
$('#form').addEventListener('toggle', e => { const d = e.target; if (d.tagName !== 'DETAILS' || !d.dataset.g) return; if (d.open) formOpen.add(d.dataset.g); else formOpen.delete(d.dataset.g); }, true);
const pickCab = e => { const b = e.target.closest('.chip'); if (!b) return; if (pending() && +b.dataset.i !== S.sel) { askPending(() => pickCab(e)); return; } S.sel = +b.dataset.i; S.selSec = 0; S.selZone = 0; renderChips(); renderForm(); refresh(); renderZed(); renderAiCur(); };
$('#chips').addEventListener('click', pickCab); $('#chips2').addEventListener('click', pickCab);
$('#lmap').addEventListener('click', e => { const z = e.target.closest('.zone'); if (z) selectZone(+z.dataset.sec, +z.dataset.zone); });
$('#lmap').addEventListener('keydown', e => { const z = e.target.closest('.zone'); if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectZone(+z.dataset.sec, +z.dataset.zone); } });
$('#zed').addEventListener('input', e => {
  const c = cab(); if (!c) return; const s = c.cols[S.selSec], z = s.zones[S.selZone], k = e.target.dataset.z;
  if (k) {
    if (k === 'type') { z.type = e.target.value; z.n = z.type === 'drawers' ? 2 : z.type === 'door' ? ((B && B.meta.secs[S.selSec].w > 600) ? 2 : 1) : 0; if (z.type === 'drawers') { z.s = 0; z.rail = false; } refresh(); renderZed(); return; }
    z[k] = e.target.type === 'checkbox' ? e.target.checked : k === 'swing' ? e.target.value : /^g[TBLR]$/.test(k) ? (e.target.value === '' ? null : Math.max(0, +e.target.value || 0)) : Math.max(0, +e.target.value || 0);
    if (k === 'n' || k === 'swing') { refresh(); renderZed(); return; }
    if (k === 'n' && z.type === 'door') z.n = Math.min(2, Math.max(1, z.n));
    refresh(); return;
  }
  if (e.target.hasAttribute('data-sw')) { s.w = Math.max(0, +e.target.value || 0); refresh(); }
});
$('#zed').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const c = cab(); if (!c) return;
  const s = c.cols[S.selSec], act = b.dataset.act;
  if (act === 'zone-above') { s.zones.splice(S.selZone + 1, 0, E.Z('open', 0, 1, 0)); S.selZone++; }
  if (act === 'zone-del' && s.zones.length > 1) { s.zones.splice(S.selZone, 1); S.selZone = Math.max(0, S.selZone - 1); }
  if (act === 'sec-add') { c.cols.splice(S.selSec + 1, 0, { w: 0, zones: [E.Z('door', 1, 2, 0)] }); S.selSec++; S.selZone = 0; }
  if (act === 'sec-del' && c.cols.length > 1) { c.cols.splice(S.selSec, 1); S.selSec = Math.max(0, S.selSec - 1); S.selZone = 0; }
  if (act === 'snap') {
    const f = E.zoneFront(c, S, S.selSec, S.selZone), z = s.zones[S.selZone], m = +S.module;
    if (f && m > 0) { const nom = f.each + (+c.gap || 0), target = Math.max(m, Math.round(nom / m) * m); z.h = r1(f.h + (target - nom) * f.n); }
  }
  refresh(); renderZed();
});
$('#form').addEventListener('change', e => { if (e.target.dataset.k === 'qty') renderForm(); });
/* qty above 1: split some off to change only those; the rest keep the design */
$('#form').addEventListener('click', e => {
  if (!e.target.closest('[data-split]')) return; const c = cab(), q = c.qty | 0; if (q < 2) return;
  const split = n => {
    const d = Object.assign(E.clone(c), { id: E.uid(), qty: n, name: `${c.name} (${n} changed)`.slice(0, 80), pos: null, elev: 0 });
    c.qty = q - n; S.cabs.splice(S.sel + 1, 0, d); S.sel += 1; S.selSec = 0; S.selZone = 0; lastSel = -1; full();
    toast(`Now changing ${n} of them. The other ${q - n} stay as they were.`);
  };
  const opts = Array.from({ length: Math.min(q - 1, 5) }, (_, i) => ({ label: String(i + 1), pri: i === 0, go: () => split(i + 1) }));
  ask(`${c.name}: change only some`, `How many of the ${q} should be different? They become a separate item you can change; the other ones keep this design.`, opts.concat([{ label: 'Cancel' }]));
});
$('#form').addEventListener('input', e => {
  const k = e.target.dataset.k, c = cab(); if (!k || !c) return;
  c[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? (+e.target.value || 0) : e.target.value;
  if (k === 'runner') { c.rClr = c.runner === 'under' ? 5 : 13; renderForm(); }
  if (k === 'doorFit') { c.gap = c.doorFit === 'inset' ? 2 : 3; c.gapDr = c.gap; c.gapTop = c.gapBot = c.gapL = c.gapR = c.doorFit === 'inset' ? 2 : 1.5; renderForm(); }
  if (k === 'name' || k === 'qty') renderChips();
  if (e.target.type === 'number' || e.target.type === 'text') refreshSoon(); else refresh();
  if (k === 'paint' || k === 'paintOn' || k === 'qty' || k === 'W' || k === 'H' || k === 'D') setTimeout(() => { const n = $("#form .pnote"); if (n && cab()) n.outerHTML = paintNote(cab()); }, k === 'paint' || k === 'paintOn' ? 0 : 450);
});
$('#add').addEventListener('click', () => { const k = $('#preset').value; S.cabs.push(Object.assign(FM.FPRE[k] ? FM.newItem(k) : E.newCab(k), { room: S.room.id })); S.sel = S.cabs.length - 1; S.selSec = 0; S.selZone = 0; full(); });
$('#dup').addEventListener('click', () => { const c = cab(); if (!c) return; S.cabs.splice(S.sel + 1, 0, Object.assign(E.clone(c), { id: E.uid(), name: c.name + ' copy' })); S.sel++; full(); });
$('#del').addEventListener('click', () => { if (!S.cabs.length) return; S.cabs.splice(S.sel, 1); S.sel = Math.max(0, S.sel - 1); lastSel = -1; full(); });
$('#zin').addEventListener('click', () => { if (R) { R.dist *= 0.85; draw3d(); } });
$('#zout').addEventListener('click', () => { if (R) { R.dist *= 1.18; draw3d(); } });
$('#vfront').addEventListener('click', () => { if (R) { R.th = 0; R.ph = 0.05; draw3d(); } });
const DV = { closed: 'Doors: closed', open: 'Doors: open', hidden: 'Doors: hidden' }, DVN = { closed: 'open', open: 'hidden', hidden: 'closed' };
$('#vroom').addEventListener('click', () => { S.view3d = S.view3d === 'room' ? 'item' : 'room'; lastSel = -1; $('#vroom').textContent = S.view3d === 'room' ? 'Item' : 'Room'; scene3d(); save(); });
$('#vdoors').addEventListener('click', e => { S.doorView = DVN[S.doorView || 'closed']; e.target.textContent = DV[S.doorView]; scene3d(); save(); });
$('#labour').addEventListener('input', e => { S.labour = +e.target.value || 0; refreshSoon(); });
$('#margin').addEventListener('input', e => { S.margin = +e.target.value || 0; refreshSoon(); });
$('#mats').addEventListener('input', e => {
  const i = e.target.dataset.mi, k = e.target.dataset.k; if (i == null) return; const m = S.mats[+i];
  m[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? (+e.target.value || 0) : e.target.value;
  if (k === 'name' || k === 't') renderForm(); refresh();
});
$('#mats').addEventListener('change', e => { if (e.target.type === 'checkbox') { S.mats[+e.target.dataset.mi].grain = e.target.checked; refresh(); } });
$('#steelset').addEventListener('input', e => { const i = e.target.dataset.si, k = e.target.dataset.k; if (i == null) return; S.steel[+i][k] = e.target.type === 'number' ? (+e.target.value || 0) : e.target.value; if (k === 'name') renderForm(); refresh(); });
$('#addsteel').addEventListener('click', () => { S.steel.push({ id: 's' + E.uid(), name: 'New section 30×30×1.5', shape: 'box', w: 30, h: 30, t: 1.5, stock: 6000, price: 4000 }); renderSet(); renderForm(); });
$('#foamset').addEventListener('input', e => { const d = e.target.dataset.fd; if (d === 'kerf') { S.sKerf = +e.target.value || 0; refresh(); } });
$('#cushset').addEventListener('input', e => { const d = e.target.dataset.cd; if (!d) return; S.cushRates[d] = +e.target.value || 0; refresh(); });
$('#paintset').addEventListener('input', e => { const i = e.target.dataset.pi, k = e.target.dataset.k; if (i == null) return; S.paints[+i][k] = k === 'rate' ? (+e.target.value || 0) : e.target.value; refresh(); if (k === 'name') renderForm(); });
$('#paintset').addEventListener('click', e => {
  const b = e.target.closest('[data-pdel]'); if (!b) return; const p = S.paints[+b.dataset.pdel], used = S.cabs.filter(c => c.paint === p.id).length;
  if (used && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = `Used by ${used} item${used === 1 ? '' : 's'}. Tap again`; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 3000); return; }
  S.cabs.forEach(c => { if (c.paint === p.id) c.paint = 'none'; }); S.paints.splice(+b.dataset.pdel, 1); renderSet(); renderForm(); refresh();
});
$('#addpaint').addEventListener('click', () => { S.paints.push({ id: 'pt' + E.uid(), name: 'New paint finish', rate: 1500 }); renderSet(); renderForm(); refresh(); });
$('#addmat').addEventListener('click', () => { S.mats.push({ id: 'm' + E.uid(), name: 'New board 18', t: 18, L: 2440, W: 1220, price: 15000, edge: 50, grain: false, col: '#cfc6b4' }); renderSet(); renderForm(); });
$('#hw').addEventListener('input', e => { if (e.target.dataset.st) { S[e.target.dataset.st] = e.target.value; refresh(); return; } const k = e.target.dataset.s; if (!k) return; const v = +e.target.value || 0; if (k.startsWith('hw.')) S.hw[k.slice(3)] = v; else S[k] = v; refresh(); if (k === 'module') renderZed(); });

/* ---------- PDF maker and WhatsApp share ---------- */
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const loadScript = src => new Promise((res, rej) => { if (document.querySelector(`script[data-src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
let pdfPages = []; // page pictures of the last PDF, for the preview
async function makePdf(html, onStep) {
  pdfPages = [];
  await loadScript('vendor/html2canvas.min.js'); await loadScript('vendor/jspdf.umd.min.js');
  const ifr = document.createElement('iframe');
  ifr.style.cssText = 'position:fixed;left:-12000px;top:0;width:820px;height:1200px;border:0;visibility:hidden';
  document.body.appendChild(ifr);
  try {
    const d = ifr.contentDocument, css = new URL('css/report.css', location.href).href;
    d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;700&family=Noto+Sans+Sinhala:wght@400;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="${css}"><style>body{margin:0;background:#fff;font-family:Manrope,"Noto Sans Sinhala",Arial,sans-serif}</style></head><body><div id="report" class="pdf">${html}</div></body></html>`); d.close();
    await new Promise(r => { const t0 = Date.now(); const chk = () => { const ok = d.readyState === 'complete' && [...d.styleSheets].some(s => (s.href || '').includes('report.css')); if (ok || Date.now() - t0 > 6000) r(); else setTimeout(chk, 100); }; chk(); });
    try { await d.fonts.ready; } catch (e) { /* fonts optional */ }
    const { jsPDF } = window.jspdf, pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const pages = [...d.querySelectorAll('#report > section')];
    let first = true;
    for (let i = 0; i < pages.length; i++) {
      if (onStep) onStep(i + 1, pages.length);
      const cv = await window.html2canvas(pages[i], { scale: 1.7, backgroundColor: '#ffffff', windowWidth: 820, logging: false, useCORS: true });
      const pageH = Math.floor(cv.width * 297 / 210);
      for (let y = 0; y < cv.height - Math.max(4, pageH * 0.04); y += pageH) {
        const h = Math.min(pageH, cv.height - y), sl = document.createElement('canvas'); sl.width = cv.width; sl.height = h;
        const g = sl.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, sl.width, h); g.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
        if (y > 0) { const px = g.getImageData(0, 0, sl.width, h).data; let ink = false; for (let k = 0; k < px.length; k += 4 * 37) if (px[k] < 235 || px[k + 1] < 235 || px[k + 2] < 235) { ink = true; break; } if (!ink) continue; }
        if (!first) pdf.addPage(); first = false;
        const jp = sl.toDataURL('image/jpeg', 0.82); pdfPages.push(jp);
        pdf.addImage(jp, 'JPEG', 0, 0, 210, h * 210 / cv.width);
      }
    }
    return pdf.output('blob');
  } finally { ifr.remove(); }
}
const safeName = s => String(s || '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'SP_Home';
let shareFile = null, prevList = [], prevLabel = 'Page';
/* see the pages before downloading or sending */
function showPrev(list, label) {
  prevList = list || []; prevLabel = label || 'Page'; const el = $('#shprev'); el.hidden = !prevList.length;
  el.innerHTML = prevList.length ? `<div class="shpvbar"><b>Preview</b><span>${prevList.length > 1 ? `${prevList.length} pages · ` : ''}tap to see it big</span></div><div class="shpages">${prevList.map((u, i) => `<button class="shpg" data-pv="${i}" aria-label="${prevLabel} ${i + 1}"><img src="${u}" alt=""><i>${i + 1}</i></button>`).join('')}</div>` : '';
}
$('#shprev').addEventListener('click', e => { const b = e.target.closest('[data-pv]'); if (b) viewPages(prevList, +b.dataset.pv, prevLabel); });
async function sharePdf(kind) {
  const today = todayStr(), box = $('#sharebox');
  const make = { prop: () => { const builds = S.cabs.map((c, i) => i === S.sel && B ? B : E.build(c, S)); return V.proposal(P, S, mat, today, builds, snapRoom(), layoutOn()); }, cut: () => V.report(P, S, mat, today), quote: () => V.quotation(P, S, mat, today), drill: () => V.drillSheets(P, S, today), boq: () => boqDoc(today) }[kind];
  const name = { prop: `Design_proposal_${safeName((S.quote || {}).client || S.project)}_${today}.pdf`, cut: `Cutting_plan_${safeName(S.project)}_${today}.pdf`, quote: `Quotation_${safeName((S.quote || {}).no || (S.quote || {}).client || S.project)}_${today}.pdf`, drill: `Drilling_sheets_${safeName(S.project)}_${today}.pdf`, boq: `Material_BOQ_${safeName(S.project)}_${today}.pdf` }[kind];
  $('#shtitle').textContent = { prop: 'Client proposal PDF', cut: 'Cutting plan PDF', quote: 'Quotation PDF', drill: 'Drilling sheets PDF', boq: 'Material BOQ PDF' }[kind];
  $('#shgo').hidden = true; $('#shdl').hidden = true; box.hidden = false; shareFile = null; showPrev([]);
  $('#shstat').textContent = 'Making the PDF…';
  try {
    const blob = await makePdf(make(), (i, n) => { $('#shstat').textContent = `Making the PDF… page ${i} of ${n}`; });
    shareFile = new File([blob], name, { type: 'application/pdf' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [shareFile] }));
    $('#shstat').textContent = `${name} is ready (${Math.max(1, Math.round(blob.size / 1024))} KB).${canShare ? ' Tap Send, then choose WhatsApp.' : ' This browser cannot share files directly: download it, then attach it in WhatsApp.'}`;
    $('#shgo').hidden = !canShare; $('#shdl').hidden = false; showPrev(pdfPages, 'Page');
  } catch (err) { $('#shstat').textContent = 'Could not make the PDF: ' + err.message + '. You can still use Print and choose Save as PDF.'; }
}
$('#shgo').addEventListener('click', async () => {
  if (!shareFile) return;
  try { await navigator.share({ files: [shareFile], title: shareFile.name, text: `SP Home Construction: ${shareFile.name.replace(/_/g, ' ').replace(/\.(pdf|jpg)$/, '')}` }); $('#shstat').textContent = 'Shared.'; }
  catch (err) { if (err && err.name !== 'AbortError') $('#shstat').textContent = 'Sharing did not open here. Download the PDF and attach it in WhatsApp.'; }
});
$('#shdl').addEventListener('click', () => {
  if (!shareFile) return;
  const u = URL.createObjectURL(shareFile), a = document.createElement('a'); a.href = u; a.download = shareFile.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  $('#shstat').textContent = 'Downloaded. If nothing happened, open the app from its own link (sphomepvtltd-eng.github.io/sp-furniture-studio).';
});
$('#shclose').addEventListener('click', () => { $('#sharebox').hidden = true; });
$('#sharebox').addEventListener('click', e => { if (e.target.id === 'sharebox') $('#sharebox').hidden = true; });
$('#sharecut').addEventListener('click', () => sharePdf('cut'));
$('#shareprop').addEventListener('click', () => openPropEdit());
/* ---------- the proposal, edited on the page before the PDF ---------- */
let peImgs = null, peZoom = false;
function propHTML(editMode) { const builds = S.cabs.map((c, i) => i === S.sel && B ? B : E.build(c, S)); return V.proposal(P, S, mat, todayStr(), builds, peImgs || {}, layoutOn(), editMode); }
function renderPropEdit() {
  const f = $('#peframe'), d = f.contentDocument, y = d && d.scrollingElement ? d.scrollingElement.scrollTop : 0, css = new URL('css/report.css', location.href).href, z = peZoom ? 0.9 : Math.min(1, (f.clientWidth || innerWidth) / 820);
  d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;700&family=Noto+Sans+Sinhala:wght@400;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="${css}"><style>html{background:#d9ddd8}body{margin:0;zoom:${z};font-family:Manrope,"Noto Sans Sinhala",Arial,sans-serif}#report.pdf .pg{margin:0 auto 18px;box-shadow:0 2px 10px rgba(0,0,0,.25)}</style></head><body><div id="report" class="pdf">${propHTML(true)}</div></body></html>`); d.close();
  d.querySelectorAll('[data-ed]').forEach(el => { el.contentEditable = 'true'; el.spellcheck = false; });
  d.addEventListener('input', e => {
    const el = e.target.closest && e.target.closest('[data-ed]'); if (!el) return;
    const k = el.dataset.ed, v = el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); el.classList.toggle('edph', !v);
    S.prop = S.prop || {}; if (k.startsWith('i:')) { S.prop.items = S.prop.items || {}; S.prop.items[k.slice(2)] = v; } else S.prop[k] = v; save();
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('span[data-ed]')) e.preventDefault(); });
  setTimeout(() => { if (d.scrollingElement) d.scrollingElement.scrollTop = y; }, 60);
}
function openPropEdit() {
  if (!S.cabs.length) { toast('Add an item first.'); return; }
  peImgs = snapRoom(); $('#peprice').checked = !(S.prop || {}).hidePrices;
  $('#propedit').hidden = false; document.body.classList.add('noscroll'); renderPropEdit();
}
const closePropEdit = () => { $('#propedit').hidden = true; document.body.classList.remove('noscroll'); peImgs = null; };
$('#peclose').addEventListener('click', closePropEdit);
$('#pezoom').addEventListener('click', e => { peZoom = !peZoom; e.currentTarget.textContent = peZoom ? 'Fit page' : 'Zoom in'; renderPropEdit(); });
$('#peprice').addEventListener('change', e => { S.prop = S.prop || {}; S.prop.hidePrices = !e.target.checked; save(); renderPropEdit(); });
$('#pereset').addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Tap again'; setTimeout(() => { delete b.dataset.c; b.textContent = 'Reset texts'; }, 3000); return; } delete b.dataset.c; b.textContent = 'Reset texts'; S.prop = { hidePrices: (S.prop || {}).hidePrices }; save(); renderPropEdit(); });
$('#pemake').addEventListener('click', () => { closePropEdit(); sharePdf('prop'); });
function snapRoom() {
  const out = {}; if (!R || !S.cabs.length) return out;
  const prevV = S.view3d, prevD = S.doorView, prevR = S.roomSel, prev = { th: R.th, ph: R.ph, dist: R.dist }; const prevSel = { sel: S.sel, sec: S.selSec, zone: S.selZone };
  try {
    S.doorView = 'closed';
    S.rooms.forEach((rm, ri) => {
      if (!layoutOn() || !S.cabs.some(c => c.room === rm.id)) return;
      S.roomSel = ri; S.view3d = 'room'; lastSel = -1; scene3d();
      R.ren.setSize(1400, 900, false); R.cam.aspect = 1400 / 900; R.cam.updateProjectionMatrix(); R.ren.setClearColor(0xeef1ee, 1); draw3d();
      out[rm.id] = R.ren.domElement.toDataURL('image/jpeg', 0.88);
    });
    // Each item on its own, for its page in the proposal.
    S.view3d = 'item'; S.selSec = -1; S.selZone = -1;
    S.cabs.forEach((c, i) => {
      S.sel = i; B = E.build(c, S); lastSel = -1; scene3d(); R.dist *= 0.9;
      R.ren.setSize(1400, 1000, false); R.cam.aspect = 1.4; R.cam.updateProjectionMatrix(); R.ren.setClearColor(0xf4f2ec, 1); draw3d();
      out['i:' + i] = R.ren.domElement.toDataURL('image/jpeg', 0.86);
    });
  } catch (err) { /* keep what we have */ }
  finally { R.ren.setClearColor(0x000000, 0); S.view3d = prevV; S.doorView = prevD; S.roomSel = prevR; S.sel = prevSel.sel; S.selSec = prevSel.sec; S.selZone = prevSel.zone; B = cab() ? E.build(cab(), S) : null; lastSel = -1; scene3d(); Object.assign(R, prev); fit3d(); }
  return out;
}
// Picture for the client: the 3D view exactly as it is on screen (same angle, doors), large, with SP Home details under it.
async function viewPicture() {
  const tall = S.view3d !== 'room' && cab() && +cab().H > +cab().W * 1.2, Wd = tall ? 1200 : 1600, Hd = tall ? 1500 : 1200, foot = 230, prev = { sec: S.selSec, zone: S.selZone };
  S.selSec = -1; S.selZone = -1; highlight3d();
  R.ren.setSize(Wd, Hd, false); R.cam.aspect = Wd / Hd; R.cam.updateProjectionMatrix(); R.ren.setClearColor(0xf4f2ec, 1); draw3d();
  const shot = R.ren.domElement.toDataURL('image/png');
  R.ren.setClearColor(0x000000, 0); S.selSec = prev.sec; S.selZone = prev.zone; fit3d(); highlight3d();
  const ld = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const cv = document.createElement('canvas'); cv.width = Wd; cv.height = Hd + foot; const g = cv.getContext('2d');
  g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, Wd, Hd); const im = await ld(shot); if (im) g.drawImage(im, 0, 0, Wd, Hd);
  g.fillStyle = '#0f3a24'; g.fillRect(0, Hd, Wd, foot); g.fillStyle = '#f5c518'; g.fillRect(0, Hd, Wd, 8);
  const room = S.view3d === 'room', c = cab(), q = S.quote || {};
  const inRoom = room ? S.cabs.map((x, i) => i).filter(i => S.cabs[i].room === S.room.id && S.cabs[i].pos) : [];
  const title = room ? `${S.room.name || 'Room'}${S.project ? ' · ' + S.project : ''}` : (c ? c.name : 'Design');
  const sub = room ? `${inRoom.length} item${inRoom.length === 1 ? '' : 's'} · room ${S.room.W} × ${S.room.D} mm` : (c ? `${c.W} W × ${c.H} H × ${c.D} D mm${(c.qty | 0) > 1 ? ' · qty ' + (c.qty | 0) : ''}` : '');
  const price = room ? inRoom.reduce((a, i) => a + P.cabPrice[i].total, 0) : (c ? P.cabPrice[S.sel].total : 0);
  let x = 48;
  const logo = S.logo ? await ld(S.logo) : null;
  if (logo) { const k = Math.min(150 / logo.height, 220 / logo.width); g.fillStyle = '#fff'; g.fillRect(40, Hd + 40, logo.width * k + 20, 150 + 20); g.drawImage(logo, 50, Hd + 50, logo.width * k, logo.height * k); x = 50 + logo.width * k + 40; }
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = '800 58px Manrope, "Noto Sans Sinhala", Arial, sans-serif'; g.fillText(title.slice(0, 40), x, Hd + 96);
  g.fillStyle = '#cfe0d3'; g.font = '500 36px Manrope, "Noto Sans Sinhala", Arial, sans-serif'; g.fillText(sub, x, Hd + 148);
  g.fillText(`SP Home Construction (Pvt) Ltd · 077 806 0860${q.client ? ' · for ' + q.client : ''}`.slice(0, 80), x, Hd + 198);
  g.textAlign = 'right';
  if (price > 0) { g.fillStyle = '#f5c518'; g.font = '800 60px Manrope, Arial, sans-serif'; g.fillText(lkr(price), Wd - 48, Hd + 100); g.fillStyle = '#cfe0d3'; g.font = '500 30px Manrope, Arial, sans-serif'; g.fillText('estimate', Wd - 48, Hd + 140); }
  g.fillStyle = '#cfe0d3'; g.font = '500 30px Manrope, Arial, sans-serif'; g.fillText(todayStr(), Wd - 48, Hd + 198);
  return new Promise(r => cv.toBlob(b => r({ blob: b, name: `${safeName(title)}_${todayStr()}.jpg` }), 'image/jpeg', 0.9));
}
$('#v3dshot').addEventListener('click', async () => {
  if (!R || !cab()) return; const box = $('#sharebox');
  $('#shtitle').textContent = 'Picture for the client'; $('#shgo').hidden = true; $('#shdl').hidden = true; box.hidden = false; shareFile = null;
  $('#shstat').textContent = 'Making the picture…';
  try { await document.fonts.ready; } catch (e) { /* fonts optional */ }
  try {
    const { blob, name } = await viewPicture(); shareFile = new File([blob], name, { type: 'image/jpeg' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [shareFile] }));
    $('#shstat').innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="Picture preview" class="shprev">${esc(name)} is ready. ${canShare ? 'Tap Send, then choose WhatsApp.' : 'Download it, then attach it in WhatsApp.'} Turn or zoom the 3D view first to choose the angle.`;
    $('#shgo').hidden = !canShare; $('#shdl').hidden = false;
  } catch (err) { $('#shstat').textContent = 'Could not make the picture: ' + err.message; }
});
$('#sharequote').addEventListener('click', () => sharePdf('quote'));
$('#sharedrill').addEventListener('click', () => sharePdf('drill'));
$('#project').addEventListener('input', e => { S.project = e.target.value; save(); });
function printDoc(html, noteSel) {
  $('#report').innerHTML = html;
  const n = $(noteSel); if (n) n.textContent = 'Opening print. Choose "Save as PDF" to keep a PDF copy.';
  try { window.print(); } catch (err) { if (n) n.textContent = 'Printing is blocked here. Open the app from its own link (sphomepvtltd-eng.github.io/sp-furniture-studio) to print.'; }
}
$('#plabels').addEventListener('click', () => printDoc(V.labels(P, S, mat), '#lnote'));
$('#pdrill').addEventListener('click', () => printDoc(V.drillSheets(P, S, todayStr()), '#dnote'));
$('#pquote').addEventListener('click', () => printDoc(V.quotation(P, S, mat, todayStr()), '#qnote'));
$('#qform').addEventListener('input', e => { const k = e.target.dataset.q; if (!k) return; S.quote = S.quote || {}; S.quote[k] = e.target.value; save(); });
$('#logo').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => { const w = Math.min(600, img.width), h = Math.round(img.height * w / img.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); S.logo = cv.toDataURL('image/png'); URL.revokeObjectURL(url); save(); $('#logonote').textContent = 'Logo saved. It prints on quotations.'; };
  img.onerror = () => { $('#logonote').textContent = 'That file is not an image.'; };
  img.src = url;
});
$('#print').addEventListener('click', () => {
  const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  $('#report').innerHTML = V.report(P, S, mat, today);
  $('#pnote').textContent = 'Opening print. Choose "Save as PDF" to keep a PDF copy.';
  try { window.print(); } catch (err) { $('#pnote').textContent = 'Printing is blocked here. Open the app from its own link (sphomepvtltd-eng.github.io/sp-furniture-studio) to print.'; }
});
/* copy helper: clipboard where allowed, else select the text */
function copyText(box, txt, btn) {
  box.hidden = false; box.value = txt; box.select();
  const done = ok => { const old = btn.dataset.l || btn.textContent; btn.dataset.l = old; btn.textContent = ok ? 'Copied' : 'Select the text and copy'; setTimeout(() => { btn.textContent = old; }, 2000); };
  try { navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); } catch (err) { done(false); }
}
$('#csv').addEventListener('click', () => {
  const q = v => '"' + String(v).replace(/"/g, '""') + '"';
  const txt = ['Code,Material,Cabinet,Part,Cut L,Cut W,Qty,Edge,Grain,Machining'].concat(P.rows.map(r => [r.code, mat(r.mat).name, r.cab, r.name, r.cl, r.cw, r.qty, edgeTxt(r), r.grain ? 'Fixed' : 'Free', r.mc].map(q).join(','))).join('\n');
  copyText($('#csvbox'), txt, $('#csv'));
});
/* design JSON */
const cabJSON = c => { const o = E.clone(c); delete o.id; return JSON.stringify(o, null, 1); };
$('#jsonbox').addEventListener('toggle', () => { if ($('#jsonbox').open && cab()) $('#json').value = cabJSON(cab()); });
$('#jcopy').addEventListener('click', () => { if (cab()) copyText($('#json'), $('#json').value || cabJSON(cab()), $('#jcopy')); });
function readJSON() {
  let o; try { o = JSON.parse($('#json').value); } catch (e) { $('#jmsg').textContent = 'That is not valid JSON. Check the brackets and quotes.'; return null; }
  const list = Array.isArray(o) ? o : Array.isArray(o.cabinets) ? o.cabinets : [o];
  if (!list.length || list.some(x => !x || typeof x !== 'object' || !(+x.W > 0) || !(+x.H > 0) || !(+x.D > 0))) { $('#jmsg').textContent = 'Each cabinet needs W, H and D in mm.'; return null; }
  return list.map(E.normalize);
}
$('#jload').addEventListener('click', () => { const l = readJSON(); if (!l) return; const id = cab() ? cab().id : E.uid(); S.cabs[S.sel] = Object.assign(l[0], { id }); for (let i = 1; i < l.length; i++) S.cabs.push(l[i]); S.selSec = 0; S.selZone = 0; full(); $('#jmsg').textContent = `Loaded ${l.length} cabinet${l.length > 1 ? 's' : ''}.`; });
$('#jnew').addEventListener('click', () => { const l = readJSON(); if (!l) return; l.forEach(c => S.cabs.push(c)); S.sel = S.cabs.length - l.length; S.selSec = 0; S.selZone = 0; full(); $('#jmsg').textContent = `Added ${l.length} cabinet${l.length > 1 ? 's' : ''}.`; });
/* project backup */
$('#pcopy').addEventListener('click', () => copyText($('#pjson'), JSON.stringify(S), $('#pcopy')));
$('#pload').addEventListener('click', () => {
  let o; try { o = JSON.parse($('#pjson').value); } catch (e) { $('#pmsg').textContent = 'That is not a valid project file.'; return; }
  if (!sane(o)) { $('#pmsg').textContent = 'That is not a valid project file.'; return; }
  S = fixState(o); lastSel = -1; full(); $('#pmsg').textContent = 'Project loaded.';
});
/* start fresh: every project is deleted; rates, boards and the AI settings stay */
$('#reset').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Tap again: delete every project'; setTimeout(() => { if (b.dataset.c) { delete b.dataset.c; b.textContent = 'Start fresh: delete every project'; } }, 4000); return; }
  delete b.dataset.c; b.textContent = 'Start fresh: delete every project';
  LIB.list.forEach(p => { localStorage.removeItem(PK(p.id)); localStorage.removeItem('spfs_scan_' + p.id); });
  LIB = { cur: null, list: [] }; newProject({}, true); lastSel = -1; P = E.compute(S);
  S.tab = 'plist'; S.sub.home = 'plist'; full(); save(); window.scrollTo(0, 0); toast('All projects deleted. Start a new job.');
});


/* ---------- AI assistant ---------- */
let aiImgs = [], aiResult = null, aiUndo = null;
const aiCfg = () => S.ai || (S.ai = { url: '', key: '' });
function renderThumbs() { $('#aithumbs').innerHTML = aiImgs.map((s, i) => `<button data-i="${i}" aria-label="Remove image ${i + 1}"><img src="${s}" alt=""><span>×</span></button>`).join(''); }
$('#aithumbs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; aiImgs.splice(+b.dataset.i, 1); renderThumbs(); });
function shrink(src, max) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', 0.85)); }; im.onerror = rej; im.src = src; });
}
$('#aiimg').addEventListener('change', async e => {
  for (const f of [...(e.target.files || [])].slice(0, 4 - aiImgs.length)) { try { const u = URL.createObjectURL(f); aiImgs.push(await shrink(u, 1280)); URL.revokeObjectURL(u); } catch (err) { $('#aistat').textContent = 'One file could not be read as an image.'; } }
  e.target.value = ''; renderThumbs();
});
/* voice */
let rec = null;
$('#aimic').addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $('#aistat').textContent = 'Voice is not available in this browser. Tap the text box and use the microphone on your phone keyboard.'; return; }
  if (rec) { rec.stop(); return; }
  try {
    rec = new SR(); rec.lang = $('#ailang').value; rec.interimResults = false; rec.continuous = false;
    rec.onresult = ev => { const t = [...ev.results].map(r => r[0].transcript).join(' '); const box = $('#aitext'); box.value = (box.value ? box.value + ' ' : '') + t; };
    rec.onerror = ev => { $('#aistat').textContent = 'Voice stopped: ' + (ev.error || 'error') + '. You can type instead.'; };
    rec.onend = () => { rec = null; $('#aimic span').textContent = 'Speak'; $('#aimic').classList.remove('rec'); };
    rec.start(); $('#aimic span').textContent = 'Stop'; $('#aimic').classList.add('rec'); $('#aistat').textContent = 'Listening…';
  } catch (err) { rec = null; $('#aistat').textContent = 'Voice could not start here. Use the microphone on your phone keyboard.'; }
});
/* screenshot markup: 3D view + layout map side by side, then draw on it */
const mk = { cv: $('#mkcv'), drawing: false };
function svgToImg(svg, w, h) {
  const fixed = svg.replace(/var\(--ink\)/g, '#151714').replace(/var\(--mute\)/g, '#5d625a').replace(/var\(--line\)/g, '#d9d5cc').replace(/var\(--panel\)/g, '#ffffff').replace(/var\(--sel\)/g, '#e9f2ec').replace(/var\(--acc\)/g, '#c8371e')
    .replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace(/class="zone( on)?"/g, 'fill="none" stroke="#d9d5cc"');
  return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fixed); });
}
$('#aimark').addEventListener('click', async () => {
  const c = cab(); if (!c || !B) return;
  const cv = mk.cv, W = 1400, H = 800; cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  if (R) { try { draw3d(); const shot = R.ren.domElement.toDataURL('image/png'); const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = shot; }); if (im) { const k = Math.min(680 / im.width, H / im.height); g.drawImage(im, 10 + (680 - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); } } catch (e) { /* no 3D image */ } }
  const lm = await svgToImg(V.layoutMap(c, B, -1, -1), 680, H - 40);
  if (lm) g.drawImage(lm, 710, 20);
  g.fillStyle = '#333'; g.font = '22px sans-serif'; g.fillText(`${c.name} · ${c.W} × ${c.H} × ${c.D} mm`, 20, 32);
  mk.base = g.getImageData(0, 0, W, H);
  $('#markup').hidden = false;
});
const mkPos = e => { const r = mk.cv.getBoundingClientRect(), k = Math.min(r.width / mk.cv.width, r.height / mk.cv.height), ox = (r.width - mk.cv.width * k) / 2, oy = (r.height - mk.cv.height * k) / 2; return [(e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k]; };
mk.cv.addEventListener('pointerdown', e => { mk.drawing = true; mk.cv.setPointerCapture(e.pointerId); const g = mk.cv.getContext('2d'); g.strokeStyle = '#e0101a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...mkPos(e)); });
mk.cv.addEventListener('pointermove', e => { if (!mk.drawing) return; const g = mk.cv.getContext('2d'); g.lineTo(...mkPos(e)); g.stroke(); });
mk.cv.addEventListener('pointerup', () => { mk.drawing = false; });
$('#mkclear').addEventListener('click', () => { if (mk.base) mk.cv.getContext('2d').putImageData(mk.base, 0, 0); });
$('#mkcancel').addEventListener('click', () => { $('#markup').hidden = true; });
$('#mkdone').addEventListener('click', () => { if (aiImgs.length < 4) aiImgs.push(mk.cv.toDataURL('image/jpeg', 0.85)); $('#markup').hidden = true; renderThumbs(); $('#aimode').value = 'edit'; renderAiCur(); $('#aistat').textContent = 'Marked-up screenshot added. Say what to put there, then Send.'; });
/* send to the AI server */
async function aiPost(body) {
  const cfg = aiCfg(), r = await fetch(cfg.url.replace(/\/+$/, '') + '/design', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Key': cfg.key }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error || `Server error ${r.status}`);
  return d;
}
function cabForAI(c) { const o = E.clone(c); delete o.id; return o; }
$('#aisend').addEventListener('click', async () => {
  const cfg = aiCfg(), text = $('#aitext').value.trim(), mode = $('#aimode').value;
  if (!cfg.url || !cfg.key) { $('#aistat').textContent = 'Set the AI server address and app key in Materials & settings first. Until then, use Quick change below.'; return; }
  if (!text && !aiImgs.length) { $('#aistat').textContent = 'Add a sketch or photo, or describe what you want.'; return; }
  $('#aistat').textContent = 'Asking the AI… this takes 10 to 30 seconds.'; $('#aisend').disabled = true; $('#aires').innerHTML = '';
  try {
    const body = { mode: mode === 'edit' || mode === 'ask' ? mode : aiImgs.length > 1 ? 'scan' : 'new', job: mode === 'ask' ? jobForAI() : undefined, text, images: aiImgs, boards: S.mats.map(m => ({ id: m.id, name: m.name, t: m.t })), current: mode === 'edit' && cab() ? cabForAI(cab()) : null, selection: mode === 'edit' ? { sec: S.selSec, zone: S.selZone } : null };
    const d = await aiPost(body);
    const okDim = x => x && +x.W > 0 && +x.H > 0 && +x.D > 0, UT = ['sofa', 'chair', 'headboard', 'bench'], ST = ['table', 'rack', 'bed', 'frame'];
    const fam = (d.items || []).filter(x => okDim(x) && ((x.kind === 'uph' && UT.includes(x.type)) || (x.kind === 'steel' && ST.includes(x.type)))).map(x => { if (x.topMat && x.topMat !== 'none' && !S.mats.some(m => m.id === x.topMat)) delete x.topMat; return FM.normalizeF(x); });
    const cabs = (d.cabinets || []).filter(okDim).map(E.normalize).concat(fam);
    aiResult = { mode, cabs, message: d.message || '', questions: d.questions || [] };
    if (mode === 'ask') { aiResult.raw = (d.cabinets || []).concat(d.items || []); aiResult.cabs = askPreview(aiResult.raw); }
    showAI(); $('#aistat').textContent = '';
  } catch (err) { $('#aistat').textContent = 'AI request failed: ' + err.message + (/key/i.test(err.message) ? ' (Settings → AI server → Test connection and key.)' : ''); }
  $('#aisend').disabled = false;
});
function showAI() {
  const x = aiResult; if (!x) { $('#aires').innerHTML = ''; return; }
  const sum = c => c.kind === 'uph' ? `${esc(c.name)}: ${c.type}, ${c.W} × ${c.D} mm, seat height ${c.seatH} mm${c.type === 'sofa' ? `, ${c.n} seats` : ''}` : c.kind === 'steel' ? `${esc(c.name)}: steel ${c.type}, ${c.W} × ${c.H} × ${c.D} mm` : `${esc(c.name)}: ${c.W} × ${c.H} × ${c.D} mm, ${c.cols.length} section${c.cols.length > 1 ? 's' : ''} (${c.cols.map(s => s.zones.map(V.zoneLabel).join(' / ')).join(' | ')})`;
  let tot = 0; try { tot = E.compute(Object.assign(E.clone(S), { cabs: x.cabs.map(c => Object.assign(E.clone(c), { room: S.room.id })) })).total; } catch (e) { tot = 0; }
  const okL = x.mode === 'ask' ? 'OK, make these changes' : x.mode === 'edit' ? 'OK, apply to this item' : x.mode === 'job' ? 'OK, add to ' + jobLabel() : 'OK, save as a quick idea';
  $('#aires').innerHTML = `<div class="aibox"><p>${esc(x.message)}</p>${x.cabs.length && tot && x.mode !== 'ask' ? `<p class="aiprice">About <b>${esc(lkr(tot))}</b></p>` : ''}${x.questions.length ? `<p><b>Questions:</b></p><ul>${x.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}${x.cabs.length ? `<ul>${x.cabs.map(c => `<li>${sum(c)}</li>`).join('')}</ul><div class="row"><button class="btn pri" id="aiapply">${esc(okL)}</button><button class="btn" id="aidrop">Discard</button></div><p class="note">To change it, type what to change above and send again.</p>` : (x.mode === 'ask' ? '' : '<p class="note">No design came back.</p>')}</div>`;
}
$('#aires').addEventListener('click', e => {
  if (e.target.id === 'aidrop') { aiResult = null; showAI(); return; }
  if (e.target.id !== 'aiapply' || !aiResult) return;
  const l = aiResult.cabs, md = aiResult.mode;
  if (md === 'new') { newProject({ name: (l[0] ? l[0].name : 'Design') + (l.length > 1 ? ` + ${l.length - 1} more` : '') }); S.quick = true; }
  aiUndo = md === 'new' ? null : E.clone({ cabs: S.cabs, sel: S.sel });
  if (md === 'ask') { askApply(aiResult.raw); }
  else if (aiResult.mode === 'edit' && cab()) { S.cabs[S.sel] = Object.assign(l[0], { id: cab().id }); l.slice(1).forEach(c => S.cabs.push(c)); }
  else { l.forEach(c => { c.room = S.room.id; S.cabs.push(c); }); S.sel = S.cabs.length - l.length; }
  S.selSec = 0; S.selZone = 0; aiResult = null; aiImgs = []; renderThumbs(); $('#aitext').value = '';
  lastSel = -1; full();
  save();
  $('#aires').innerHTML = `<div class="aibox"><p>${md === 'new' ? `Saved as a quick idea: <b>${esc(S.project)}</b>.` : md === 'job' ? `Added to <b>${esc(jobLabel())}</b>.` : 'Applied.'}</p><div class="row"><button class="btn pri" data-aigo="design">See 3D and edit</button>${S.quick ? '<button class="btn" data-sendjob>Send to a project</button>' : ''}<button class="btn" data-aigo="out">Details and drawings</button>${aiUndo ? '<button class="btn" id="aiundo">Undo</button>' : ''}</div></div>`;
});
$('#aires').addEventListener('click', e => { const g = e.target.closest('[data-aigo]'); if (g) go(g.dataset.aigo); });
$('#aires').addEventListener('click', e => { if (e.target.id === 'aiundo' && aiUndo) { S.cabs = aiUndo.cabs; S.sel = aiUndo.sel; aiUndo = null; lastSel = -1; full(); $('#aires').innerHTML = ''; } });
/* AI settings */
$('#aiurl').value = aiCfg().url || ''; $('#aikey').value = aiCfg().key || '';
$('#aiurl').addEventListener('input', e => { aiCfg().url = e.target.value.trim(); save(); });
$('#aikey').addEventListener('input', e => { aiCfg().key = e.target.value.trim(); save(); });
$('#aistd').value = aiCfg().standards || '';
$('#aistd').addEventListener('input', e => { aiCfg().standards = e.target.value; save(); });
$('#aikeyshow').addEventListener('change', e => { $('#aikey').type = e.target.checked ? 'text' : 'password'; });
/* checks the address, then the app key against the server's APP_KEY */
async function aiCheck() {
  const cfg = aiCfg(), u = (cfg.url || '').replace(/\/+$/, '');
  if (!u) return { ok: false, msg: 'Enter the AI server address first.' };
  if (!/^https:\/\//i.test(u)) return { ok: false, msg: 'The address must start with https://' };
  if (!cfg.key) return { ok: false, msg: 'Type the app key. It is the APP_KEY you saved on the Cloudflare worker.' };
  try {
    const r = await fetch(u + '/check', { method: 'POST', headers: { 'X-App-Key': cfg.key } }), d = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, msg: 'Connected. The app key is right and the AI is ready.' };
    if (r.status === 404) { const h = await fetch(u + '/health'); return { ok: h.ok, msg: h.ok ? 'Connected. This AI server is an older version, so the key is checked when you send. Redeploy the worker to check it here.' : `Server answered ${h.status}.` }; }
    return { ok: false, msg: d.error || `Server answered ${r.status}.` };
  } catch (e) { return { ok: false, msg: 'Could not reach the server. Check the address and the internet connection.' }; }
}
$('#aitest').addEventListener('click', async () => { $('#aitestmsg').textContent = 'Checking…'; const r = await aiCheck(); $('#aitestmsg').textContent = (r.ok ? '✓ ' : '✗ ') + r.msg; });

/* ---------- quick commands (no AI, offline) ---------- */
function quick(text, c) {
  const done = [], s = c.cols[S.selSec], z = s && s.zones[S.selZone];
  const num = str => { const m = /(\d+(?:\.\d+)?)\s*(mm|cm|inch|inches|in|"|ft|feet|')?/i.exec(str); if (!m) return null; let v = +m[1]; const u = (m[2] || '').toLowerCase(); if (u === 'cm') v *= 10; else if (u.startsWith('in') || u === '"') v *= 25.4; else if (u.startsWith('f') || u === "'") v *= 304.8; return Math.round(v); };
  text.split(/[,;\n]+/).map(t => t.trim().toLowerCase()).filter(Boolean).forEach(t => {
    const v = num(t);
    if (/^(width|wide|pala|පළල)/.test(t) && v) { c.W = v; done.push(`width ${v}`); }
    else if (/^(height|high|usa|උස)/.test(t) && v) { c.H = v; done.push(`height ${v}`); }
    else if (/^(depth|deep|gana|ganakama|ගැඹුර|ගණකම)/.test(t) && v) { c.D = v; done.push(`depth ${v}`); }
    else if (/^(qty|quantity|ganana|ගණන)/.test(t) && v) { c.qty = v; done.push(`quantity ${v}`); }
    else if (/^shel/.test(t) && z && v != null) { if (z.type === 'drawers') z.type = 'open'; z.s = v; done.push(`${v} shelves`); }
    else if (/^drawer/.test(t) && z) { z.type = 'drawers'; z.n = v || 1; z.s = 0; z.rail = false; done.push(`${z.n} drawers`); }
    else if (/^door/.test(t) && z) { z.type = 'door'; z.n = Math.min(2, Math.max(1, v || 1)); done.push(`${z.n} door${z.n > 1 ? 's' : ''}`); }
    else if (/^open/.test(t) && z) { z.type = 'open'; z.n = 0; done.push('open'); }
    else if (/^rail/.test(t) && z) { z.rail = !/off|no/.test(t); if (z.rail && z.type === 'drawers') z.type = 'open'; done.push(`rail ${z.rail ? 'on' : 'off'}`); }
    else if (/^add zone/.test(t) && s) { s.zones.splice(S.selZone + 1, 0, E.Z('open', 0, 1, 0)); S.selZone++; done.push('zone added'); }
    else if (/^add section/.test(t)) { c.cols.splice(S.selSec + 1, 0, { w: 0, zones: [E.Z('door', 1, 2, 0)] }); S.selSec++; S.selZone = 0; done.push('section added'); }
    else done.push(`not understood: "${t}"`);
  });
  return done;
}
const runQuick = () => { const c = cab(); if (!c) return; const d = quick($('#qcmd').value, c); $('#qmsg').textContent = d.join(' · '); refresh(); renderZed(); renderForm(); renderChips(); };
$('#qrun').addEventListener('click', runQuick);
$('#qcmd').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runQuick(); } });


/* ---------- project overview ---------- */
const presetOptions = () => $('#preset').innerHTML;
function addItemKey(k) { S.cabs.push(Object.assign(FM.FPRE[k] ? FM.newItem(k) : E.newCab(k), { room: S.room.id })); S.sel = S.cabs.length - 1; S.selSec = 0; S.selZone = 0; }
function renderProj() {
  if (!$('#preset2').options.length) $('#preset2').innerHTML = presetOptions();
  const q = S.quote || {}, ar = areasOn();
  $('#jobhead').innerHTML = q.client ? `<div><b>${esc(q.client)}</b><span class="meta">${[S.project && !/^new project$/i.test(S.project) ? S.project : '', S.site, S.phone].filter(Boolean).map(esc).join(' · ')}</span></div><div class="row jhb">${S.cabs.length ? '<button class="btn sm" data-chat>✦ Ask AI</button>' : ''}<button class="btn sm" data-go="client">Edit details</button></div>`
    : `<div><b>Who is this project for?</b><span class="meta">Client name, phone and site go on the proposal and quotation.</span></div><div class="row jhb">${S.cabs.length ? '<button class="btn sm" data-chat>✦ Ask AI</button>' : ''}<button class="btn sm pri" data-go="client">Add client details</button></div>`;
  $('#rmadd').closest('label').hidden = !ar;
  $('#pricediff').innerHTML = priceDiffs().map(x => `<div class="card pdiff"><p>${x.txt}</p><div class="row"><button class="btn sm" data-pd="${x.i}">Price of ${esc(S.cabs[x.i].name)}</button><button class="btn sm" data-pd="${x.j}">Price of ${esc(S.cabs[x.j].name)}</button><button class="btn sm pri" data-pdai="${x.i},${x.j}">Ask AI to check</button></div></div>`).join('');
  $('#rmadd').innerHTML = S.rooms.map((r, ri) => `<option value="${ri}"${ri === S.roomSel ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
  const card = (c, i) => { const b = i === S.sel && B ? B : E.build(c, S), pr = P.cabPrice[i] || { unit: 0, total: 0 }; return `<div class="pcard${i === S.sel ? ' on' : ''}" data-i="${i}"><button class="th" data-a="open" aria-label="Open ${esc(c.name)} in 3D">${V.thumbSVG(b)}</button><b>${esc(c.name)}</b><span class="meta">${esc(c.W)} × ${esc(c.H)} × ${esc(c.D)} mm · qty ${Math.max(1, c.qty | 0)}${b.err.length ? ' · <span style="color:var(--err)">check</span>' : ''}</span><button class="price lnk" data-a="price" aria-label="Why this price">${lkr(pr.total)} <small>ⓘ</small></button>${!c.pos && layoutOn() ? '<span class="badge">Not in layout yet</span>' : ''}${pendIdx() === i ? '<span class="badge warn">Changes not applied</span>' : ''}<label class="mv"${ar ? '' : ' hidden'}>Area<select data-mv="${i}">${S.rooms.map(r => `<option value="${r.id}"${r.id === c.room ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label><div class="row"><button class="btn sm pri" data-a="open">Design</button><button class="btn sm" data-a="copy">Copy</button><button class="btn sm" data-a="del">Delete</button></div></div>`; };
  $('#projitems').innerHTML = S.cabs.length && !ar ? `<div class="pgrid">${S.cabs.map(card).join('')}</div>` : S.cabs.length ? S.rooms.map((r, ri) => { const idx = S.cabs.map((c, i) => i).filter(i => S.cabs[i].room === r.id), sum = idx.reduce((t, i) => t + ((P.cabPrice[i] || {}).total || 0), 0); return `<div class="rgroup"><div class="rghead"><h3>${esc(r.name)}</h3><span>${idx.length} item${idx.length === 1 ? '' : 's'} · ${lkr(sum)}</span><button class="btn sm" data-room="${ri}"${layoutOn() ? '' : ' hidden'}>Room plan</button></div><div class="pgrid">${idx.map(i => card(S.cabs[i], i)).join('') || '<p class="note">No items in this area yet.</p>'}</div></div>`; }).join('') : '<div class="card empty"><b>No items yet</b><p class="note">Fastest: take a photo of the sketch or the client\'s BOQ and the AI makes every item. Or add the first item above.</p><button class="go" data-scan="add"><svg class="ic"><use href="#i-cam"/></svg> Scan sketch or BOQ</button></div>';
}
document.addEventListener('input', e => { const k = e.target.dataset.p; if (!k) return; const v = e.target.value; if (k === 'client') { S.quote = S.quote || {}; S.quote.client = v; renderQuoteForm(); } else S[k] = v; if (k === 'project') $('#project').value = v; save(); renderNext(); });
$('#pricediff').addEventListener('click', e => { const b = e.target.closest('[data-pd]'); if (b) return showPrice(+b.dataset.pd); const a = e.target.closest('[data-pdai]'); if (a) { const [i, j] = a.dataset.pdai.split(',').map(Number); askAI(`Items ${i + 1} (${S.cabs[i].name}) and ${j + 1} (${S.cabs[j].name}) are the same size. Why are their prices different? Tell me what to change so they match.`); } });
$('#jobhead').addEventListener('click', e => { if (e.target.closest('[data-chat]')) return openChat(); const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
$('#projitems').addEventListener('click', e => {
  const rb = e.target.closest('[data-room]'); if (rb) { S.roomSel = +rb.dataset.room; S.tab = 'room'; S.sub.job = 'room'; renderTabs(); save(); return; }
  const card = e.target.closest('.pcard'); if (!card || e.target.closest('select,label.mv')) return; const i = +card.dataset.i, a = (e.target.closest('[data-a]') || {}).dataset?.a;
  if (a === 'del') { const b = e.target.closest('[data-a]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 3000); return; } S.cabs.splice(i, 1); S.sel = Math.max(0, Math.min(S.sel, S.cabs.length - 1)); lastSel = -1; full(); return; }
  if (a === 'price') { showPrice(i); return; }
  if (a === 'copy') { const c = S.cabs[i]; S.cabs.splice(i + 1, 0, Object.assign(E.clone(c), { id: E.uid(), name: c.name + ' copy', pos: null })); full(); return; }
  S.sel = i; S.selSec = 0; S.selZone = 0; const ri = S.rooms.findIndex(r => r.id === S.cabs[i].room); if (ri >= 0) S.roomSel = ri;
  if (pending() && i !== S.sel) { askPending(() => card.querySelector('[data-a="open"]').click()); return; }
  S.sel = i; S.selSec = 0; S.selZone = 0; const ri2 = S.rooms.findIndex(r => r.id === S.cabs[i].room); if (ri2 >= 0) S.roomSel = ri2;
  S.tab = 'design'; S.sub.job = 'design'; S.view3d = 'item'; lastSel = -1; full(); window.scrollTo(0, 0);
});
$('#projitems').addEventListener('change', e => { const i = e.target.dataset.mv; if (i == null) return; const c = S.cabs[+i]; c.room = e.target.value; c.pos = null; c.elev = 0; save(); renderProj(); });
$('#uselay').addEventListener('change', e => { S.useLayout = e.target.checked; save(); renderTabs(); toast(e.target.checked ? 'Room layout is on: a Layout step is added' : 'Room layout is off for this project'); });
$('#rmnew').addEventListener('click', () => { const n = $('#rmname').value.trim() || `Room ${S.rooms.length + 1}`; S.rooms.push(newRoom(n)); S.roomSel = S.rooms.length - 1; $('#rmname').value = ''; save(); renderClient(); });
$('#rmadd').addEventListener('change', e => { S.roomSel = +e.target.value; save(); });

/* ---------- project list ---------- */
function renderPlist() {
  /* empty jobs that were never filled in are dropped, except the open one */
  LIB.list = LIB.list.filter(p => { const empty = p.id !== LIB.cur && !(p.n | 0) && !p.client && (p.quick || /^(new project|project)?$/i.test(p.name || '')); if (empty) localStorage.removeItem(PK(p.id)); return !empty; });
  const shown = p => (p.n | 0) || p.client || !(p.quick || /^(new project|project)?$/i.test(p.name || ''));
  const card = p => `<div class="plcard${p.id === LIB.cur ? ' on' : ''}" data-id="${esc(p.id)}"><div><b>${esc(p.client || (/^(new project)?$/i.test(p.name || '') ? 'Project with no client yet' : p.name))}</b>${p.client && !/^(new project)?$/i.test(p.name || '') ? `<span class="pn">${esc(p.name)}</span>` : ''}<span class="meta">${esc(p.site || '')}${p.site ? ' · ' : ''}${(p.rooms || []).map(esc).join(', ')}</span><span class="meta">${p.n || 0} items · ${lkr(p.total || 0)} · ${esc(p.upd || '')}</span></div><div class="row"><button class="btn sm pri" data-pa="open">${p.id === LIB.cur ? 'Continue' : 'Open'}</button><button class="btn sm" data-pa="dup">Copy</button>${p.quick ? '<button class="btn sm" data-pa="send">Send to a project</button>' : ''}<button class="btn sm" data-pa="del">Delete</button></div></div>`;
  const jobs = LIB.list.filter(p => !p.quick && shown(p)), ideas = LIB.list.filter(p => p.quick && shown(p));
  $('#plist').innerHTML = jobs.map(card).join('') || '<p class="note">No projects yet. Tap New project or New design above.</p>';
  $('#qlist').innerHTML = ideas.map(card).join(''); $('#qlisth').hidden = !ideas.length;
}
function switchProject(id) { save(); if (id !== LIB.cur && !loadProject(id)) { toast('This project could not be opened: its saved data is missing.'); return; } lastSel = -1; B = null; P = E.compute(S); S.tab = 'proj'; S.sub.job = S.tab; full(); save(); window.scrollTo(0, 0); }
const plistClick = e => {
  const b = e.target.closest('[data-pa]'), card = e.target.closest('.plcard'); if (!card) return; const id = card.dataset.id, a = b ? b.dataset.pa : 'open';
  if (a === 'open') { if (LIB.list.some(x => x.id === id && x.quick)) openIdea(id); else switchProject(id); }
  if (a === 'send') { if (id !== LIB.cur) openIdea(id); sendToJob(); return; }
  if (a === 'dup') { save(); const d = localStorage.getItem(PK(id)), nid = E.uid(), src = LIB.list.find(x => x.id === id); if (!d) return; localStorage.setItem(PK(nid), d); LIB.list.unshift(Object.assign({}, src, { id: nid, name: src.name + ' copy' })); switchProject(nid); S.project = src.name + ' copy'; save(); renderProj(); }
  if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 3000); return; } localStorage.removeItem(PK(id)); localStorage.removeItem('spfs_scan_' + id); LIB.list = LIB.list.filter(x => x.id !== id);
    if (id === LIB.cur) { LIB.cur = null; if (!(LIB.list.length && loadProject(LIB.list[0].id))) newProject({}, true); lastSel = -1; B = null; P = E.compute(S); full(); }
    save(); renderPlist(); toast('Project deleted'); }
};
$('#plist').addEventListener('click', plistClick); $('#qlist').addEventListener('click', plistClick);
/* a new empty job: straight to its client details */
const blankJob = () => !S.cabs.length && !(S.quote || {}).client && /^(new project)?$/i.test(S.project || '');
$('#npblank').addEventListener('click', () => { if (!blankJob()) newProject({}); P = E.compute(S); S.tab = 'client'; S.sub.job = 'client'; full(); save(); window.scrollTo(0, 0); });
$('#npgo').addEventListener('click', () => {
  const client = $('#npclient').value.trim(), name = $('#npname').value.trim(), site = $('#npsite').value.trim(), rooms = $('#nprooms').value.split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  if (!client || !name) { $('#npmsg').textContent = 'Enter the client name and the project name.'; return; }
  newProject({ client, name, site, phone: $('#npphone') ? $('#npphone').value.trim() : '', rooms });
  ['#npclient', '#npname', '#npsite', '#nprooms', '#npphone'].forEach(s => { if ($(s)) $(s).value = ''; }); $('#npmsg').textContent = '';
  S.tab = 'proj'; S.sub.job = 'proj'; full(); save(); window.scrollTo(0, 0);
});
/* paint finish from words like "2K paint", "PU", "duco": the closest finish in Settings, or none */
function paintFor(text) {
  const t = String(text || ''), L = S.paints || [];
  if (!L.length || !/paint|\bpu\b|polyurethane|duco|lacquer|\b[12]k\b|spray|enamel|\bnc\b/i.test(t)) return 'none';
  const two = /\b2k\b|\bpu\b|polyurethane|high gloss/i.test(t);
  const hit = L.find(p => two ? /\b2k\b|\bpu\b/i.test(p.name) : /\b1k\b|\bnc\b|duco/i.test(p.name));
  return (hit || L[0]).id;
}
function newProject(o, nosave) {
  if (!nosave) save(); const q = S.quote || {}; S.useLayout = false; S.quick = null; S.prop = null; S.chat = null;
  LIB.cur = null; LIB.list.unshift({ id: E.uid() }); LIB.cur = LIB.list[0].id;
  S.project = o.name || 'New project'; S.site = o.site || ''; S.phone = o.phone || ''; S.notes = o.notes || ''; S.base = null; S.confirm = null; S.quote = { no: '', terms: q.terms, vat: q.vat, disc: '', addr: o.site || '', client: o.client || '' };
  S.rooms = (o.rooms && o.rooms.length ? o.rooms : ['Room 1']).map(newRoom); S.roomSel = 0; S.cabs = []; S.sel = 0; S.selSec = 0; S.selZone = 0; S.view3d = 'item';
  fixRooms(S); lastSel = -1; B = null;
}
$('#add2').addEventListener('click', () => { addItemKey($('#preset2').value); full(); });
$('#goboq').addEventListener('click', () => go('boq'));
$('#goai').addEventListener('click', () => openChat());
$('#additemai').addEventListener('click', () => openChat());
/* home: two ways in */
$('#stproj').addEventListener('click', () => { if (!blankJob()) newProject({}); P = E.compute(S); S.tab = 'client'; S.sub.job = 'client'; full(); save(); window.scrollTo(0, 0); });
$('#stdesign').addEventListener('click', () => { newProject({ name: 'New idea' }); S.quick = true; P = E.compute(S); full(); save(); openChat(); });
$('#stopen').addEventListener('click', () => go('plist'));
$('#plnewproj').addEventListener('click', () => $('#stproj').click());
$('#plnewdesign').addEventListener('click', () => $('#stdesign').click());

/* ---------- room plan ---------- */
function ensurePos() {
  const rm = S.room, mine = S.cabs.filter(c => c.room === rm.id), used = mine.filter(c => c.pos);
  let x = used.filter(c => !(+c.elev > 0)).reduce((m, c) => Math.max(m, c.pos.x + (+c.W) / 2), 0), xw = used.filter(c => +c.elev > 0).reduce((m, c) => Math.max(m, c.pos.x + (+c.W) / 2), 0), row = 0;
  mine.forEach(c => {
    if (c.pos) return;
    const isWall = (c.kind || 'cabinet') === 'cabinet' && +c.D <= 380 && +c.H <= 1000;
    if (isWall) { c.elev = c.elev || 1450; c.pos = { x: xw + (+c.W) / 2, y: (+c.D) / 2, r: 0 }; xw += +c.W; return; }
    if (x + (+c.W) > +rm.W) { x = 0; row += 900; }
    c.pos = { x: x + (+c.W) / 2, y: (+c.D) / 2 + row, r: 0 }; x += +c.W;
  });
}
function renderRoom() {
  ensurePos();
  $('#roomtabs').innerHTML = S.rooms.map((r, i) => `<button class="chip${i === S.roomSel ? ' on' : ''}" data-ri="${i}">${esc(r.name)} <small>${S.cabs.filter(c => c.room === r.id).length}</small></button>`).join('') + '<button class="chip add" data-ri="new">+ Room</button>';
  $('#roomplan').innerHTML = V.roomPlan(S, S.sel, true);
  const rm = S.room, c0 = cab(), c = c0 && c0.room === rm.id ? c0 : null;
  $('#roomsel').innerHTML = c ? `<p><b>${esc(c.name)}</b> · ${esc(c.W)} × ${esc(c.D)} mm</p><div class="set"><label>Height above floor (mm)<input type="number" id="relev" value="${esc(c.elev || 0)}"></label><label>From left wall (centre)<input type="number" id="rpx" value="${Math.round(c.pos ? c.pos.x : 0)}"></label><label>From back wall (centre)<input type="number" id="rpy" value="${Math.round(c.pos ? c.pos.y : 0)}"></label><label>Angle (°)<input type="number" id="rpr" step="1" value="${Math.round(c.pos ? c.pos.r || 0 : 0)}"></label></div><div class="row"><button class="btn" data-r="-90">↺ Turn</button><button class="btn" data-r="90">↻ Turn</button><button class="btn" id="redit">Design</button><button class="btn" id="rdrop">Take out of room</button></div>` : '<p class="note">Tap an item on the plan to move or turn it.</p>';
  $('#roomset').innerHTML = `<label>Room name<input type="text" data-rs="name" value="${esc(rm.name)}"></label>` + [['W', 'Room width (mm)'], ['D', 'Room depth (mm)'], ['H', 'Ceiling height (mm)']].map(([k, l]) => `<label>${l}<input type="number" data-rs="${k}" value="${esc(rm[k])}"></label>`).join('') + (S.rooms.length > 1 ? '<button class="btn sm" id="rmdel">Delete this room</button>' : '');
  $('#roomopen').innerHTML = `<div class="olist">${(rm.open || []).map((o, i) => `<div class="set"><label>Type<select data-ro="${i}" data-k="type"><option value="door"${o.type === 'door' ? ' selected' : ''}>Door</option><option value="window"${o.type === 'window' ? ' selected' : ''}>Window</option></select></label><label>Wall<select data-ro="${i}" data-k="wall">${[['N', 'Back'], ['S', 'Front'], ['W', 'Left'], ['E', 'Right']].map(([v, l]) => `<option value="${v}"${o.wall === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label>From corner (mm)<input type="number" data-ro="${i}" data-k="x" value="${esc(o.x)}"></label><label>Width (mm)<input type="number" data-ro="${i}" data-k="w" value="${esc(o.w)}"></label><button class="btn sm" data-rdel="${i}">Remove</button></div>`).join('')}</div>`;
}
const svgPt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
let drag = null;
// Turning: drag the red knob round the item to any angle, live as you drag.
let turn = null;
// Any angle, in whole degrees. It clicks onto 0°, 45°, 90°… when within 4° of one, so square placing stays easy.
const normAng = a => ((Math.round(a) % 360) + 360) % 360;
const turnTo = (c, p) => { const a = Math.atan2(p.y - c.pos.y, p.x - c.pos.x) * 180 / Math.PI - 90, k = Math.round(a / 45) * 45; return normAng(Math.abs(a - k) <= 4 ? k : a); };
$('#roomplan').addEventListener('pointerdown', e => {
  const h = e.target.closest('.rot'); if (!h) return; const i = +h.closest('.it').dataset.i;
  turn = { i, r0: S.cabs[i].pos.r || 0 }; $('#rplan').setPointerCapture(e.pointerId); e.preventDefault(); e.stopImmediatePropagation();
}, true);
$('#roomplan').addEventListener('pointermove', e => {
  if (!turn) return; const c = S.cabs[turn.i], r = turnTo(c, svgPt($('#rplan'), e)); if (r === (c.pos.r || 0)) return;
  c.pos.r = r; keepIn(c);
  const g = $(`#rplan .it[data-i="${turn.i}"]`); if (g) g.setAttribute('transform', `translate(${c.pos.x} ${c.pos.y}) rotate(${r})`);
  if ($('#rpr')) { $('#rpr').value = r; $('#rpx').value = Math.round(c.pos.x); $('#rpy').value = Math.round(c.pos.y); }
  const lab = $('#rplan .rotlab'); if (lab) { lab.textContent = r + '°'; lab.setAttribute('transform', lab.getAttribute('transform').replace(/rotate\([^)]*\)/, `rotate(${-r})`)); }
}, true);
const endTurn = e => { if (!turn) return; turn = null; save(); renderRoom(); e.stopImmediatePropagation(); };
$('#roomplan').addEventListener('pointerup', endTurn, true); $('#roomplan').addEventListener('pointercancel', endTurn, true);
// After a turn, keep the item inside the room walls.
const halfOf = c => { const f = V.footprint(+c.W || 0, +c.D || 0, c.pos.r); return { hx: f.bw / 2, hy: f.bd / 2 }; };
function keepIn(c) { const rm = S.room, { hx, hy } = halfOf(c); c.pos.x = Math.min(Math.max(c.pos.x, hx), Math.max(hx, rm.W - hx)); c.pos.y = Math.min(Math.max(c.pos.y, hy), Math.max(hy, rm.D - hy)); }
$('#roomplan').addEventListener('pointerdown', e => {
  const g = e.target.closest('.it'); if (!g) return; const i = +g.dataset.i, c = S.cabs[i], svg = $('#rplan'), p = svgPt(svg, e);
  if (S.sel !== i) { S.sel = i; S.selSec = 0; S.selZone = 0; renderChips(); renderForm(); B = E.build(cab(), S); renderRoom(); }
  drag = { i, dx: p.x - c.pos.x, dy: p.y - c.pos.y, g: $(`#rplan .it[data-i="${i}"]`) }; $('#rplan').setPointerCapture(e.pointerId); e.preventDefault();
});
$('#roomplan').addEventListener('pointermove', e => {
  if (!drag) return; const c = S.cabs[drag.i], svg = $('#rplan'), p = svgPt(svg, e), rm = S.room, { hx, hy } = halfOf(c);
  let x = Math.round((p.x - drag.dx) / 10) * 10, y = Math.round((p.y - drag.dy) / 10) * 10, snap = 80;
  if (Math.abs(x - hx) < snap) x = hx; if (Math.abs(x + hx - rm.W) < snap) x = rm.W - hx;
  if (Math.abs(y - hy) < snap) y = hy; if (Math.abs(y + hy - rm.D) < snap) y = rm.D - hy;
  S.cabs.forEach((o, j) => { if (j === drag.i || !o.pos || o.room !== c.room || (+o.elev > 0) !== (+c.elev > 0)) return; const ox = halfOf(o).hx; if (Math.abs((x - hx) - (o.pos.x + ox)) < snap) x = o.pos.x + ox + hx; if (Math.abs((x + hx) - (o.pos.x - ox)) < snap) x = o.pos.x - ox - hx; });
  c.pos.x = x; c.pos.y = y; drag.g.setAttribute('transform', `translate(${x} ${y}) rotate(${c.pos.r || 0})`);
});
const endDrag = () => { if (!drag) return; drag = null; save(); renderRoom(); };
$('#roomplan').addEventListener('pointerup', endDrag); $('#roomplan').addEventListener('pointercancel', endDrag);
$('#roomsel').addEventListener('click', e => {
  const c = cab(); if (!c) return; const r = e.target.closest('[data-r]');
  if (r) { c.pos.r = normAng((c.pos.r || 0) + +r.dataset.r); keepIn(c); save(); renderRoom(); return; }
  if (e.target.id === 'redit') { S.tab = 'design'; S.view3d = 'item'; lastSel = -1; full(); window.scrollTo(0, 0); }
  if (e.target.id === 'rdrop') { c.pos = null; c.elev = 0; save(); renderRoom(); }
});
$('#roomsel').addEventListener('input', e => { const c = cab(); if (!c || !c.pos) return; const v = +e.target.value || 0; if (e.target.id === 'relev') c.elev = v; if (e.target.id === 'rpx') c.pos.x = v; if (e.target.id === 'rpy') c.pos.y = v; if (e.target.id === 'rpr') { c.pos.r = normAng(v); keepIn(c); } save(); $('#roomplan').innerHTML = V.roomPlan(S, S.sel, true); });
$('#roomset').addEventListener('input', e => { const k = e.target.dataset.rs; if (!k) return; if (k === 'name') { S.room.name = e.target.value; save(); $('#roomtabs .chip.on').firstChild.textContent = e.target.value + ' '; return; } S.room[k] = Math.max(500, +e.target.value || 0); save(); $('#roomplan').innerHTML = V.roomPlan(S, S.sel, true); });
$('#roomopen').addEventListener('input', e => { const i = e.target.dataset.ro; if (i == null) return; const o = S.room.open[+i], k = e.target.dataset.k; o[k] = (k === 'x' || k === 'w') ? (+e.target.value || 0) : e.target.value; save(); $('#roomplan').innerHTML = V.roomPlan(S, S.sel, true); });
$('#roomopen').addEventListener('click', e => { const i = e.target.dataset.rdel; if (i == null) return; S.room.open.splice(+i, 1); save(); renderRoom(); });
$('#roomtabs').addEventListener('click', e => { const b = e.target.closest('[data-ri]'); if (!b) return; if (b.dataset.ri === 'new') { S.rooms.push(newRoom(`Room ${S.rooms.length + 1}`)); S.roomSel = S.rooms.length - 1; } else S.roomSel = +b.dataset.ri; lastSel = -1; save(); renderRoom(); });
$('#roomset').addEventListener('click', e => { if (e.target.id !== 'rmdel') return; const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again: items move to the first room'; return; } const id = S.room.id; S.rooms.splice(S.roomSel, 1); S.roomSel = 0; S.cabs.forEach(c => { if (c.room === id) { c.room = S.rooms[0].id; c.pos = null; c.elev = 0; } }); save(); renderRoom(); });
$('#addopen').addEventListener('click', () => { S.room.open = S.room.open || []; S.room.open.push({ wall: 'N', x: 300, w: 900, type: 'window' }); save(); renderRoom(); });
$('#room3d').addEventListener('click', () => { S.view3d = 'room'; S.tab = 'design'; lastSel = -1; renderTabs(); $('#vroom').textContent = 'Item'; scene3d(); save(); window.scrollTo(0, 0); });

/* ---------- client BOQ import ---------- */
let boqRows = [], boqMap = {}, boqFiles = [], boqOpenAdd = '';
const typeOpts = sel => SPB.TYPES.concat(boqRows.some(r => r.type === 'ai') ? [['ai', 'AI design']] : []).map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`).join('');
const specTxt = sp => sp ? (sp.text && sp.text.length < 70 ? sp.text : [sp.t ? sp.t + ' mm' : '', sp.board, sp.finish].filter(Boolean).join(' ')) : '';
const cleanSpec = sp => sp && (sp.board || sp.finish) ? { board: sp.board || '', t: +sp.t || 0, finish: sp.finish || '', text: specTxt(sp) } : null;
function boqSpecs() {
  const m = new Map();
  boqRows.filter(r => r.on && r.type !== 'skip').forEach(r => [r.spec, r.fspec].forEach(sp => { const k = SPB.specKey(sp); if (k && !m.has(k)) m.set(k, sp); }));
  m.forEach((sp, k) => { if (!(k in boqMap)) { const mm = SPB.matchMat(sp, S.mats); boqMap[k] = mm ? mm.id : ''; } });
  return [...m.entries()];
}
function renderBoq() {
  const n = boqRows.filter(r => r.on && r.type !== 'skip').length, specs = boqSpecs();
  const mrow = ([k, sp]) => {
    const mm = SPB.matchMat(sp, S.mats), cur = boqMap[k], exact = mm && mm.exact && mm.id === cur;
    const st = exact ? '<span class="mstat ok">In stock</span>' : cur ? '<span class="mstat no">Near match, please check</span>' : '<span class="mstat no">Not in your stock</span>';
    const nm = [sp.board ? sp.board.replace(/^./, c => c.toUpperCase()) : 'Board', sp.t || '', sp.finish].filter(Boolean).join(' ');
    return `<tr class="mrow"><td data-l="BOQ spec"><b>${esc(specTxt(sp))}</b></td><td data-l="Use from stock"><select data-bm="${esc(k)}"><option value="">Not chosen</option>${S.mats.map(m => `<option value="${esc(m.id)}"${m.id === cur ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></td><td data-l="Status">${st}${exact ? '' : ` <button class="btn sm" data-bnew="${esc(k)}">Add to stock</button>`}</td></tr>${boqOpenAdd === k ? `<tr><td colspan="3"><div class="matsug"><p class="note">Add this material to your stock. Fill in what the BOQ does not say, mainly the price per sheet from your supplier.</p><div class="set"><label>Name<input id="nm_name" value="${esc(nm)}"></label><label>Thickness (mm)<input type="number" id="nm_t" value="${sp.t || 18}"></label><label>Sheet length (mm)<input type="number" id="nm_L" value="2440"></label><label>Sheet width (mm)<input type="number" id="nm_W" value="1220"></label><label>Price per sheet (Rs.)<input type="number" id="nm_p" placeholder="needed"></label><label>Edge band per metre (Rs.)<input type="number" id="nm_e" value="50"></label></div><div class="row"><button class="btn pri" data-bsave="${esc(k)}">Save to stock</button><button class="btn" data-bcancel="1">Cancel</button></div><p class="note" id="nm_msg" role="status"></p></div></td></tr>` : ''}`;
  };
  const rooms = [...new Set(S.rooms.map(r => r.name).concat(boqRows.map(r => r.room).filter(Boolean)))];
  $('#boqlist').innerHTML = boqRows.length ? `${specs.length ? `<div class="card"><h2 class="h3">Materials the BOQ asks for</h2><p class="note">Each specification is matched to your material stock. Choose the board to use, or add a new one to the stock.</p><div class="scroll"><table class="boqt resp"><thead><tr><th>BOQ specification</th><th>Use from stock</th><th>Status</th></tr></thead><tbody>${specs.map(mrow).join('')}</tbody></table></div></div>` : ''}
<div class="card"><h2 class="h3">Furniture items</h2><p class="note">${boqRows.length} BOQ lines read, ${n} chosen as furniture. Blank sizes use the standard size for that type.</p><datalist id="boqrooms">${rooms.map(r => `<option value="${esc(r)}">`).join('')}</datalist><div class="scroll"><table class="boqt resp"><thead><tr><th></th><th>Ref</th><th>BOQ line</th><th>Room</th><th>Make as</th><th>Name</th><th class="n">W</th><th class="n">H</th><th class="n">D</th><th class="n">Qty</th><th>Material</th></tr></thead><tbody>${boqRows.map((r, i) => `<tr class="${r.on && r.type !== 'skip' ? '' : 'off'}"><td class="ck"><input type="checkbox" data-b="${i}" data-k="on"${r.on ? ' checked' : ''} aria-label="Use this line"></td><td class="rf">${esc(r.ref)}</td><td class="d">${esc(r.desc)}</td><td data-l="Room"><input data-b="${i}" data-k="room" list="boqrooms" value="${esc(r.room || '')}" placeholder="${esc(S.room.name)}" style="width:120px"></td><td data-l="Make as"><select data-b="${i}" data-k="type">${typeOpts(r.type)}</select></td><td data-l="Name"><input data-b="${i}" data-k="name" value="${esc(r.name)}" style="width:170px"></td>${['W', 'H', 'D'].map(k => `<td data-l="${k}"><input type="number" data-b="${i}" data-k="${k}" value="${r[k] || ''}" placeholder="std" style="width:80px"></td>`).join('')}<td data-l="Qty"><input type="number" data-b="${i}" data-k="qty" value="${r.qty}" style="width:64px"></td><td class="d" data-l="Material">${esc([specTxt(r.spec), r.fspec ? 'fronts ' + specTxt(r.fspec) : ''].filter(Boolean).join(' · ')) || '—'}</td></tr>`).join('')}</tbody></table></div><div class="row"><button class="btn pri" id="boqadd">Add ${n} item${n === 1 ? '' : 's'} to the project</button></div></div>` : '';
}
async function readBoqFile(f) {
  const name = f.name.toLowerCase();
  if (/\.(xlsx|xls)$/.test(name)) {
    await loadScript('vendor/xlsx.full.min.js');
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    let rows = []; wb.SheetNames.forEach(sn => { rows = rows.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: false, defval: '' })); });
    return SPB.rowsFromTable(rows);
  }
  const text = await f.text();
  return /[,;\t]/.test(text.split('\n')[0]) ? SPB.rowsFromTable(SPB.parseCSV(text)) : SPB.rowsFromText(text);
}
const fileURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Could not read ' + f.name)); r.readAsDataURL(f); });
const isAiFile = f => /\.(pdf|jpe?g|png|webp|heic)$/i.test(f.name) || /^image\/|pdf$/.test(f.type || '');
async function boqPick(files) {
  files = [...(files || [])]; if (!files.length) return;
  const ai = files.filter(isAiFile), tab = files.filter(f => !isAiFile(f));
  try {
    if (tab.length) { let rows = []; for (const f of tab) rows = rows.concat(await readBoqFile(f)); boqRows = SPB.propose(rows); boqMap = {}; $('#boqtext').value = rows.map(r => `${r.ref} ${r.desc}  ${r.unit} ${r.qty}`.trim()).join('\n'); $('#boqmsg').textContent = `Read ${tab.map(f => f.name).join(', ')}: ${rows.length} lines.`; renderBoq(); }
    if (ai.length) {
      boqFiles = [];
      for (const f of ai.slice(0, 6)) {
        if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) { if (f.size > 12e6) throw new Error(`${f.name} is larger than 12 MB. Send fewer pages.`); boqFiles.push(await fileURL(f)); }
        else { const u = URL.createObjectURL(f); boqFiles.push(await shrink(u, 2000)); URL.revokeObjectURL(u); }
      }
      $('#boqmsg').textContent = `${ai.length} photo/PDF file${ai.length === 1 ? '' : 's'} ready. These are read by the AI.`;
      await boqAI();
    }
  } catch (err) { $('#boqmsg').textContent = 'Could not read that file: ' + err.message; }
}
['#boqfile', '#boqcam'].forEach(s => $(s).addEventListener('change', async e => { await boqPick(e.target.files); e.target.value = ''; }));
$('#boqread').addEventListener('click', () => { const t = $('#boqtext').value.trim(); if (!t) { $('#boqmsg').textContent = 'Paste BOQ lines or choose a file first.'; return; } const rows = /\t/.test(t) ? SPB.rowsFromTable(SPB.parseCSV(t)) : SPB.rowsFromText(t); boqRows = SPB.propose(rows); boqMap = {}; $('#boqmsg').textContent = `${rows.length} lines read.`; renderBoq(); });
$('#boqlist').addEventListener('input', e => {
  const i = e.target.dataset.b, k = e.target.dataset.k; if (i == null) return; const r = boqRows[+i];
  r[k] = e.target.type === 'checkbox' ? e.target.checked : (k === 'W' || k === 'H' || k === 'D' || k === 'qty') ? Math.max(0, +e.target.value || 0) : e.target.value;
  if (k === 'type' && r.type !== 'skip') r.on = true; if (k === 'on' || k === 'type') renderBoq();
});
$('#boqlist').addEventListener('change', e => { const k = e.target.dataset.bm; if (k == null) return; boqMap[k] = e.target.value; renderBoq(); });
$('#boqlist').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.bnew) { boqOpenAdd = t.dataset.bnew; renderBoq(); return; }
  if (t.dataset.bcancel) { boqOpenAdd = ''; renderBoq(); return; }
  if (t.dataset.bsave) {
    const price = +$('#nm_p').value || 0; if (!price) { $('#nm_msg').textContent = 'Enter the price per sheet.'; return; }
    const m = { id: 'm' + E.uid(), name: $('#nm_name').value.trim() || 'New board', t: +$('#nm_t').value || 18, L: +$('#nm_L').value || 2440, W: +$('#nm_W').value || 1220, price, edge: +$('#nm_e').value || 0, grain: /ply|veneer|walnut|oak|teak|wood/i.test($('#nm_name').value), col: /white|ivory|cream/i.test($('#nm_name').value) ? '#eeebe3' : /walnut|teak|wenge/i.test($('#nm_name').value) ? '#8a5a3a' : '#d9b47e' };
    S.mats.push(m); boqMap[t.dataset.bsave] = m.id; boqOpenAdd = ''; save(); renderSet(); renderBoq(); return;
  }
  if (t.id !== 'boqadd') return;
  let n = 0; const before = S.rooms.length;
  boqRows.filter(r => r.on && r.type !== 'skip').forEach(r => {
    let c;
    if (r.type === 'ai' && r.json) c = E.normalize(E.clone(r.json));
    else if (r.type === 'shelf') { c = E.newCab('pantry'); c.cols = [{ w: 0, zones: [E.Z('open', 0, 4, 0)] }]; }
    else c = FM.FPRE[r.type] ? FM.newItem(r.type) : E.newCab(r.type);
    if (r.W) c.W = r.W; if (r.H) c.H = r.H; if (r.D) c.D = r.D; if (r.seats && c.kind === 'uph') c.n = r.seats;
    const cm = boqMap[SPB.specKey(r.spec)], fm = boqMap[SPB.specKey(r.fspec)];
    if (isCab(c)) { if (cm) { c.carc = cm; c.door = cm; } if (fm) c.door = fm; }
    else if (c.kind === 'steel' && (fm || cm)) c.topMat = fm || cm;
    const rn = String(r.room || '').trim(); let room = rn ? S.rooms.find(x => x.name.toLowerCase() === rn.toLowerCase()) : S.room;
    if (!room) { room = newRoom(rn); S.rooms.push(room); }
    c.room = room.id;
    c.qty = Math.max(1, r.qty | 0); c.name = ((r.ref ? r.ref + ' ' : '') + (r.name || c.name)).slice(0, 80); c.boq = r.ref;
    if (r.notes) c.notes = r.notes;
    if (isCab(c)) c.paint = paintFor([r.fspec && r.fspec.finish, r.spec && r.spec.finish, r.notes, r.desc].join(' '));
    const runs = isCab(c) && /^(base|basedrw|wall|pantry)$/.test(r.type) && +c.W > 1200 ? Math.ceil(+c.W / 900) : 1;
    if (runs > 1) { const w = Math.round(+c.W / runs); for (let k = 0; k < runs; k++) { const u = E.clone(c); u.id = E.uid(); u.W = w; u.name = `${c.name} (${k + 1}/${runs})`; S.cabs.push(u); n++; } return; }
    S.cabs.push(c); n++;
  });
  if (S.rooms.length > before) { const e0 = S.rooms.filter(r => /^Room \d+$/.test(r.name) && !S.cabs.some(c => c.room === r.id)); if (e0.length < S.rooms.length) e0.forEach(r => S.rooms.splice(S.rooms.indexOf(r), 1)); S.roomSel = Math.min(S.roomSel, S.rooms.length - 1); }
  const nr = S.rooms.length - before;
  S.sel = S.cabs.length - 1; boqRows = []; boqMap = {}; boqFiles = []; renderBoq(); $('#boqmsg').textContent = `Added ${n} item${n === 1 ? '' : 's'}${nr ? ` and ${nr} room${nr === 1 ? '' : 's'}` : ''}. Check each one in Design.`;
  S.tab = 'proj'; S.sub.job = 'proj'; full(); save();
});
async function boqAI() {
  const cfg = aiCfg(), t = $('#boqtext').value.trim();
  if (!t && !boqFiles.length) { $('#boqmsg').textContent = 'Choose a BOQ file, take a photo, or paste the lines first.'; return; }
  if (!cfg.url || !cfg.key) { $('#boqmsg').textContent = 'Photos and PDFs are read by the AI. Set up the AI server in More → Settings first. Excel, CSV and pasted text work without it.'; return; }
  $('#boqmsg').textContent = 'The AI is reading the BOQ… this can take up to a minute for several pages.'; $('#boqai').disabled = true;
  try {
    const body = { text: t.slice(0, 30000), files: boqFiles, boards: S.mats.map(m => ({ id: m.id, name: m.name, t: m.t })) };
    const r = await fetch(cfg.url.replace(/\/+$/, '') + '/boq', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Key': cfg.key }, body: JSON.stringify(body) });
    if (r.status === 404) throw new Error('your AI server is the older version. Update the worker code in Cloudflare (see docs/ai-setup.md).');
    const d = await r.json().catch(() => ({})); if (!r.ok || d.error) throw new Error(d.error || `Server error ${r.status}`);
    useBoqAI(d);
    $('#boqmsg').textContent = (d.message || '') + ` ${boqRows.length} lines read.`; renderBoq();
  } catch (err) { $('#boqmsg').textContent = 'AI reading failed: ' + err.message; }
  $('#boqai').disabled = false;
}
function useBoqAI(d) {
    const okT = new Set(SPB.TYPES.map(x => x[0]));
    boqRows = (d.items || []).map((x, i) => ({ i, on: x.type !== 'skip', type: okT.has(x.type) ? x.type : 'skip', ref: String(x.ref || ''), desc: String(x.desc || ''), room: String(x.room || ''), name: String(x.name || x.desc || '').slice(0, 60), qty: Math.max(1, Math.round(+x.qty || 1)), W: +x.W || 0, H: +x.H || 0, D: +x.D || 0, seats: +x.seats || 0, spec: cleanSpec(x.carcass), fspec: cleanSpec(x.front), notes: x.notes || '' }));
    boqRows.forEach(r => { if (r.fspec && SPB.specKey(r.fspec) === SPB.specKey(r.spec)) r.fspec = null; if (!r.spec && r.fspec) { r.spec = r.fspec; r.fspec = null; } });
    boqMap = {};
    if (d.client && !(S.quote || {}).client) { S.quote = S.quote || {}; S.quote.client = d.client; }
    if (d.site && !S.site) S.site = d.site;
    if (d.phone && !S.phone) S.phone = d.phone;
    save();
}
$('#boqai').addEventListener('click', boqAI);


/* ---------- design ideas (Pinterest) and pictures shared to the app ---------- */
const IDEAS = [['Sofa', 'modern 3 seater sofa design'], ['L sofa', 'modern L shape sofa design'], ['Armchair', 'modern accent armchair design'], ['Bed', 'modern bed design with headboard'], ['Wardrobe', 'modern wardrobe design'], ['Pantry', 'modern pantry cupboard design'], ['Kitchen', 'modern kitchen cabinet design'], ['TV unit', 'modern tv unit design'], ['Dining table', 'steel frame dining table design'], ['Coffee table', 'metal frame coffee table design'], ['Office', 'modern office workstation design'], ['Outdoor', 'outdoor garden furniture set design']];
const pinURL = q => 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(q);
/* real links, not window.open: phones open them reliably (in the Pinterest app when it is installed) */
$('#ideachips').innerHTML = IDEAS.map(([l, q], i) => `<a class="chip" data-idea="${i}" href="${pinURL(q)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('');
$('#ideachips').addEventListener('click', e => { const b = e.target.closest('[data-idea]'); if (!b) return; S.idea = IDEAS[+b.dataset.idea][0]; save(); });
const setIdeaLink = () => { const q = $('#ideaq').value.trim(); $('#ideago').href = pinURL(q || 'modern furniture design'); };
$('#ideaq').addEventListener('input', setIdeaLink); setIdeaLink();
$('#ideago').addEventListener('click', () => { const q = $('#ideaq').value.trim(); if (q) { S.idea = q; save(); } });
$('#ideaq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#ideago').click(); } });
const ideaPrompt = extra => `Make this ${S.idea ? S.idea.toLowerCase() : 'furniture'} design from the picture as an editable item. Match its look and proportions.${extra ? ' ' + extra : ''}`;
async function takeShared() {
  if (!/[?&]shared=1/.test(location.search)) return;
  history.replaceState(null, '', location.pathname);
  S.tab = 'ai'; S.view3d = 'item'; renderTabs();
  try {
    const c = await caches.open('spfs-share'), mr = await c.match('shared/meta'), meta = mr ? await mr.json() : { n: 0 };
    const got = [];
    for (let i = 0; i < Math.min(4, meta.n || 0); i++) { const r = await c.match(`shared/${i}`); if (!r) continue; const u = URL.createObjectURL(await r.blob()); try { got.push(await shrink(u, 1280)); } finally { URL.revokeObjectURL(u); } }
    for (const k of await c.keys()) await c.delete(k);
    const words = [meta.title, meta.text].filter(x => x && !/^https?:/.test(x)).join(' ').slice(0, 200);
    $('#aimodes [data-mode="new"]').click();
    if (got.length) {
      aiImgs = got; renderThumbs(); $('#aitext').value = ideaPrompt(words ? `(Shared with: ${words})` : '');
      $('#aistat').textContent = 'Picture received. Add sizes if you know them (e.g. width 2100), then tap Send to AI.'; $('#aisend').classList.add('pulse');
    } else if (meta.url || /https?:/.test(meta.text || '')) {
      $('#aistat').textContent = 'Only a link came, not the picture. In Pinterest open the design, tap ⋯ → Download image (or take a screenshot), then share that picture to SP Studio.';
    }
  } catch (err) { $('#aistat').textContent = 'The shared picture could not be opened. Use the Photo button instead.'; }
  window.scrollTo(0, 0);
}
$('#aisend').addEventListener('click', () => $('#aisend').classList.remove('pulse'));
takeShared();

/* offline app: register the service worker where the page allows it */
const APPV = 'v32';
$('.brand span').textContent = 'Furniture design · ' + APPV;
try {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    /* when a new version has been downloaded, reload once so the phone runs it straight away */
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; save(); location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(r => { r.update().catch(() => {}); }).catch(() => {});
  }
} catch (e) { /* not allowed here */ }

// Phones: hide the bottom bar while the keyboard is open, so it does not cover the field being typed in.
const isTyping = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'color', 'button', 'range'].includes(el.type)));
document.addEventListener('focusin', e => { if (isTyping(e.target)) document.body.classList.add('kb'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!isTyping(document.activeElement)) document.body.classList.remove('kb'); }, 80));

/* ---------- the job, step by step ---------- */
// Design changes are tried first: the 3D, drawings and price update at once, but the change only counts when Apply is tapped.
function sigOf(c) { const o = E.clone(c); ['pos', 'elev', 'room', 'roomName', 'id'].forEach(k => { delete o[k]; }); return JSON.stringify(o); }
function itemId(c) { return c.id || 'i' + S.cabs.indexOf(c); }
function ensureBase() { const c = cab(); if (!c) { S.base = null; return; } if (!S.base || S.base.id !== itemId(c)) S.base = { id: itemId(c), obj: E.clone(c), sig: sigOf(c), price: P && P.cabPrice[S.sel] ? P.cabPrice[S.sel].total : 0 }; }
function pending() { const c = cab(); return !!(c && S.base && S.base.id === itemId(c) && sigOf(c) !== S.base.sig); }
function pendIdx() { return pending() ? S.sel : -1; }
function applyChanges() { S.base = null; ensureBase(); save(); renderNext(); toast('Changes applied'); }
function undoChanges() {
  const c = cab(); if (!c || !S.base) return; const keep = { id: c.id, pos: c.pos, elev: c.elev, room: c.room };
  S.cabs[S.sel] = Object.assign(E.normalize(E.clone(S.base.obj)), keep); clampSel(); lastSel = -1; full(); toast('Changes undone');
}
function ask(title, text, buttons) {
  $('#asktitle').textContent = title; $('#asktext').textContent = text;
  $('#askbtns').innerHTML = buttons.map((b, i) => `<button class="btn${b.pri ? ' pri' : ''}" data-ab="${i}">${esc(b.label)}</button>`).join('');
  $('#askbox').hidden = false;
  $('#askbtns').onclick = e => { const b = e.target.closest('[data-ab]'); if (!b) return; $('#askbox').hidden = true; const f = buttons[+b.dataset.ab].go; if (f) f(); };
}
$('#askbox').addEventListener('click', e => { if (e.target.id === 'askbox') $('#askbox').hidden = true; });
function askPending(then) {
  const c = cab();
  ask(`${c.name}: changes not applied`, 'Apply the changes, or undo them and keep the item as it was?', [
    { label: 'Undo changes', go: () => { undoChanges(); then(); } },
    { label: 'Apply', pri: true, go: () => { applyChanges(); then(); } }]);
}
let toastT = 0;
function toast(t) { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }

// Confirming fixes the design; any later change to items, layout or rooms shows that it needs confirming again.
function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); }
function projSig() { return hash(JSON.stringify([S.cabs.map(c => [sigOf(c), c.room, c.pos, +c.elev || 0]), S.rooms.map(r => [r.id, r.W, r.D, r.H])])); }
function confirmed() { return !!(S.confirm && S.confirm.sig === projSig()); }
function changedSince() { return !!(S.confirm && !confirmed()); }
function stepDone(t) {
  const n = S.cabs.length;
  if (t === 'client') return !!(S.project && (S.quote || {}).client);
  if (t === 'proj') return n > 0;
  if (t === 'design') return n > 0 && !pending();
  if (t === 'room') return !layoutOn() || (n > 0 && S.cabs.every(c => c.pos));
  if (t === 'confirm') return n > 0 && confirmed();
  return false;
}

// The bar above the bottom menu: Apply / Undo while a change is open, otherwise Back and Next.
function updateSteps() { document.querySelectorAll('#subnav.stepper .st').forEach(b => { const t = b.dataset.t, d = stepDone(t), w = t === 'confirm' && changedSince(); b.classList.toggle('done', d); b.classList.toggle('warn', !!w); b.querySelector('i').textContent = d ? '✓' : w ? '!' : steps().indexOf(t) + 1; }); }
function renderNext() {
  updateSteps();
  const bar = $('#nextbar'), t = S.tab;
  let html = '';
  if (t === 'design' && pending()) {
    const now = P && P.cabPrice[S.sel] ? P.cabPrice[S.sel].total : 0, was = S.base.price || 0, d = now - was;
    html = `<div class="nbmsg"><b>Changes not applied</b><span>${lkr(was)} → ${lkr(now)}${d ? ` (${d > 0 ? '+' : '−'}${lkr(Math.abs(d)).slice(4)})` : ''}</span></div><button class="btn" data-nb="undo">Undo</button><button class="btn pri" data-nb="apply">Apply</button>`;
  } else if (t === 'boq') {
    html = `<button class="btn nbback" data-nb="proj">← Items</button>`;
  } else if (t === 'client') {
    html = `<button class="btn pri nbgo" data-nb="proj">Done: back to Items</button>`;
  } else if (t === 'design') {
    const nx = steps()[steps().indexOf('proj') + 1];
    html = `<button class="btn nbback" data-nb="proj" aria-label="Back to Items">←</button><button class="btn pri nbgo" data-nb="${nx}">Next: ${STEPN[nx]} →</button>`;
  } else if (steps().includes(t) && t !== 'out') {
    const L = steps(), i = L.indexOf(t), prev = L[i - 1], next = L[i + 1];
    let main = `<button class="btn pri nbgo" data-nb="${next}">Next: ${STEPN[next]} →</button>`;
    if (t === 'confirm' && !confirmed()) main = `<button class="btn pri nbgo" data-nb="confirm-do"${!S.cabs.length || pending() ? ' disabled' : ''}>${changedSince() ? 'Confirm again' : 'Confirm design'}</button>`;
    if (t === 'proj' && !S.cabs.length) main = `<button class="btn pri nbgo" data-nb="add">Add the first item</button>`;
    html = `${prev ? `<button class="btn nbback" data-nb="${prev}" aria-label="Back to ${STEPN[prev]}">←</button>` : ''}${main}`;
  }
  bar.innerHTML = html; bar.hidden = !html; document.body.classList.toggle('hasnext', !!html);
}
$('#nextbar').addEventListener('click', e => {
  const b = e.target.closest('[data-nb]'); if (!b || b.disabled) return; const a = b.dataset.nb;
  if (a === 'apply') return applyChanges();
  if (a === 'undo') return undoChanges();
  if (a === 'confirm-do') return doConfirm();
  if (a === 'add') { $('#preset2').focus(); return; }
  if (a === 'design' && S.cabs.length) { S.view3d = 'item'; lastSel = -1; }
  go(a);
});

// Step 1: client and rooms
function renderClient() {
  document.querySelectorAll('#t-client [data-p]').forEach(el => { const k = el.dataset.p; if (document.activeElement === el) return; el.value = k === 'client' ? ((S.quote || {}).client || '') : (S[k] || ''); });
  $('#uselay').checked = layoutOn();
  $('#roomlist').innerHTML = S.rooms.map((r, i) => { const n = S.cabs.filter(c => c.room === r.id).length; return `<div class="rrow"><input type="text" data-rn="${i}" value="${esc(r.name)}" aria-label="Area name"><span class="meta">${n} item${n === 1 ? '' : 's'}</span>${S.rooms.length > 1 ? `<button class="btn sm" data-rx="${i}" aria-label="Remove ${esc(r.name)}">Remove</button>` : ''}</div>`; }).join('');
}
$('#roomlist').addEventListener('input', e => { const i = e.target.dataset.rn; if (i == null) return; S.rooms[+i].name = e.target.value; save(); });
$('#roomlist').addEventListener('click', e => {
  const b = e.target.closest('[data-rx]'); if (!b) return; const i = +b.dataset.rx, r = S.rooms[i], n = S.cabs.filter(c => c.room === r.id).length;
  const del = () => { S.rooms.splice(i, 1); S.roomSel = 0; S.cabs.forEach(c => { if (c.room === r.id) { c.room = S.rooms[0].id; c.pos = null; c.elev = 0; } }); full(); };
  if (!n) return del();
  ask(`Remove ${r.name}?`, `Its ${n} item${n === 1 ? '' : 's'} move to ${S.rooms[i === 0 ? 1 : 0].name}.`, [{ label: 'Keep it' }, { label: 'Remove room', pri: true, go: del }]);
});

// Step 3: Pinterest ideas for the selected item
function ideaName(c) { return String(c.name || 'furniture').replace(/\b(copy|\d+)\b/gi, '').replace(/[,·]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }
function renderIdeas() {
  const c = cab(); $('#ideabox').hidden = !c; if (!c) return; const n = ideaName(c);
  $('#ideahint').textContent = c.name;
  $('#itemideas').innerHTML = [['Modern', `modern ${n} design`], ['Minimal', `minimalist ${n} design`], ['Luxury', `luxury ${n} design`], ['Small space', `small space ${n} ideas`], ['Sri Lanka', `${n} design sri lanka`]].map(([l, q]) => `<a class="chip" href="${pinURL(q)}" target="_blank" rel="noopener" data-iq="${esc(n)}">${esc(l)} ${esc(n)}</a>`).join('');
}
$('#itemideas').addEventListener('click', e => { const a = e.target.closest('[data-iq]'); if (a) { S.idea = a.dataset.iq; save(); } });
$('#ideapic').addEventListener('click', () => {
  const c = cab(); if (!c) return; S.idea = ideaName(c);
  $('#aimode').value = 'edit'; S.tab = 'ai'; renderTabs(); save(); window.scrollTo(0, 0);
  $('#aitext').value = `Change this ${S.idea} to match the picture: its look, layout and fronts. Keep my sizes unless the picture clearly needs others.`;
  $('#aiimg').click();
});

// Step 5: checks and confirm
function renderConfirm() {
  const n = S.cabs.length, notPlaced = S.cabs.filter(c => !c.pos), errs = P.errs || [];
  $('#confstat').innerHTML = confirmed() ? `<div class="card okcard"><b>✓ Design confirmed on ${esc(S.confirm.at)}</b><p class="note">Outputs are ready. If you change anything, confirm again.</p></div>`
    : changedSince() ? `<div class="card warncard"><b>Changed after you confirmed it on ${esc(S.confirm.at)}</b><p class="note">Check the changes below, then confirm again.</p></div>`
    : `<div class="card"><h2 class="h3">Check the design, then confirm</h2><p class="note">${n} item${n === 1 ? '' : 's'} · ${P.plans.reduce((a, p) => a + p.n.sheets.length, 0)} sheets · <b class="yel">${lkr(P.total)}</b></p></div>`;
  const ck = (ok, txt, fix, warn) => `<li class="${ok ? 'ok' : warn ? 'warn' : 'no'}"><span>${ok ? '✓' : '!'}</span><div>${txt}</div>${!ok && fix ? `<button class="btn sm" data-fix="${fix}">Fix</button>` : ''}</li>`;
  $('#checks').innerHTML = [
    ck(stepDone('client'), stepDone('client') ? `Client: <b>${esc((S.quote || {}).client)}</b> · ${esc(S.project)}` : 'Add the client name and project name', 'client'),
    ck(n > 0, n ? `${n} item${n === 1 ? '' : 's'} in ${S.rooms.length} room${S.rooms.length === 1 ? '' : 's'}` : 'Add at least one item', 'proj'),
    ck(!pending(), pending() ? `<b>${esc(cab().name)}</b> has changes that are not applied` : 'All design changes applied', 'design'),
    layoutOn() ? ck(!notPlaced.length, notPlaced.length ? `Not in a layout yet: ${notPlaced.map(c => esc(c.name)).join(', ')}` : 'Every item is placed in its room layout', 'room', true) : ck(true, 'Room layout not used for this project (you can turn it on in Client → Rooms)'),
    ck(!errs.length, errs.length ? `Design warnings: ${errs.slice(0, 4).map(x => `${esc((S.cabs[x[0]] || {}).name || '')}: ${esc(x[1])}`).join('; ')}${errs.length > 4 ? '…' : ''}` : 'No design warnings', 'design', true)
  ].join('');
  $('#confitems').innerHTML = S.rooms.map(r => { const idx = S.cabs.map((c, i) => i).filter(i => S.cabs[i].room === r.id); if (!idx.length) return ''; return `<div class="card"><h2 class="h3">${esc(r.name)}</h2>${idx.map(i => { const c = S.cabs[i], b = i === S.sel && B ? B : E.build(c, S); return `<div class="citem"><div class="cth">${V.thumbSVG(b)}</div><div><b>${esc(c.name)}</b><span class="meta">${esc(c.W)} × ${esc(c.H)} × ${esc(c.D)} mm · qty ${Math.max(1, c.qty | 0)}</span></div><b class="yel">${lkr((P.cabPrice[i] || {}).total || 0)}</b></div>`; }).join('')}</div>`; }).join('') + (n ? `<div class="card ctot"><span>Total</span><b class="yel">${lkr(P.total)}</b></div>` : '');
  const g = $('#confirmgo'); g.disabled = !n || pending() || confirmed(); g.textContent = confirmed() ? 'Confirmed ✓' : changedSince() ? 'Confirm again' : 'Confirm design';
}
$('#checks').addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (b) go(b.dataset.fix); });
function doConfirm() { if (!S.cabs.length || pending()) return; S.confirm = { sig: projSig(), at: todayStr(), total: Math.round(P.total) }; save(); toast('Design confirmed'); go('out'); }
$('#confirmgo').addEventListener('click', doConfirm);

// Step 6: everything to send or print, in one place
function renderOut() {
  $('#outstat').innerHTML = confirmed() ? `<div class="card okcard"><b>✓ Confirmed design · ${esc(S.confirm.at)}</b><p class="note">${esc((S.quote || {}).client || '')} · ${esc(S.project || '')} · ${lkr(P.total)}</p></div>`
    : `<div class="card warncard"><b>${changedSince() ? 'The design changed after it was confirmed' : 'Design not confirmed yet'}</b><p class="note">Outputs below show the design as it is now.</p><div class="row"><button class="btn pri" data-go="confirm">Go to Confirm</button></div></div>`;
}
$('#outstat').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
$('#o-quote').addEventListener('click', () => sharePdf('quote'));
$('#o-cut').addEventListener('click', () => sharePdf('cut'));
$('#o-boq').addEventListener('click', () => sharePdf('boq'));
$('#o-drill').addEventListener('click', () => sharePdf('drill'));
$('#o-labels').addEventListener('click', () => printDoc(V.labels(P, S, mat), '#onote'));
$('#o-pic').addEventListener('click', () => { S.tab = 'design'; S.sub.job = 'design'; renderTabs(); save(); window.scrollTo(0, 0); setTimeout(() => $('#v3dshot').click(), 250); });
$('#o-csv').addEventListener('click', () => {
  const q = v => '"' + String(v).replace(/"/g, '""') + '"';
  const txt = ['Code,Material,Cabinet,Part,Cut L,Cut W,Qty,Edge,Grain,Machining'].concat(P.rows.map(r => [r.code, mat(r.mat).name, r.cab, r.name, r.cl, r.cw, r.qty, edgeTxt(r), r.grain ? 'Fixed' : 'Free', r.mc].map(q).join(','))).join('\n');
  offerFile(new File(['﻿' + txt], `Cut_list_${safeName(S.project)}_${todayStr()}.csv`, { type: 'text/csv' }), 'Cut list file', 'Opens in Excel or Google Sheets.');
});
function offerFile(file, title, extra) {
  shareFile = file; showPrev(/^image\//.test(file.type) ? [URL.createObjectURL(file)] : [], 'Picture'); $('#shtitle').textContent = title; $('#sharebox').hidden = false;
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  $('#shstat').textContent = `${file.name} is ready. ${extra || ''} ${canShare ? 'Tap Send, then choose WhatsApp or another app.' : 'Download it, then attach it where you need it.'}`;
  $('#shgo').hidden = !canShare; $('#shdl').hidden = false;
}
// Material BOQ: what to buy for the job, with prices
function boqDoc(today) {
  const q = S.quote || {}, r = costRows();
  const items = S.rooms.map(rm => { const idx = S.cabs.map((c, i) => i).filter(i => S.cabs[i].room === rm.id); return idx.length ? `<tr class="rhd"><td colspan="4"><b>${esc(rm.name)}</b></td></tr>` + idx.map(i => { const c = S.cabs[i]; return `<tr><td>${esc(c.name)}</td><td>${esc(c.W)} × ${esc(c.H)} × ${esc(c.D)}</td><td class="n">${Math.max(1, c.qty | 0)}</td><td class="n">${lkr((P.cabPrice[i] || {}).total || 0)}</td></tr>`; }).join('') : ''; }).join('');
  return `<section class="pg"><div class="rh"><div><b>SP Home Construction (Pvt) Ltd</b><br>${esc(S.project || 'Project')} · ${esc(q.client || '')}</div><div class="rt">Material BOQ<br>${esc(today)}${confirmed() ? ' · confirmed design' : ''}</div></div>
<h3>Materials and hardware to buy</h3><table><thead><tr><th>Item</th><th class="n">Quantity</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>${r.map(x => `<tr><td>${esc(x[0])}</td><td class="n">${esc(x[1])}</td><td class="n">${lkr(x[2])}</td><td class="n">${lkr(x[3])}</td></tr>`).join('')}<tr class="tot"><td colspan="3"><b>Materials and hardware</b></td><td class="n"><b>${lkr(P.matl)}</b></td></tr></tbody></table>
<h3>Furniture items</h3><table><thead><tr><th>Item</th><th>Size (mm)</th><th class="n">Qty</th><th class="n">Price</th></tr></thead><tbody>${items}<tr class="tot"><td colspan="3"><b>Total (labour, overhead and profit included)</b></td><td class="n"><b>${lkr(P.total)}</b></td></tr></tbody></table>
<p class="note">Sheets are counted from the cutting plan, with saw kerf ${esc(S.kerf)} mm. Prices from Settings → Material stock.</p></section>`;
}

/* ---------- scan a sketch or BOQ with the camera: the AI reads it and the project is built from it ---------- */
const SC = { kind: localStorage.getItem('spfs_sckind') || 'sketch', to: 'new', pages: [], res: null, busy: false };
const SCHELP = {
  sketch: 'A hand sketch, workshop drawing or architect\'s drawing, of one item or a whole room. Write the sizes on it (mm, cm or feet and inches). Take one photo per page, flat and in good light.',
  boq: 'The client\'s BOQ or item list, printed or hand-written. Take a photo of each page (or choose the PDF). Rooms, sizes, quantities and board specifications are read.'
};
const scanKey = id => 'spfs_scan_' + id;
let scCache = { id: null, L: [] };
function scanRefs() { if (scCache.id !== LIB.cur) { let L = []; try { L = JSON.parse(localStorage.getItem(scanKey(LIB.cur)) || '[]'); } catch (e) { L = []; } scCache = { id: LIB.cur, L: Array.isArray(L) ? L : [] }; } return scCache.L; }
function keepScan(pages, kind) {
  if (!LIB.cur) return;
  const old = scanRefs(), add = pages.filter(p => p.thumb).map(p => ({ src: p.thumb, kind, at: todayStr() }));
  let list = old.concat(add).slice(-8);
  while (list.length) { try { localStorage.setItem(scanKey(LIB.cur), JSON.stringify(list)); break; } catch (e) { list = list.slice(1); } }
  scCache = { id: null, L: [] };
}
function openScan(to) {
  if (SC.busy) { $('#scanbox').hidden = false; return; }
  SC.to = to === 'add' && LIB.cur ? 'add' : 'new'; SC.res = null; SC.pages = []; $('#scnote').value = ''; $('#scmsg').textContent = '';
  renderScan(); $('#scanbox').hidden = false;
}
function renderScan() {
  document.querySelectorAll('#sckind button').forEach(b => b.classList.toggle('on', b.dataset.k === SC.kind));
  document.querySelectorAll('#scto button').forEach(b => b.classList.toggle('on', b.dataset.to === SC.to));
  $('#scto').hidden = !LIB.cur || !S.cabs.length;
  $('#schelp').textContent = SCHELP[SC.kind];
  $('#scpages').innerHTML = SC.pages.map((p, i) => `<div class="pg">${p.pdf ? '<span class="pdf">PDF</span>' : `<img src="${p.thumb}" alt="Page ${i + 1}">`}<b>${i + 1}</b><button data-scdel="${i}" aria-label="Remove page ${i + 1}">✕</button></div>`).join('');
  $('#sccamt').textContent = SC.pages.length ? 'Take another page' : 'Take photo';
  $('#scgo').disabled = !SC.pages.length || SC.busy;
  $('#scin').hidden = !!SC.res || SC.busy;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-scan]'); if (b) openScan(b.dataset.scan); });
$('#scclose').addEventListener('click', () => { $('#scanbox').hidden = true; });
$('#sckind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; SC.kind = b.dataset.k; localStorage.setItem('spfs_sckind', SC.kind); renderScan(); });
$('#scto').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; SC.to = b.dataset.to; renderScan(); });
$('#scpages').addEventListener('click', e => { const b = e.target.closest('[data-scdel]'); if (!b) return; SC.pages.splice(+b.dataset.scdel, 1); renderScan(); });
async function scanAdd(files) {
  for (const f of [...(files || [])]) {
    if (SC.pages.length >= 6) { $('#scmsg').textContent = 'Up to 6 pages at a time.'; break; }
    try {
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) {
        if (SC.kind !== 'boq') { $('#scmsg').textContent = 'A PDF is read as a BOQ. For a drawing, take a photo or a screenshot of it.'; SC.kind = 'boq'; }
        if (f.size > 12e6) throw new Error(`${f.name} is larger than 12 MB`);
        SC.pages.push({ pdf: true, src: await fileURL(f), thumb: '' });
      } else {
        const u = URL.createObjectURL(f);
        SC.pages.push({ src: await shrink(u, 2000), thumb: await shrink(u, 1400) }); URL.revokeObjectURL(u);
      }
    } catch (err) { $('#scmsg').textContent = 'Could not read that file: ' + err.message; }
  }
  renderScan();
}
['#sccam', '#scfile'].forEach(id => $(id).addEventListener('change', async e => { await scanAdd(e.target.files); e.target.value = ''; }));
function scanProg(steps, at) { $('#scprog').hidden = false; $('#scprog').innerHTML = `<ol>${steps.map((t, i) => `<li class="${i < at ? 'ok' : i === at ? 'on' : ''}"><i>${i < at ? '✓' : ''}</i>${esc(t)}</li>`).join('')}</ol><p class="note" id="sctime"></p>`; }
$('#scgo').addEventListener('click', async () => {
  const cfg = aiCfg();
  if (!cfg.url || !cfg.key) { $('#scmsg').textContent = 'The scan is read by the AI. Set the AI server address and app key in Settings → AI server first.'; return; }
  SC.busy = true; SC.res = null; renderScan(); $('#screv').innerHTML = '';
  const steps = SC.kind === 'boq' ? ['Sending the pages', 'Reading every BOQ line', 'Matching rooms, sizes and materials'] : ['Sending the pages', 'Reading the sketch and its sizes', 'Designing each item'];
  scanProg(steps, 0); const t0 = Date.now(), tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000), el = $('#sctime'); if (el) el.textContent = `${s} s · usually 20 to 60 seconds`; if (s === 4) scanProg(steps, 1); if (s === 18) scanProg(steps, 2); }, 1000);
  try {
    const note = $('#scnote').value.trim(), base = cfg.url.replace(/\/+$/, ''), boards = S.mats.map(m => ({ id: m.id, name: m.name, t: m.t }));
    const r = SC.kind === 'boq'
      ? await fetch(base + '/boq', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Key': cfg.key }, body: JSON.stringify({ text: note, files: SC.pages.map(p => p.src), boards }) })
      : await fetch(base + '/design', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Key': cfg.key }, body: JSON.stringify({ mode: 'scan', text: note || 'Make every item on this sketch.', images: SC.pages.filter(p => !p.pdf).map(p => p.src).slice(0, 4), boards }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) throw new Error('your AI server is an older version. Redeploy the worker (docs/ai-setup.md).');
    if (!r.ok || d.error) throw new Error(d.error || `Server error ${r.status}`);
    clearInterval(tick); scanProg(steps, 3);
    SC.res = SC.kind === 'boq' ? { kind: 'boq', d } : sketchResult(d);
    SC.busy = false; renderScan(); renderScanResult();
  } catch (err) {
    clearInterval(tick); SC.busy = false; $('#scprog').hidden = true; renderScan();
    $('#scmsg').textContent = 'Reading failed: ' + err.message + (/key/i.test(err.message) ? ' Check Settings → AI server → Test connection and key.' : '');
  }
});
/* sketch: the AI's items, checked like a normal AI design */
function sketchResult(d) {
  const okDim = x => x && +x.W > 0 && +x.H > 0 && +x.D > 0, UT = ['sofa', 'chair', 'headboard', 'bench'], ST = ['table', 'rack', 'bed', 'frame'];
  const fam = (d.items || []).filter(x => okDim(x) && ((x.kind === 'uph' && UT.includes(x.type)) || (x.kind === 'steel' && ST.includes(x.type)))).map(x => { if (x.topMat && x.topMat !== 'none' && !S.mats.some(m => m.id === x.topMat)) delete x.topMat; const c = FM.normalizeF(x); c._room = x.room || ''; return c; });
  const cabs = (d.cabinets || []).filter(okDim).map(x => { const c = E.normalize(x); c._room = x.room || ''; if (x.painted) c.paint = paintFor('paint ' + ($('#scnote').value || '')); return c; });
  const items = cabs.concat(fam).map(c => ({ on: true, c }));
  const rooms = (d.rooms || []).filter(r => r && r.name).map(r => ({ name: String(r.name).slice(0, 40), W: +r.W || 0, D: +r.D || 0, H: +r.H || 0 }));
  return { kind: 'sketch', items, rooms, project: d.project || {}, message: d.message || '', questions: d.questions || [] };
}
function renderScanResult() {
  const x = SC.res; if (!x) { $('#screv').innerHTML = ''; return; }
  const isNew = SC.to === 'new';
  if (x.kind === 'boq') {
    const d = x.d, n = (d.items || []).filter(i => i.type !== 'skip').length;
    $('#screv').innerHTML = `<div class="okcard"><b>${(d.items || []).length} BOQ lines read, ${n} furniture items.</b> ${esc(d.message || '')}</div>
${isNew ? projFields({ client: d.client, phone: d.phone, name: d.project, site: d.site }) : ''}
<p class="note">Next you check each line, choose the boards for the BOQ's specifications, and add them${isNew ? ' to the new project' : ''}.</p>
<button class="go" id="scbuild">${isNew ? 'Make the project and check the items' : 'Check the items'}</button><div class="row"><button class="btn" id="scagain">Scan again</button></div>`;
    return;
  }
  const roomNames = [...new Set((isNew ? [] : S.rooms.map(r => r.name)).concat(x.rooms.map(r => r.name)).concat(x.items.map(i => i.c._room).filter(Boolean)))];
  if (!roomNames.length) roomNames.push(isNew ? 'Room 1' : S.room.name);
  const pOpts = c => `<option value="none">No paint</option>${(S.paints || []).map(p => `<option value="${esc(p.id)}"${p.id === c.paint ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}`;
  const sum = c => c.kind === 'uph' ? `${c.type}${c.type === 'sofa' ? `, ${c.n} seats` : ''}` : c.kind === 'steel' ? `steel ${c.type}` : `${c.cols.length} section${c.cols.length === 1 ? '' : 's'}, ${c.cols.reduce((a, s) => a + s.zones.filter(z => z.type === 'drawers').reduce((b, z) => b + z.n, 0), 0)} drawers, ${c.cols.reduce((a, s) => a + s.zones.filter(z => z.type === 'door').reduce((b, z) => b + z.n, 0), 0)} doors`;
  const n = x.items.filter(i => i.on).length;
  $('#screv').innerHTML = `<div class="${x.items.length ? 'okcard' : 'warncard'}"><b>${x.items.length} item${x.items.length === 1 ? '' : 's'} found on the sketch.</b> ${esc(x.message)}</div>
${x.questions.length ? `<div class="scqs"><b>Please check:</b><ul>${x.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
${isNew ? projFields(x.project) : ''}
<datalist id="scrooms">${roomNames.map(r => `<option value="${esc(r)}">`).join('')}</datalist>
${x.items.map((it, i) => { const c = it.c; return `<div class="scitem${it.on ? '' : ' off'}"><input type="checkbox" data-si="${i}" data-f="on"${it.on ? ' checked' : ''} aria-label="Use ${esc(c.name)}"><div><b>${esc(c.name)}</b> <span class="note">${esc(sum(c))}</span><div class="scf">
<label class="w2">Name<input type="text" data-si="${i}" data-f="name" value="${esc(c.name)}"></label><label class="w2">Room<input type="text" list="scrooms" data-si="${i}" data-f="room" value="${esc(c._room || roomNames[0])}"></label>
<label>W<input type="number" inputmode="decimal" data-si="${i}" data-f="W" value="${esc(c.W)}"></label><label>H<input type="number" inputmode="decimal" data-si="${i}" data-f="H" value="${esc(c.H)}"></label><label>D<input type="number" inputmode="decimal" data-si="${i}" data-f="D" value="${esc(c.D)}"></label><label>Qty<input type="number" inputmode="numeric" data-si="${i}" data-f="qty" value="${esc(c.qty || 1)}"></label>
${isCab(c) ? `<label class="w4">Paint<select data-si="${i}" data-f="paint">${pOpts(c)}</select></label>` : ''}</div></div></div>`; }).join('')}
<button class="go" id="scbuild"${n ? '' : ' disabled'}>${isNew ? `Make the project with ${n} item${n === 1 ? '' : 's'}` : `Add ${n} item${n === 1 ? '' : 's'} to the project`}</button>
<div class="row"><button class="btn" id="scagain">Scan again</button></div>`;
}
const projFields = p => { p = p || {}; return `<div class="scproj"><label>Client name<input type="text" id="scpc" value="${esc(p.client || '')}"></label><label>Phone<input type="tel" id="scpp" value="${esc(p.phone || '')}"></label><label>Project name<input type="text" id="scpn" value="${esc(p.name || '')}" placeholder="e.g. ${esc((p.client || 'Perera') + ' house')}"></label><label>Site<input type="text" id="scps" value="${esc(p.site || '')}"></label></div>`; };
$('#screv').addEventListener('input', e => {
  const i = e.target.dataset.si, f = e.target.dataset.f; if (i == null || !SC.res || !SC.res.items) return; const it = SC.res.items[+i];
  if (f === 'on') { it.on = e.target.checked; renderScanResult(); return; }
  if (f === 'room') it.c._room = e.target.value; else if (f === 'name' || f === 'paint') it.c[f] = e.target.value; else it.c[f] = +e.target.value || 0;
});
$('#screv').addEventListener('click', e => {
  if (e.target.id === 'scagain') { SC.res = null; $('#scprog').hidden = true; $('#screv').innerHTML = ''; renderScan(); return; }
  if (e.target.closest('#scbuild')) scanBuild();
});
function scanBuild() {
  const x = SC.res; if (!x) return;
  const v = id => ($(id) || { value: '' }).value.trim();
  const pj = { client: v('#scpc'), phone: v('#scpp'), name: v('#scpn'), site: v('#scps'), notes: $('#scnote').value.trim() };
  if (!pj.name) pj.name = pj.client ? pj.client + ' furniture' : (x.kind === 'boq' ? 'Project from BOQ' : 'Project from sketch');
  if (x.kind === 'boq') {
    const rooms = [...new Set((x.d.items || []).filter(i => i.type !== 'skip').map(i => String(i.room || '').trim()).filter(Boolean))];
    if (SC.to === 'new') { if (pending()) applyChanges(); newProject(Object.assign(pj, { rooms })); }
    useBoqAI(x.d); renderBoq(); keepScan(SC.pages, 'boq');
    $('#boqmsg').textContent = `${x.d.message || ''} ${boqRows.length} lines read from your photo. Check them, then tap Add to project at the bottom.`.trim();
    $('#scanbox').hidden = true; SC.res = null; S.tab = 'boq'; S.sub.job = 'boq'; full(); save();
    setTimeout(() => { const el = $('#boqlist'); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
    return;
  }
  const use = x.items.filter(i => i.on); if (!use.length) return;
  if (SC.to === 'new') { if (pending()) applyChanges(); newProject(Object.assign(pj, { rooms: [...new Set(use.map(i => i.c._room).filter(Boolean))] })); }
  x.rooms.forEach(r => { let rm = S.rooms.find(q => q.name.toLowerCase() === r.name.toLowerCase()); if (!rm && use.some(i => (i.c._room || '').toLowerCase() === r.name.toLowerCase())) { rm = newRoom(r.name); S.rooms.push(rm); } if (rm) { if (r.W >= 1000) rm.W = r.W; if (r.D >= 1000) rm.D = r.D; if (r.H >= 2000) rm.H = r.H; } });
  use.forEach(({ c }) => {
    const rn = (c._room || '').trim(); let rm = rn ? S.rooms.find(q => q.name.toLowerCase() === rn.toLowerCase()) : null;
    if (!rm && rn) { rm = newRoom(rn); S.rooms.push(rm); }
    delete c._room; c.room = (rm || S.room).id; c.id = E.uid(); c.qty = Math.max(1, c.qty | 0); c.pos = null;
    S.cabs.push(c);
  });
  const e0 = S.rooms.filter(r => /^Room \d+$/.test(r.name) && !S.cabs.some(c => c.room === r.id)); if (e0.length < S.rooms.length) e0.forEach(r => S.rooms.splice(S.rooms.indexOf(r), 1));
  fixRooms(S); S.sel = S.cabs.length - use.length; S.selSec = 0; S.selZone = 0; lastSel = -1;
  keepScan(SC.pages, 'sketch');
  $('#scanbox').hidden = true; SC.res = null; S.tab = 'proj'; S.sub.job = 'proj'; full(); save(); window.scrollTo(0, 0);
  toast(`${use.length} item${use.length === 1 ? '' : 's'} made from the sketch. Open each one to check it against the sketch.`);
}
/* the scanned pages stay with the project, so each item can be checked against them */
let scvI = 0;
function renderScanRef() {
  const L = LIB.cur ? scanRefs() : [];
  $('#v3dref').hidden = !L.length;
  $('#scanref').innerHTML = L.length ? `<div class="card"><h2 class="h3">Scanned pages</h2><p class="note">What the items were made from. Tap a page to see it big and check each item against it.</p><div class="scref">${L.map((p, i) => `<img src="${p.src}" data-scv="${i}" alt="Scanned page ${i + 1}">`).join('')}</div><div class="row"><button class="btn" data-scan="add"><svg class="ic"><use href="#i-cam"/></svg> Scan more</button><button class="btn" id="scrdel">Remove the pages</button></div></div>` : '';
}
/* full-screen viewer: scanned pages, or the pages of a PDF before it is sent */
let scvList = null, scvLabel = 'Scanned page';
function viewPages(list, i, label) { scvList = list; scvLabel = label; showScv(i); }
function showScv(i) { const L = scvList || scanRefs().map(p => p.src); if (!L.length) return; scvI = (i + L.length) % L.length; $('#scvt').textContent = `${scvLabel} ${scvI + 1} of ${L.length}`; $('#scvimg').innerHTML = `<img src="${L[scvI]}" alt="${scvLabel} ${scvI + 1}">`; $('#scvprev').hidden = $('#scvnext').hidden = L.length < 2; $('#scview').hidden = false; }
$('#scanref').addEventListener('click', e => {
  const im = e.target.closest('[data-scv]'); if (im) { scvList = null; scvLabel = 'Scanned page'; showScv(+im.dataset.scv); return; }
  if (e.target.id === 'scrdel') { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to remove'; return; } localStorage.removeItem(scanKey(LIB.cur)); scCache = { id: null, L: [] }; renderScanRef(); }
});
$('#v3dref').addEventListener('click', () => { scvList = null; scvLabel = 'Scanned page'; showScv(scvI); });
$('#scvprev').addEventListener('click', () => showScv(scvI - 1));
$('#scvnext').addEventListener('click', () => showScv(scvI + 1));
$('#scvzoom').addEventListener('click', () => { const z = $('#scvimg').classList.toggle('zoom'); $('#scvzoom').textContent = z ? 'Fit' : 'Zoom'; });
$('#scvclose').addEventListener('click', () => { $('#scview').hidden = true; });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#scview').hidden) $('#scview').hidden = true; else if (!$('#scanbox').hidden && !SC.busy) $('#scanbox').hidden = true; });


/* ---------- quick ideas and jobs ---------- */
/* the open project is a job (not a quick idea, and not an empty new one) */
function isJob() { return !!LIB.cur && !S.quick && !(!S.cabs.length && !(S.quote || {}).client && /^(new project)?$/i.test(S.project || '')); }
function jobLabel() { const q = S.quote || {}; return q.client ? `${q.client}${S.project && !/^new project$/i.test(S.project) ? ' · ' + S.project : ''}` : (S.project || 'this job'); }
function openIdea(id) { save(); if (id !== LIB.cur && !loadProject(id)) { toast('This idea could not be opened.'); return; } lastSel = -1; B = null; P = E.compute(S); S.tab = 'design'; S.sub.job = 'design'; full(); save(); window.scrollTo(0, 0); }
function renderIdeas() {
  const L = LIB.list.filter(p => p.quick && (p.n | 0)).slice(0, 8);
  $('#ideacard').hidden = !L.length;
  $('#idealist').innerHTML = L.map(p => `<div class="plcard${p.id === LIB.cur ? ' on' : ''}" data-id="${esc(p.id)}"><div><b>${esc(p.name)}</b><span class="meta">${p.n || 0} item${p.n === 1 ? '' : 's'} · ${lkr(p.total || 0)} · ${esc(p.upd || '')}</span></div><div class="row"><button class="btn sm pri" data-pa="open">Open</button><button class="btn sm" data-pa="send">Send to a project</button><button class="btn sm" data-pa="del">Delete</button></div></div>`).join('');
}
$('#idealist').addEventListener('click', e => { plistClick(e); renderIdeas(); });
/* moves the open quick idea's items into a job, then removes the idea */
function moveIdea(target) {
  const items = E.clone(S.cabs), idea = LIB.cur, name = S.project, talk = S.chat ? E.clone(S.chat) : null;
  localStorage.removeItem(PK(idea)); localStorage.removeItem('spfs_scan_' + idea); LIB.list = LIB.list.filter(x => x.id !== idea); LIB.cur = null;
  if (target && loadProject(target)) { /* the job is open */ } else newProject({ name }, true);
  items.forEach(c => { c.room = S.room.id; S.cabs.push(c); });
  if (talk && talk.length) S.chat = (S.chat || []).concat(talk.map(m => { const x = Object.assign({}, m); delete x.undo; return x; }));
  S.sel = Math.max(0, S.cabs.length - items.length); S.selSec = 0; S.selZone = 0; lastSel = -1; B = null; P = E.compute(S);
  S.tab = target ? 'proj' : 'client'; S.sub.job = S.tab; full(); save(); window.scrollTo(0, 0);
  toast(target ? `Sent to ${jobLabel()}` : 'New project made. Add the client details.');
}
function sendToJob() {
  if (!S.quick) return;
  const jobs = LIB.list.filter(p => !p.quick && p.id !== LIB.cur && (p.client || !/^(new project)?$/i.test(p.name || ''))).slice(0, 6);
  ask('Send to a project', jobs.length ? 'Pick the project this design is for, or make a new project.' : 'There are no projects yet. Make a new project for this design.',
    jobs.map(p => ({ label: (p.client || p.name) + (p.client && p.name && !/^new project$/i.test(p.name) ? ' · ' + p.name : ''), go: () => moveIdea(p.id) }))
      .concat([{ label: '+ New project', pri: true, go: () => moveIdea(null) }, { label: 'Cancel' }]));
}
document.addEventListener('click', e => { if (e.target.closest('[data-sendjob]')) sendToJob(); });
/* PDF, Excel or a BOQ: read as a BOQ into a job; pictures go to the AI like Photo */
$('#aifile').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  const pics = files.filter(f => /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic)$/i.test(f.name)), docs = files.filter(f => !pics.includes(f));
  if (!docs.length) { for (const f of pics.slice(0, 4 - aiImgs.length)) { const u = URL.createObjectURL(f); aiImgs.push(await shrink(u, 1600)); URL.revokeObjectURL(u); } renderThumbs(); $('#aistat').textContent = 'Picture added. Say what you want, then Send to AI.'; return; }
  const run = async () => { go('boq'); await boqPick(docs.concat(pics)); };
  if (isJob()) ask('Read this BOQ', `Add its lines to ${jobLabel()}, or start a new job from it?`, [{ label: 'New job', go: () => { newProject({ name: docs[0].name.replace(/\.[^.]+$/, '') }); full(); run(); } }, { label: 'Add to this job', pri: true, go: run }]);
  else { newProject({ name: docs[0].name.replace(/\.[^.]+$/, '') }); full(); run(); }
});


/* ---------- ask the AI about the job: prices, checks, changes ---------- */
const PARTN = { boards: 'Boards', edge: 'Edge band', hw: 'Hardware', paint: 'Paint', foam: 'Foam', fabric: 'Fabric', steel: 'Steel' };
function jobForAI() {
  return S.cabs.map((c, i) => { const pr = P.cabPrice[i] || {}, pt = pr.parts || {}, made = {}; Object.keys(PARTN).forEach(k => { if (pt[k] > 0.5) made[PARTN[k].toLowerCase()] = Math.round(pt[k]); }); made['labour and margin'] = Math.round(pr.extra || 0);
    const pf = isCab(c) && c.paint && c.paint !== 'none' ? (S.paints || []).find(p => p.id === c.paint) : null;
    return { index: i + 1, name: c.name, qty: Math.max(1, c.qty | 0), price: Math.round(pr.total || 0), price_each: Math.round(pr.unit || 0), made_of: made, paint: pf ? pf.name : 'none', area: roomName(c), json: cabForAI(c) }; });
}
/* an ask answer changes only what it names: the rest of each item stays as it was */
function askMerge(r) {
  const i = (r.index | 0) - 1, old = S.cabs[i]; if (!old) return null;
  const base = E.clone(old); Object.keys(r).forEach(k => { if (!['index', 'painted', 'room', 'id'].includes(k)) base[k] = r[k]; });
  if ('painted' in r && isCab(base)) base.paint = r.painted ? (old.paint && old.paint !== 'none' ? old.paint : paintFor('paint')) : 'none';
  const n = isCab(base) ? E.normalize(base) : FM.normalizeF(base); n.id = old.id; n.room = old.room; if (old.pos) n.pos = old.pos; return { i, c: n };
}
const okNew = r => r && +r.W > 0 && +r.H > 0 && +r.D > 0;
function askPreview(raw) { return raw.map(r => { const m = r.index ? askMerge(r) : null; if (m) return Object.assign(m.c, { name: `${m.i + 1}. ${m.c.name}` }); if (!okNew(r)) return null; return r.kind ? FM.normalizeF(r) : E.normalize(r); }).filter(Boolean); }
function askApply(raw) {
  aiUndo = E.clone({ cabs: S.cabs, sel: S.sel }); let last = S.sel;
  raw.forEach(r => { const m = r.index ? askMerge(r) : null; if (m) { S.cabs[m.i] = m.c; last = m.i; } else if (okNew(r)) { const c = r.kind ? FM.normalizeF(r) : E.normalize(r); c.room = S.room.id; S.cabs.push(c); last = S.cabs.length - 1; } });
  S.sel = last;
}
/* why an item costs what it does */
function priceLines(i) {
  const pr = P.cabPrice[i] || {}, pt = pr.parts || {}, c = S.cabs[i], q = Math.max(1, c.qty | 0), L = [];
  Object.keys(PARTN).forEach(k => { if (pt[k] > 0.5) L.push(`${PARTN[k]}: ${lkr(pt[k])}${k === 'boards' ? ' (board sheets shared by part area)' : ''}${k === 'paint' ? ` (${((S.paints || []).find(p => p.id === c.paint) || {}).name || 'paint'})` : ''}`); });
  L.push(`Labour ${S.labour}% and margin ${S.margin}%: ${lkr(pr.extra || 0)}`);
  L.push(`Price: ${lkr(pr.total || 0)}${q > 1 ? ` for ${q} (${lkr(pr.unit || 0)} each)` : ''}`);
  return L;
}
function showPrice(i) {
  const c = S.cabs[i]; if (!c) return;
  ask(`${c.name}: price`, priceLines(i).join('\n'), [{ label: 'Ask AI to check', go: () => askAI(`Check the price of item ${i + 1} (${c.name}). Is anything in it wrong or more than needed?`) }, { label: 'OK', pri: true }]);
}
/* items of the same size whose prices differ: say what is different */
function priceDiffs() {
  const out = [], seen = new Set();
  S.cabs.forEach((a, i) => S.cabs.forEach((b, j) => {
    if (j <= i || seen.has(j) || a.kind !== b.kind || +a.W !== +b.W || +a.H !== +b.H || +a.D !== +b.D) return;
    const pa = P.cabPrice[i] || {}, pb = P.cabPrice[j] || {}, ua = pa.unit || 0, ub = pb.unit || 0;
    if (!ua || !ub || Math.abs(ua - ub) / Math.min(ua, ub) < 0.05) return;
    const why = [], ta = pa.parts || {}, tb = pb.parts || {}, qa = Math.max(1, a.qty | 0), qb = Math.max(1, b.qty | 0);
    if (qa !== qb) why.push(`qty ${qa} and ${qb}`);
    const pn = c => c.paint && c.paint !== 'none' ? (((S.paints || []).find(p => p.id === c.paint) || {}).name || 'paint') : 'no paint';
    if (isCab(a) && pn(a) !== pn(b)) why.push(`paint: ${pn(a)} and ${pn(b)}`);
    if (isCab(a) && (a.carc !== b.carc || a.door !== b.door || a.back !== b.back)) why.push('different boards');
    if (isCab(a) && JSON.stringify(a.cols) !== JSON.stringify(b.cols)) why.push('different doors, drawers or shelves');
    if (isCab(a) && (a.grip !== b.grip || a.top !== b.top || a.ctop !== b.ctop)) why.push('different handles or top');
    Object.keys(PARTN).forEach(k => { const d = (tb[k] || 0) / qb - (ta[k] || 0) / qa; if (Math.abs(d) > 0.05 * Math.min(ua, ub)) why.push(`${PARTN[k].toLowerCase()} ${d > 0 ? '+' : '−'}${lkr(Math.abs(d)).slice(4)} each on ${b.name}`); });
    out.push({ i, j, txt: `<b>${esc(a.name)}</b> and <b>${esc(b.name)}</b> are the same size (${a.W} × ${a.H} × ${a.D}) but cost ${lkr(ua)} and ${lkr(ub)} each${why.length ? ': ' + esc(why.join('; ')) : ''}.` });
    seen.add(j);
  }));
  return out;
}
function askAI(text) { openChat(text, true); }


/* ---------- SP Assistant: one chat per job, from any screen ---------- */
let chImgs = [], chRec = null, chBusy = false;
const chat = () => S.chat || (S.chat = []);
const chFocus = () => S.tab === 'design' && cab() ? S.sel : -1;
function chChips() {
  const L = [], f = chFocus(), d = priceDiffs();
  if (!S.cabs.length) return ['Design a wardrobe 1800 wide, 2400 high, with loft, hanging and drawers', 'Pantry for a 3400 mm wall: base units, wall units and a tall oven unit', 'L-shaped office desk 1600 × 1400 with drawers', 'Give me 3 options for a TV unit 2000 wide: budget, standard and premium'];
  if (d.length) L.push(`Items ${d[0].i + 1} and ${d[0].j + 1} are the same size but cost different amounts. Why? Make them match if one is wrong.`);
  if (f >= 0) { L.push(`Check item ${f + 1} (${S.cabs[f].name}) against our workshop standards.`); L.push(`Why does item ${f + 1} cost ${lkr((P.cabPrice[f] || {}).total || 0)}? How can it cost less?`); L.push(`Give me 3 options for item ${f + 1}: budget, standard and premium.`); }
  else L.push('Check every item against our workshop standards and the prices.');
  return L;
}
function chCtx() {
  const f = chFocus();
  return f >= 0 ? `Talking about <b>${esc(S.cabs[f].name)}</b> (item ${f + 1}) in ${esc(S.quick ? S.project : jobLabel())}` : S.cabs.length ? `${esc(S.quick ? S.project : jobLabel())} · ${S.cabs.length} item${S.cabs.length === 1 ? '' : 's'} · ${esc(lkr(P.total))}` : 'New design: say or show what you want';
}
function openChat(text, send) {
  $('#qactx').innerHTML = chCtx(); chRender(); chBar();
  $('#qa').hidden = false; document.body.classList.add('noscroll');
  if (text) $('#qatext').value = text;
  if (send && text) chSend(); else setTimeout(() => { chScroll(); $('#qatext').focus(); }, 80);
}
const openQA = openChat;
function closeChat() { if (chRec) chRec.stop(); $('#qa').hidden = true; document.body.classList.remove('noscroll'); }
function chScroll() { const t = $('#qathread'); t.scrollTop = t.scrollHeight; }
/* one design card: picture, size, price, what changes, and a button */
function chCard(r, mi, ri, applied) {
  const m = r.index ? askMerge(r) : null, isNew = !m;
  let c = m ? m.c : null; if (!c) { if (!okNew(r)) return ''; c = r.kind ? FM.normalizeF(r) : E.normalize(r); }
  let pic = '', price = 0, was = 0;
  try { pic = V.thumbSVG(E.build(c, S)); } catch (e) { pic = ''; }
  try { const T = E.clone(S); if (m) { T.cabs[m.i] = c; was = (P.cabPrice[m.i] || {}).total || 0; price = (E.compute(T).cabPrice[m.i] || {}).total || 0; } else { const x = E.clone(c); x.room = S.room.id; T.cabs = [x]; price = E.compute(T).total; } } catch (e) { price = 0; }
  const sz = c.kind === 'uph' ? `${c.W} × ${c.D} mm` : `${c.W} × ${c.H} × ${c.D} mm`;
  return `<div class="chcard${applied ? ' used' : ''}"><div class="chpic">${pic}</div><div class="chinfo"><b>${esc(isNew ? c.name : S.cabs[m.i].name)}</b><span>${esc(sz)}${(c.qty | 0) > 1 ? ` · qty ${c.qty | 0}` : ''}</span>${m ? `<span class="chchg">${esc(whatChanged(S.cabs[m.i], c))}</span>` : ''}${price ? `<span class="chprice">${m && was ? `${esc(lkr(was))} → ` : ''}<b>${esc(lkr(price))}</b></span>` : ''}${applied ? '<span class="chok">✓ Added</span>' : `<button class="btn sm pri" data-use="${mi},${ri}">${isNew ? 'Use this' : 'Make this change'}</button>`}</div></div>`;
}
/* under the chat header: what to do next with what was made */
function chBar() { const n = S.cabs.length; $('#qanext').innerHTML = !n ? '' : S.quick ? `<button class="btn sm pri" id="qasendjob">Send to a project</button><button class="btn sm" id="qasee">See it in 3D</button>` : `<button class="btn sm" id="qasee">See the job's items (${n})</button>`; $('#qanext').hidden = !n; }
function chRender() {
  const T = chat(), th = $('#qathread');
  if (!T.length) { th.innerHTML = `<div class="chhello"><p>${S.cabs.length ? '<b>SP Assistant</b> changes and checks this job with our workshop standards.' : `<b>${S.quick ? 'New design' : 'New design for ' + esc(jobLabel())}</b>: show or tell what you want. Add sizes if you know them.`}</p>${S.cabs.length ? '' : '<div class="chtiles"><button class="chtile" data-tile="img"><svg class="ic"><use href="#i-cam"/></svg>Photo or Pinterest picture</button><button class="chtile" data-tile="boq"><svg class="ic"><use href="#i-scan"/></svg>BOQ or PDF</button><button class="chtile" data-tile="mic"><svg class="ic"><use href="#i-mic"/></svg>Say it</button></div><p class="note">Or tap an example:</p>'}${chChips().map(t => `<button class="chip" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`; return; }
  th.innerHTML = T.map((m, mi) => m.role === 'user' ? `<div class="chmsg me"><p>${esc(m.text)}</p>${m.imgs ? `<span class="chimgs">📷 ${m.imgs} picture${m.imgs > 1 ? 's' : ''}</span>` : ''}</div>`
    : `<div class="chmsg ai"><p>${esc(m.text)}</p>${(m.q || []).length ? `<ul>${m.q.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}${(m.raw || []).map((r, ri) => (m.done && m.done[ri]) || chCard(r, mi, ri, (m.used || []).includes(ri))).join('')}${(m.raw || []).length > 1 && (m.used || []).length < m.raw.length && !(m.raw || []).some(r => !r.index) ? `<button class="btn sm" data-useall="${mi}">Make all changes</button>` : ''}${m.undo ? `<button class="btn sm" data-undo="${mi}">Undo</button>` : ''}</div>`).join('')
    + (chBusy ? '<div class="chmsg ai busy"><p>Thinking… 10 to 40 seconds</p></div>' : '')
    + `<div class="chmore">${chChips().slice(0, 2).map(t => `<button class="chip" data-q="${esc(t)}">${esc(t.length > 60 ? t.slice(0, 58) + '…' : t)}</button>`).join('')}</div>`;
}
const chSummary = m => [m.text].concat((m.raw || []).map(r => r.index ? `changed item ${r.index}` : `designed ${r.name || 'an item'} ${r.W || ''}×${r.H || ''}×${r.D || ''}`)).join(' · ');
async function chSend() {
  const cfg = aiCfg(), text = $('#qatext').value.trim();
  if (chBusy) return;
  if (!cfg.url || !cfg.key) { $('#qastat').textContent = 'Set the AI server and app key first: Settings → AI server.'; return; }
  if (!text && !chImgs.length) { $('#qastat').textContent = 'Say, type or show what you want.'; return; }
  const f = chFocus(), hist = chat().slice(-12).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.role === 'user' ? m.text : chSummary(m) }));
  chat().push({ role: 'user', text: text || '(see the picture)', imgs: chImgs.length }); const imgs = chImgs; chImgs = []; chThumbs();
  $('#qatext').value = ''; $('#qastat').textContent = ''; chBusy = true; chRender(); chScroll(); save();
  try {
    const d = await aiPost({ mode: 'chat', history: hist, job: jobForAI(), focus: f >= 0 ? f + 1 : undefined, text: (f >= 0 ? `(Looking at item ${f + 1}.) ` : '') + (text || 'Make the furniture in the picture.'), images: imgs, standards: (S.ai && S.ai.standards) || '', boards: S.mats.map(m => ({ id: m.id, name: m.name, t: m.t })) });
    chat().push({ role: 'ai', text: d.message || '', raw: (d.cabinets || []).concat(d.items || []), q: d.questions || [], used: [] });
  } catch (err) { chat().push({ role: 'ai', text: 'AI request failed: ' + err.message + (/key/i.test(err.message) ? ' (Settings → AI server → Test connection and key.)' : ''), raw: [] }); }
  chBusy = false; if (chat().length > 60) S.chat = chat().slice(-60); save(); chRender(); chScroll();
}
function chUse(mi, list) {
  const m = chat()[mi]; if (!m) return;
  const before = E.clone({ cabs: S.cabs, sel: S.sel }), raw = list.map(ri => m.raw[ri]);
  m.done = m.done || {}; list.forEach(ri => { m.done[ri] = chCard(m.raw[ri], mi, ri, true); });
  askApply(raw); chat().forEach(x => { if (x !== m) delete x.undo; }); m.used = (m.used || []).concat(list); m.undo = before; aiUndo = null;
  S.selSec = 0; S.selZone = 0; lastSel = -1; full(); save(); chRender(); chBar(); $('#qactx').innerHTML = chCtx();
  toast(`Done · job total ${lkr(P.total)}`);
}
$('#qaclose').addEventListener('click', closeChat);
$('#qa').addEventListener('click', e => {
  if (e.target.id === 'qa') return closeChat();
  const q = e.target.closest('[data-q]'); if (q) { $('#qatext').value = q.dataset.q; return chSend(); }
  const tl = e.target.closest('[data-tile]'); if (tl) { const k = tl.dataset.tile; if (k === 'img') $('#qaimg').click(); else if (k === 'mic') $('#qamic').click(); else { closeChat(); $('#aifile').click(); } return; }
  if (e.target.closest('#qasendjob')) { closeChat(); return sendToJob(); }
  if (e.target.closest('#qasee')) { closeChat(); return go(S.quick ? 'design' : 'proj'); }
  const u = e.target.closest('[data-use]'); if (u) { const [mi, ri] = u.dataset.use.split(',').map(Number); return chUse(mi, [ri]); }
  const a = e.target.closest('[data-useall]'); if (a) { const mi = +a.dataset.useall, m = chat()[mi]; return chUse(mi, m.raw.map((r, i) => i).filter(i => !(m.used || []).includes(i))); }
  const un = e.target.closest('[data-undo]'); if (un) { const m = chat()[+un.dataset.undo]; if (m && m.undo) { S.cabs = m.undo.cabs; S.sel = m.undo.sel; m.undo = null; m.used = []; m.done = {}; lastSel = -1; full(); save(); chRender(); $('#qactx').innerHTML = chCtx(); toast('Put back as it was'); } }
});
$('#qasend').addEventListener('click', chSend);
$('#qatext').addEventListener('input', e => { const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; });
$('#qatext').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(min-width:901px)').matches) { e.preventDefault(); chSend(); } });
$('#qanew').addEventListener('click', () => { if (!chat().length) return; S.chat = []; save(); chRender(); });
function chThumbs() { $('#qathumbs').innerHTML = chImgs.map((s, i) => `<button data-ci="${i}" aria-label="Remove picture"><img src="${s}" alt=""><span>×</span></button>`).join(''); $('#qathumbs').hidden = !chImgs.length; }
$('#qathumbs').addEventListener('click', e => { const b = e.target.closest('[data-ci]'); if (!b) return; chImgs.splice(+b.dataset.ci, 1); chThumbs(); });
$('#qaimg').addEventListener('change', async e => {
  for (const f of [...(e.target.files || [])]) {
    if (/pdf|sheet|excel|csv/i.test(f.type) || /\.(pdf|xlsx?|csv)$/i.test(f.name)) { closeChat(); const dt = new DataTransfer(); dt.items.add(f); const inp = $('#aifile'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); e.target.value = ''; return; }
    if (chImgs.length >= 4) break;
    try { const u = URL.createObjectURL(f); chImgs.push(await shrink(u, 1280)); URL.revokeObjectURL(u); } catch (err) { $('#qastat').textContent = 'One file could not be read.'; }
  }
  e.target.value = ''; chThumbs();
});
$('#qamic').addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $('#qastat').textContent = 'Voice is not available here. Use the microphone on your phone keyboard.'; return; }
  if (chRec) { chRec.stop(); return; }
  try {
    chRec = new SR(); chRec.lang = $('#ailang').value; chRec.interimResults = false;
    chRec.onresult = ev => { const t = [...ev.results].map(r => r[0].transcript).join(' '), box = $('#qatext'); box.value = (box.value ? box.value + ' ' : '') + t; };
    chRec.onerror = ev => { $('#qastat').textContent = 'Voice stopped: ' + (ev.error || 'error') + '. You can type instead.'; };
    chRec.onend = () => { chRec = null; $('#qamic').classList.remove('rec'); $('#qastat').textContent = ''; };
    chRec.start(); $('#qamic').classList.add('rec'); $('#qastat').textContent = 'Listening… tap the microphone again to stop.';
  } catch (err) { chRec = null; $('#qastat').textContent = 'Voice could not start. Use the microphone on your phone keyboard.'; }
});
function whatChanged(o, n) {
  const L = [], pn = c => c.paint && c.paint !== 'none' ? (((S.paints || []).find(p => p.id === c.paint) || {}).name || 'paint') : 'no paint', bn = id => (S.mats.find(m => m.id === id) || {}).name || id;
  if (+o.W !== +n.W || +o.H !== +n.H || +o.D !== +n.D) L.push(`size ${o.W} × ${o.H} × ${o.D} → ${n.W} × ${n.H} × ${n.D}`);
  if ((o.qty | 0) !== (n.qty | 0)) L.push(`qty ${o.qty | 0} → ${n.qty | 0}`);
  if (isCab(o) && pn(o) !== pn(n)) L.push(`paint: ${pn(o)} → ${pn(n)}`);
  if (isCab(o)) ['carc', 'door', 'back'].forEach(k => { if (o[k] !== n[k]) L.push(`${k === 'carc' ? 'carcass' : k === 'door' ? 'fronts' : 'back'}: ${bn(o[k])} → ${bn(n[k])}`); });
  if (isCab(o) && JSON.stringify(o.cols) !== JSON.stringify(n.cols)) L.push(`layout: ${n.cols.map(c => c.zones.map(V.zoneLabel).join(' / ')).join(' | ')}`);
  if (o.name !== n.name) L.push(`name → ${n.name}`);
  if (!L.length) { const k = Object.keys(n).filter(k => k !== 'id' && JSON.stringify(o[k]) !== JSON.stringify(n[k])); L.push(k.length ? 'changed: ' + k.slice(0, 5).join(', ') : 'no change'); }
  return L.join('; ');
}

/* where the app opens: the job's next step, or the projects page when there is no project yet */
function startTab() {
  if (/[?&]shared=1/.test(location.search)) return 'ai';
  return 'ai'; // Create: start a design from anything; jobs are one tap away
}
S.tab = startTab(); S.sub = S.sub || {}; S.sub[groupOf(S.tab)] = S.tab;
init3d(); full();
}

/* SP Furniture Studio — client BOQ reader.
   Turns BOQ rows (from Excel, CSV or pasted text) into a proposed furniture list:
   which BOQ lines are furniture, what kind, sizes and quantities. Pure functions, testable in Node. */
(function (root) {
'use strict';

/* ---------- reading ---------- */
function parseCSV(text) {
  const sep = (text.split('\n')[0].match(/\t/g) || []).length ? '\t' : (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === sep) { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim()));
}
const UNIT = /\b(nos?\.?|nr|numbers?|sets?|units?|pcs|lm|rm|l\.m|r\.m|m|sq\.?\s?ft|sqft|sq\.?\s?m|sqm|lot|item|each)\b/i;
/* pasted lines: "1.1 Bedroom wardrobe 1800 x 600 x 2400 mm   nos  2" */
function rowsFromText(text) {
  return String(text || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 3).map(l => {
    const m = /^(\d+(?:\.\d+)*[a-z]?\)?|[A-Z]\d*\.?)\s+(.*)$/.exec(l), ref = m ? m[1] : '', rest = m ? m[2] : l;
    const t = /(?:\b(nos?\.?|nr|sets?|units?|pcs|lm|rm|l\.m|r\.m|sq\.?\s?ft|sqft|sqm|each)\b\.?\s*)?(\d+(?:\.\d+)?)\s*$/i.exec(rest);
    let desc = rest, qty = 1, unit = '';
    if (t && !/[x×*]\s*$/i.test(rest.slice(0, t.index))) { qty = +t[2]; unit = (t[1] || '').toLowerCase(); desc = rest.slice(0, t.index).trim(); }
    return { ref, desc, qty, unit };
  });
}
/* table rows (Excel / CSV): find the header, the description, unit and quantity columns */
function rowsFromTable(rows) {
  const norm = rows.map(r => r.map(c => String(c == null ? '' : c).trim()));
  let hi = norm.findIndex(r => r.some(c => /desc|particular|item description|work/i.test(c)) && r.some(c => /qty|quant/i.test(c)));
  let dc = -1, qc = -1, uc = -1, rc = -1;
  if (hi >= 0) {
    norm[hi].forEach((c, i) => { if (dc < 0 && /desc|particular|work/i.test(c)) dc = i; if (qc < 0 && /qty|quant/i.test(c)) qc = i; if (uc < 0 && /^unit/i.test(c)) uc = i; if (rc < 0 && /^(item|no\.?|ref|s\.?\s?no)/i.test(c)) rc = i; });
  } else {
    const n = Math.max(...norm.map(r => r.length));
    const avgLen = i => norm.reduce((a, r) => a + (r[i] || '').length, 0) / norm.length;
    const numShare = i => norm.filter(r => /^\d+(\.\d+)?$/.test(r[i] || '')).length / norm.length;
    let best = 0; for (let i = 0; i < n; i++) if (avgLen(i) > best) { best = avgLen(i); dc = i; }
    for (let i = n - 1; i >= 0; i--) if (i !== dc && numShare(i) > 0.4) { qc = i; break; }
    hi = -1;
  }
  const out = [];
  norm.slice(hi + 1).forEach(r => {
    const desc = dc >= 0 ? r[dc] : r.join(' ');
    if (!desc || desc.length < 3) return;
    let qty = qc >= 0 ? parseFloat(String(r[qc]).replace(/,/g, '')) : 1;
    if (!(qty > 0)) qty = 0;
    out.push({ ref: rc >= 0 ? r[rc] : (dc > 0 ? r[0] : ''), desc, qty, unit: uc >= 0 ? (r[uc] || '').toLowerCase() : '' });
  });
  return out;
}

/* ---------- understanding ---------- */
const TYPES = [
  ['skip', 'Not furniture / skip'],
  ['wardrobe', 'Wardrobe'], ['pantry', 'Pantry / tall cupboard'], ['base', 'Kitchen base unit'], ['basedrw', 'Base, drawer over doors'], ['wall', 'Kitchen wall unit'], ['drawer', 'Drawer unit'], ['tv', 'TV unit'], ['shelf', 'Open shelf / book shelf'],
  ['st_table', 'Table / desk (steel base)'], ['st_rack', 'Steel shelf rack'], ['st_bed', 'Bed (steel frame)'], ['st_frame', 'Steel frame'],
  ['up_sofa', 'Sofa'], ['up_chair', 'Armchair'], ['up_head', 'Headboard'], ['up_bench', 'Bench / ottoman']
];
const RULES = [
  [/head\s?board/i, 'up_head'], [/sofa|settee|couch|seater/i, 'up_sofa'], [/arm\s?chair|lounge chair|easy chair|accent chair/i, 'up_chair'], [/bench|ottoman|pouf/i, 'up_bench'],
  [/\bbed\b|bed frame|bedstead/i, 'st_bed'],
  [/wardrobe|almirah|almari|closet|walk.?in/i, 'wardrobe'],
  [/(base|bottom|lower|under.?counter)\b.*drawer|drawer.*\b(base|bottom|lower)\b/i, 'basedrw'],
  [/(wall|top|upper|overhead|hanging)\s*(kitchen\s*)?(cabinet|cupboard|unit)|kitchen.*(wall|upper|overhead)/i, 'wall'],
  [/drawer\s*(unit|chest|cabinet|pedestal)|chest of drawers|pedestal/i, 'drawer'],
  [/(base|bottom|lower|floor|sink|under.?counter)\s*(kitchen\s*)?(cabinet|cupboard|unit)|kitchen.*(base|bottom|lower)|vanity|counter/i, 'base'],
  [/pantry|larder|tall (unit|cabinet|cupboard)|broom/i, 'pantry'],
  [/\btv\b|t\.v|media|entertainment|console/i, 'tv'],
  [/(steel|metal|ms|m\.s|iron|box bar).*(rack|shelf|shelving)|(rack|shelving).*(steel|metal|ms\b)/i, 'st_rack'],
  [/book\s?(shelf|case)|display (shelf|unit)|open shelf|shelf|shoe rack|rack/i, 'shelf'],
  [/table|desk|workstation|work station/i, 'st_table'],
  [/cupboard|cabinet|storage unit|filing/i, 'pantry']
];
const NOT_FURN = /\b(paint|plaster|tile|tiling|ceiling|electrical|wiring|plumb|concrete|brick|masonry|excavat|floor(ing)?\s*(tile|finish)|curtain|blind|glass partition|door frame|window|preliminar|provisional|contingenc|vat|total|transport|mobiliz)\w*/i;
function classify(desc) {
  if (NOT_FURN.test(desc) && !/cabinet|wardrobe|cupboard|furniture|table|chair|sofa|bed/i.test(desc)) return 'skip';
  for (const [re, t] of RULES) if (re.test(desc)) return t;
  return 'skip';
}
const conv = (v, u, feetCtx) => {
  u = (u || '').toLowerCase();
  if (u === 'mm') return v; if (u === 'cm') return v * 10; if (u === 'm') return v * 1000;
  if (u === 'ft' || u === 'feet' || u === "'") return v * 304.8; if (u === 'in' || u === 'inch' || u === 'inches' || u === '"') return v * 25.4;
  if (feetCtx && v <= 12) return v * 304.8;
  if (v < 10) return v * 1000;
  return v;
};
const U = `(mm|cm|m|ft|feet|'|"|in|inch(?:es)?)?`;
function sizes(desc, type) {
  const s = String(desc).replace(/[×*]/g, 'x'), feetCtx = /\bft\b|feet|'/i.test(s), out = {};
  const lab = [...s.matchAll(/\b(W|L|H|D|width|length|height|depth|ht|dp)\s*[:=.]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|')?/gi)];
  if (lab.length < 2) { const suf = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|')?\s*(W|L|H|D)\b/gi)]; if (suf.length >= 2) { suf.forEach(m => { const k = m[3].toUpperCase(), v = Math.round(conv(+m[1], m[2], feetCtx)); out[k === 'L' ? 'W' : k] = v; }); return out; } }
  if (lab.length >= 2) {
    lab.forEach(m => { const k = m[1].toLowerCase(), v = Math.round(conv(+m[2], m[3], feetCtx)); if (/^(w|width|l|length)$/.test(k)) out.W = out.W || v; else if (/^(h|height|ht)$/.test(k)) out.H = v; else if (/^(d|depth|dp)$/.test(k)) out.D = v; });
    return out;
  }
  const re = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${U}\\s*(?:x|by)\\s*(\\d+(?:\\.\\d+)?)\\s*${U}(?:\\s*(?:x|by)\\s*(\\d+(?:\\.\\d+)?)\\s*${U})?`, 'i');
  const m = re.exec(s);
  const tall = /wardrobe|pantry|shelf|head|st_rack|st_frame/.test(type), flat = /st_table|st_bed|up_bench|base|drawer|tv|up_sofa|up_chair/.test(type);
  if (m) {
    const lastU = m[6] || m[4] || m[2];
    const a = Math.round(conv(+m[1], m[2] || lastU, feetCtx)), b = Math.round(conv(+m[3], m[4] || lastU, feetCtx)), c = m[5] ? Math.round(conv(+m[5], m[6] || lastU, feetCtx)) : 0;
    if (c) { out.W = a; out.D = b; out.H = c; if (b > c && tall) { out.D = c; out.H = b; } }
    else if (tall || type === 'up_head' || type === 'wall') { out.W = a; out.H = b; }
    else { out.W = a; out.D = b; }
    return out;
  }
  const words = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|feet|')?\s*(deep|depth|long|length|wide|width|high|height|tall|run)\b/gi)];
  if (words.length) {
    words.forEach(w => { const v = Math.round(conv(+w[1], w[2], feetCtx)), k = w[3].toLowerCase(); if (/deep|depth/.test(k)) out.D = v; else if (/high|height|tall/.test(k)) out.H = v; else out.W = v; });
    if (out.W || out.H || out.D) return out;
  }
  const one = /(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|feet|')\s*(long|length|wide|width|run)?/i.exec(s) || /(length|long|width|wide)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|ft)?/i.exec(s);
  if (one) { const v = one[1] && /^\d/.test(one[1]) ? conv(+one[1], one[2], feetCtx) : conv(+one[2], one[3], feetCtx); if (v >= 300 && v <= 8000) out.W = Math.round(v); }
  return out;
}
function propose(rows) {
  return rows.map((r, i) => {
    const type = classify(r.desc), sz = sizes(r.desc, type), unit = (r.unit || '').toLowerCase();
    let qty = r.qty > 0 ? r.qty : 1;
    if (/^(lm|rm|l\.m|r\.m|m)$/.test(unit) && type !== 'skip') { if (!sz.W) sz.W = Math.round(qty * 1000); qty = 1; }
    if (/^(sq|sqft|sqm)/.test(unit)) qty = 1;
    const seats = /(\d)\s*-?\s*seater/i.exec(r.desc);
    const name = (r.desc.replace(/\s+/g, ' ').replace(/\b\d+(\.\d+)?\s*(mm|cm)?\s*x\s*\d+(\.\d+)?\s*(mm|cm)?(\s*x\s*\d+(\.\d+)?\s*(mm|cm)?)?/gi, '').replace(/\d+(\.\d+)?\s*(mm|cm|m|ft|')?\s*(W|L|H|D|wide|deep|high|long|height|depth|width|length)\b\s*(x)?/gi, '').replace(/\b(W|L|H|D|width|length|height|depth)\s*[:=]?\s*\d+(\.\d+)?\s*(mm|cm|m)?/gi, '').replace(/\s+(x|by|and)\s*$/i, '').replace(/\s{2,}/g, ' ').trim().split(/[,;(]/)[0] || r.desc).slice(0, 48).trim();
    return { i, on: type !== 'skip', type, ref: r.ref || '', desc: r.desc, name, qty: Math.max(1, Math.round(qty)), W: sz.W || 0, H: sz.H || 0, D: sz.D || 0, seats: seats ? +seats[1] : 0 };
  });
}

const API = { parseCSV, rowsFromText, rowsFromTable, classify, sizes, propose, TYPES };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SPB = API;
})(typeof window !== 'undefined' ? window : globalThis);

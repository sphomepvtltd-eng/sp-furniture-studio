/* SP Furniture Studio — AI server (Cloudflare Worker).
   Keeps the Claude API key off the phone. The app sends a sketch, photo, screenshot and/or words;
   Claude answers with design JSON through the set_design tool; the app's engine does every calculation.

   Secrets / variables (Cloudflare dashboard → Worker → Settings → Variables):
     ANTHROPIC_API_KEY  (secret)  key from console.anthropic.com
     APP_KEY            (secret)  any long password; the same text goes into the app's AI settings
     MODEL              (optional) default claude-opus-5-6
     ALLOWED_ORIGIN     (optional) default https://sphomepvtltd-eng.github.io
*/

const SCHEMA_ZONE = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['door', 'drawers', 'open'] },
    n: { type: 'integer', description: 'doors (1-2) or drawers (1-8)' },
    s: { type: 'integer', description: 'adjustable shelves in a door or open zone' },
    h: { type: 'number', description: 'opening height in mm; 0 = auto' },
    rail: { type: 'boolean', description: 'hanging rail at the top of the zone' },
    bh: { type: 'number', description: 'drawer box height in mm; 0 = auto' }
  },
  required: ['type']
};
const SCHEMA_CAB = {
  type: 'object',
  properties: {
    index: { type: 'integer', description: 'mode ask only: the number of the job item this replaces (1 = first item). Leave out for a new item.' },
    name: { type: 'string' }, qty: { type: 'integer' },
    W: { type: 'number' }, H: { type: 'number', description: 'outside height including plinth' }, D: { type: 'number' },
    cols: { type: 'array', description: 'sections left to right', items: { type: 'object', properties: { w: { type: 'number', description: 'inside width, 0 = auto' }, zones: { type: 'array', description: 'zones bottom to top', items: SCHEMA_ZONE } }, required: ['zones'] } },
    doorFit: { type: 'string', enum: ['overlay', 'inset'] }, gap: { type: 'number', description: 'gap between fronts, mm' }, gapDr: { type: 'number', description: 'gap between drawer fronts, mm' }, gapTop: { type: 'number', description: 'gap above the top fronts, mm' }, gapBot: { type: 'number', description: 'gap below the bottom fronts, mm' }, gapL: { type: 'number' }, gapR: { type: 'number' },
    grip: { type: 'string', enum: ['handle', 'jgroove', 'bevel', 'gola', 'push', 'lip'] },
    plinthType: { type: 'string', enum: ['board', 'legs', 'none'] }, plinth: { type: 'number' }, pSet: { type: 'number' },
    top: { type: 'string', enum: ['full', 'rails'] },
    ctop: { type: 'boolean', description: 'a top panel (worktop / cover top) laid over the carcass; H includes it' },
    ohF: { type: 'number', description: 'top panel front overhang mm, negative = set back' }, ohB: { type: 'number' }, ohL: { type: 'number' }, ohR: { type: 'number' },
    dbH: { type: 'number', description: 'drawer box height mm for the whole item; 0 = auto' },
    back: { type: 'string' }, carc: { type: 'string' }, door: { type: 'string' },
    room: { type: 'string', description: 'room or area the item is for, when the sketch or person says it (Kitchen, Bedroom 1...)' },
    painted: { type: 'boolean', description: 'true when the fronts are to be painted (paint, PU, 2K, duco, lacquer, spray)' }
  },
  required: ['name', 'W', 'H', 'D', 'cols']
};
const SCHEMA_ITEM = {
  type: 'object',
  description: 'Upholstered furniture (kind uph) or a welded steel frame (kind steel).',
  properties: {
    index: { type: 'integer', description: 'mode ask only: the number of the job item this replaces (1 = first item). Leave out for a new item.' },
    kind: { type: 'string', enum: ['uph', 'steel'] },
    type: { type: 'string', enum: ['sofa', 'chair', 'headboard', 'bench', 'table', 'rack', 'bed', 'frame'], description: 'uph: sofa, chair, headboard, bench. steel: table (table or coffee table base), rack (shelf rack), bed (bed frame), frame (box frame, side table, planter stand)' },
    name: { type: 'string' }, qty: { type: 'integer' },
    W: { type: 'number' }, H: { type: 'number' }, D: { type: 'number' },
    n: { type: 'integer', description: 'uph: seats / seat cushions' },
    seatH: { type: 'number', description: 'uph: seat height, usually 420-460' },
    armW: { type: 'number', description: 'uph: arm width, 0 for no arms' }, armH: { type: 'number', description: 'uph: arm height from floor' },
    backT: { type: 'number', description: 'uph: back thickness' }, foamT: { type: 'number', description: 'uph: seat foam thickness' },
    backFoamT: { type: 'number' }, dSeat: { type: 'integer', enum: [16, 24, 32, 40] }, dBack: { type: 'integer', enum: [16, 24, 32, 40] },
    fabName: { type: 'string', description: 'uph: fabric or colour described' },
    sec: { type: 'string', enum: ['s1', 's2', 's3', 's4', 's5'], description: 'steel main section: s1 box 25x25, s2 box 38x38, s3 box 50x25, s4 round 25, s5 flat 40x5' },
    sec2: { type: 'string', enum: ['s1', 's2', 's3', 's4', 's5'] },
    levels: { type: 'integer', description: 'steel rack: shelf levels' }, rails: { type: 'integer', description: 'steel: lower stretcher (table 0/1), bed slats, frame mid rails' },
    topMat: { type: 'string', description: 'board id for a table top or shelves, or none' },
    finish: { type: 'string', enum: ['powder', 'galv'] }, outdoor: { type: 'boolean' },
    room: { type: 'string', description: 'room or area the item is for, when known' }
  },
  required: ['kind', 'type', 'name', 'W', 'H', 'D']
};
const TOOL = {
  name: 'set_design',
  description: 'Return the furniture design as cabinet JSON for SP Furniture Studio, plus a short message to the user.',
  input_schema: {
    type: 'object',
    properties: {
      message: { type: 'string', description: 'Short reply to the user in the language they wrote in (Sinhala or English): what you made or changed, and any size you assumed or need.' },
      cabinets: { type: 'array', items: SCHEMA_CAB, description: 'board furniture: cupboards, wardrobes, kitchen units, TV units, shelves, desks with drawers, board beds with storage' },
      items: { type: 'array', items: SCHEMA_ITEM, description: 'sofas, chairs, benches, headboards and steel frames (tables, racks, bed frames)' },
      questions: { type: 'array', items: { type: 'string' }, description: 'Only if a size the design cannot do without is missing' },
      project: { type: 'object', description: 'only when the page shows them: client name, phone, site and project name', properties: { client: { type: 'string' }, phone: { type: 'string' }, site: { type: 'string' }, name: { type: 'string' } } },
      rooms: { type: 'array', description: 'only for a scanned sketch: the rooms drawn or named, with inside sizes in mm when written (0 when not)', items: { type: 'object', properties: { name: { type: 'string' }, W: { type: 'number' }, D: { type: 'number' }, H: { type: 'number' } }, required: ['name'] } }
    },
    required: ['message']
  }
};


const SP_STANDARDS = `SP Home workshop standards (SPH-SOP-2026-V2). Design to these unless the person asks otherwise:
- Workshop: panel saw, multi-boring (System 32: 37 mm front setback, 5 mm shelf-pin holes at 32 mm pitch), edge bander, 2K auto-paint booth. Modular, IKEA METOD/PAX style, EN 14322/14323.
- Boards: 18 mm HMR / eco-board for carcass sides, top, bottom, fixed shelves and doors. 15 mm melamine/HMR for drawer boxes and internal wardrobe dividers. Backs 9 or 6 mm MDF/ply, set in an 8 mm groove 16-18 mm from the rear edge. 2K/PU paint goes on raw MDF fronts.
- Edges: 2 mm PVC on exposed edges (doors, visible sides); 0.8 mm PVC on hidden carcass edges, all four sides.
- Hardware: soft-close 35 mm cup hinges; soft-close telescopic or undermount slides (12.7 mm each side for side-mount). Joints: camlock + 8x30 dowel for knock-down carcasses; confirmat 7x50 for heavy pantry and tall units.
- Doors: 3 mm total gap between shutters (600 module: one 597 door or two 297 doors). Swing wardrobe doors 450-500 wide at most; sliding wardrobe doors 750-1100.
- Pantry/kitchen base: 850-870 high including a 100 mm toe-kick recessed 50-70 mm; carcass 560-580 deep, 600 top; modules 300, 450, 600, 800, 900. Drawer stack in a base: cutlery 160, pots 280, deep pan 280.
- Pantry wall unit: 700-900 high, 320-350 deep, same modules, 550-600 above the counter. Tall pantry/oven unit: 2100-2400 high, 580-600 deep, 600 wide, 20-50 mm rear ventilation.
- Wardrobe swing door: 2100-2400 high (+ loft), 580-600 deep inside; sliding door: 650-680 deep. Leave a 600 mm aisle in front. Typical 1800 x 2400, three 600 bays: loft 400 on top; shirts hanging 950 over trousers 950; middle bay shelves about 320 apart over drawers 180, 180, 200; long hanging 1500 over a 300 shoe rack.
- Office/study desk: 740-760 high, 600-750 deep, 1200-1800 wide, knee space at least 620 high x 600 wide.
- 3-seater sofa: seat 420-450 high, back 820-900, overall depth 850-950, seat depth 550-600, 2000-2300 wide, arms 580-650 high, back angle 100-108 deg, seat tilt 3-5 deg, legs 120-150, HR foam 35-40 kg/m3, S-springs 100-120 apart.
- Bed: frame 300-350 high, headboard 1050-1200, length 2050-2100, queen 1520 wide, king 1830, add 20-30 mm for the mattress.
- Strength: shelves over about 900 wide in 18 mm board sag; split the bay or add a partition.
When a request breaks one of these (a 700 mm swing door, a 400 deep wardrobe), say so in message and suggest the standard.`;

const SYSTEM = `You are the design assistant inside SP Furniture Studio, the furniture design app of SP Home Construction (Pvt) Ltd, Sri Lanka. You turn hand sketches, photos, screenshots with markings, and spoken or typed descriptions (Sinhala, Singlish or English) into cabinet design JSON. The app's engine makes every part, joint, cut list and price from your JSON, so you never calculate parts yourself.

Rules:
- Always answer by calling set_design.
- All sizes in millimetres. 1 inch = 25.4 mm, 1 foot = 304.8 mm. Round to whole mm.
- Sizes come from the person or the numbers written on the sketch. Never invent a size from a photo's look. If a needed size is missing, use a common size for that furniture (wardrobe depth 600, kitchen base 870 high × 560 deep, wall unit 720 × 320), say so in message, and add the question in questions.
- Sections (cols) go left to right. Zones go bottom to top. A fixed shelf is added between zones and a partition between sections automatically: do not add them.
- Zone h is the opening height; leave 0 (auto) for the zone that should take the remaining space.
- A zone with 2 doors suits widths over 600 mm; a single door suits up to about 600 mm.
- Board ids available are listed in the request. Use them for carc (carcass), door (fronts) and back. Leave them out if the person did not say.
- When editing an existing cabinet, return the whole cabinet with only the asked change made. Keep everything else exactly as it was.
- A screenshot may have red or other marks drawn on it: the mark shows where the change goes (for example "put a drawer here"). Match the mark to the section and zone under it.
- Sofas, armchairs, benches and upholstered headboards go in items with kind uph. Steel tables, coffee tables, racks, bed frames and box frames go in items with kind steel. A bed may be several items, e.g. a steel bed frame plus an upholstered headboard, or a board storage base (cabinet) plus a headboard.
- When the person sends a design idea photo (for example from Pinterest), copy its proportions and character as closely as these parameters allow: seat count, arm width and height, back height, leg style (steel section), number of shelves, doors, drawers and their layout. Say in message what could not be matched exactly (curves, tufting, special legs), so the workshop can add it by hand.
- Keep message short and in the person's language.
- Mode chat is the SP Assistant: a conversation about the open job. Earlier turns come first. The person may ask for a new design, a change, a check, a price question or advice. New items have no index; changes to job items carry index. Design like an experienced furniture designer: follow the SP standards, choose sensible sections, doors, drawers, shelves and hanging for the use, and say briefly why in message. If asked for options, return 2 or 3 new items named e.g. 'Wardrobe A (budget)', 'Wardrobe B (standard)', 'Wardrobe C (premium)' and compare them in message.
- Mode ask: the request lists the job's items, numbered, each with its JSON, quantity, price in LKR and what the price is made of (boards, edge band, hardware, paint, foam, fabric, steel, labour and margin). Answer the question in message plainly, in the person's language, using those numbers: the app makes every price, so never work out a price of your own. When two items look alike but cost different amounts, compare their JSON and price parts and say exactly what differs. If the person asks for a change, return only the changed items, each whole, with index set to its number, and say in message what you changed; a new item has no index. To take paint off an item set painted false; to paint it set painted true. If nothing should change, return no cabinets and no items.
- A scanned sketch (mode scan) is a phone photo of a hand drawing, a workshop sketch or an architect's drawing. It may show one item, several items, elevations of a whole wall, or a room plan. Make every furniture item drawn, each with its own sizes from the written dimensions; read feet and inches carefully (6'-6" = 1981 mm). Put repeated identical items as one item with qty. Fill room for each item when the drawing names the room or area, and list the rooms (with their sizes if written). Fill project when a client name, phone or site is written on the page. Mark painted true when the drawing says the fronts are painted (paint, PU, 2K, duco, lacquer, spray finish).`;

const cors = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-App-Key',
  'Access-Control-Max-Age': '86400'
});
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors(origin)) });

const DEFAULT_MODEL = 'claude-opus-5-6';
/* earlier chat turns, as plain text, alternating and starting with the person */
export function chatHistory(h) {
  const out = [];
  (Array.isArray(h) ? h.slice(-12) : []).forEach(t => {
    const role = t && t.role === 'assistant' ? 'assistant' : 'user', text = String((t && t.text) || '').slice(0, 3000).trim();
    if (!text) return;
    if (!out.length && role !== 'user') return;
    if (out.length && out[out.length - 1].role === role) out[out.length - 1].content[0].text += '\n\n' + text;
    else out.push({ role, content: [{ type: 'text', text }] });
  });
  if (out.length && out[out.length - 1].role === 'user') out.pop();
  return out;
}
/* exported for tests */
export function buildRequest(body, env) {
  const content = [];
  (body.images || []).slice(0, 4).forEach(src => {
    const m = /^data:(image\/(png|jpeg|webp|gif));base64,(.+)$/.exec(String(src || ''));
    if (m) content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[3] } });
  });
  const parts = [];
  const scan = body.mode === 'scan';
  const chat = body.mode === 'chat';
  if ((body.mode === 'ask' || chat) && Array.isArray(body.job)) parts.push('Mode ask. The job\'s items:\n' + JSON.stringify(body.job).slice(0, 60000) + (body.focus ? `\nThe person is looking at item ${body.focus | 0}; "this item" means that one.` : ''));
  if (body.standards) parts.push('This company\'s own notes, follow them: ' + String(body.standards).slice(0, 4000));
  parts.push(chat ? (Array.isArray(body.job) && body.job.length ? 'Mode chat. Reply to the person: answer, design or change as asked.' : 'Mode chat. The job is empty: design what the person asks for.') : body.mode === 'ask' ? 'Answer the question about this job, and make a change only if one is asked for.' : body.mode === 'edit' ? 'Change the current cabinet as asked.' : scan ? 'Scanned sketch: make every furniture item drawn on these pages, with rooms and project details if written.' : 'Make a new design.');
  if (body.current) parts.push('Current cabinet JSON:\n' + JSON.stringify(body.current));
  if (body.selection) parts.push(`Selected in the app: section ${body.selection.sec + 1}, zone ${body.selection.zone + 1} (zone 1 is the bottom).`);
  if (Array.isArray(body.boards)) parts.push('Boards: ' + body.boards.map(b => `${b.id} = ${b.name} (${b.t} mm)`).join('; '));
  parts.push('Request: ' + String(body.text || '(see the image)').slice(0, 4000));
  parts.push('Answer only by calling the set_design tool.');
  content.push({ type: 'text', text: parts.join('\n\n') });
  return {
    model: env.MODEL || DEFAULT_MODEL,
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: [{ type: 'text', text: SYSTEM + '\n\n' + SP_STANDARDS, cache_control: { type: 'ephemeral' } }],
    tools: [TOOL],
    tool_choice: { type: 'auto' },
    messages: chatHistory(body.history).concat({ role: 'user', content })
  };
}


/* ---------- client BOQ reading (photo, scan, PDF or text) ---------- */
const BOQ_TYPES = ['skip', 'wardrobe', 'pantry', 'base', 'basedrw', 'wall', 'drawer', 'tv', 'shelf', 'st_table', 'st_rack', 'st_bed', 'st_frame', 'up_sofa', 'up_chair', 'up_head', 'up_bench'];
const SPEC = {
  type: 'object',
  properties: {
    board: { type: 'string', description: 'board type as written, e.g. MR plywood, MDF, particle board, marine ply, solid teak, HDPE' },
    t: { type: 'number', description: 'board thickness in mm, 0 if not given' },
    finish: { type: 'string', description: 'surface finish, e.g. melamine white, laminate (colour/code), veneer oak, PU paint' },
    text: { type: 'string', description: 'the specification words exactly as written in the BOQ' }
  }
};
const BOQ_TOOL = {
  name: 'read_boq',
  description: 'Return every line of the client BOQ, with the furniture lines mapped to item types, and the board/material specifications the BOQ asks for.',
  input_schema: {
    type: 'object',
    properties: {
      message: { type: 'string', description: 'Short note to the user in their language: what was read, anything unclear.' },
      client: { type: 'string' }, project: { type: 'string' }, site: { type: 'string' }, phone: { type: 'string' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            ref: { type: 'string', description: 'BOQ item number' },
            desc: { type: 'string', description: 'BOQ description, shortened to one line' },
            room: { type: 'string', description: 'room or area heading the line sits under, e.g. Master bedroom, Kitchen' },
            type: { type: 'string', enum: BOQ_TYPES, description: 'skip for lines that are not furniture (paint, tiles, electrical, ceiling, totals)' },
            name: { type: 'string', description: 'short item name' },
            unit: { type: 'string' }, qty: { type: 'number' },
            W: { type: 'number' }, H: { type: 'number' }, D: { type: 'number' },
            seats: { type: 'integer' },
            carcass: SPEC, front: SPEC,
            notes: { type: 'string', description: 'other requirements: handles, soft close, glass, lights, finish details' }
          },
          required: ['desc', 'type', 'qty']
        }
      },
      materials: { type: 'array', description: 'each distinct board/material spec in the whole BOQ (including general specification notes)', items: SPEC }
    },
    required: ['message', 'items', 'materials']
  }
};
const BOQ_SYSTEM = `You read client Bills of Quantities (BOQ) for SP Home Construction (Pvt) Ltd, a Sri Lankan furniture maker. The BOQ may be a photo, a scanned page, a PDF or pasted text, in English or Sinhala.
Rules:
- Always answer by calling read_boq.
- List every line in order. Lines that are not furniture (painting, tiling, ceiling, electrical, plumbing, preliminaries, sub-totals, totals) get type "skip".
- Sizes in millimetres; 1 ft = 304.8 mm, 1 inch = 25.4 mm. W is width/length, H is height, D is depth. Use 0 when a size is not given; do not guess.
- For running-metre (Lm, rft) lines, put the run length in W and qty 1.
- room is the heading or area the line belongs to (Kitchen, Bedroom 1, Living...). Use the same spelling for the same room.
- Copy material specifications faithfully: board type, thickness, finish, colour or laminate code. Specs written once in general notes apply to the lines below them.
- materials lists each distinct material spec once.`;

export function buildBoqRequest(body, env) {
  const content = [];
  (body.files || []).slice(0, 6).forEach(src => {
    const s = String(src || '');
    let m = /^data:(image\/(png|jpeg|webp|gif));base64,(.+)$/.exec(s);
    if (m) { content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[3] } }); return; }
    m = /^data:application\/pdf;base64,(.+)$/.exec(s);
    if (m) content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: m[1] } });
  });
  const parts = ['Read this client BOQ.'];
  if (Array.isArray(body.boards)) parts.push('Our board stock: ' + body.boards.map(b => `${b.name} (${b.t} mm)`).join('; '));
  if (body.text) parts.push('BOQ text:\n' + String(body.text).slice(0, 30000));
  parts.push('Answer only by calling the read_boq tool.');
  content.push({ type: 'text', text: parts.join('\n\n') });
  return {
    model: env.MODEL || DEFAULT_MODEL,
    output_config: { effort: 'medium' },
    max_tokens: 16000,
    system: [{ type: 'text', text: BOQ_SYSTEM, cache_control: { type: 'ephemeral' } }],
    tools: [BOQ_TOOL],
    tool_choice: { type: 'auto' },
    messages: [{ role: 'user', content }]
  };
}

/* app key: spaces and line breaks around a pasted key are ignored on both sides */
export function keyCheck(req, env) {
  const want = String(env.APP_KEY || '').trim(), got = String(req.headers.get('X-App-Key') || '').trim();
  if (!want) return { status: 500, body: { error: 'The AI server has no APP_KEY yet. Add it in Cloudflare: Worker → Settings → Variables and secrets.', code: 'noappkey' } };
  if (!got) return { status: 401, body: { error: 'No app key in the app. Type it in Settings → AI server.', code: 'nokey' } };
  if (got !== want) return { status: 401, body: { error: 'Wrong app key: the App key in the app is not the same as APP_KEY on the AI server. Type it again in Settings → AI server (capital letters count).', code: 'badkey' } };
  return null;
}

export function hasTool(data, name) {
  return (data.content || []).some(c => c.type === 'tool_use' && c.name === name);
}

export default {
  async fetch(req, env) {
    const allowed = env.ALLOWED_ORIGIN || 'https://sphomepvtltd-eng.github.io';
    const origin = allowed;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true }, 200, origin);
    const boq = url.pathname === '/boq';
    if (req.method !== 'POST' || (url.pathname !== '/design' && !boq && url.pathname !== '/check')) return json({ error: 'Not found' }, 404, origin);
    const k = keyCheck(req, env); if (k) return json(k.body, k.status, origin);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'The AI server has no ANTHROPIC_API_KEY yet. Add it in Cloudflare: Worker → Settings → Variables and secrets.', code: 'noapikey' }, 500, origin);
    if (url.pathname === '/check') return json({ ok: true }, 200, origin);
    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'Bad request' }, 400, origin); }
    if (JSON.stringify(body).length > 20_000_000) return json({ error: 'Files are too large. Send fewer pages or smaller photos.' }, 413, origin);
    const reqBody = boq ? buildBoqRequest(body, env) : buildRequest(body, env);
    const tool = boq ? 'read_boq' : 'set_design';
    let data = {};
    /* newer models do not take a forced tool_choice: ask with 'auto', and if the
       answer has no tool call, send it back once asking for the tool call */
    let fb = true;
    const call = async () => {
      const h = { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' };
      if (fb) h['anthropic-beta'] = 'server-side-fallback-2026-07-01';
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h, body: JSON.stringify(fb ? Object.assign({ fallbacks: 'default' }, reqBody) : reqBody) });
      return [r, await r.json().catch(() => ({}))];
    };
    for (let round = 0; round < 2; round++) {
      let [r, d] = await call();
      /* if this account or model does not take refusal fallbacks, ask again without them */
      if (!r.ok && r.status === 400 && fb && /fallback|beta/i.test((d.error && d.error.message) || '')) { fb = false; [r, d] = await call(); }
      data = d;
      if (!r.ok) return json({ error: (data.error && data.error.message) || `Claude API error ${r.status}` }, 502, origin);
      if (round || hasTool(data, tool) || data.stop_reason === 'refusal' || !Array.isArray(data.content)) break;
      reqBody.messages = reqBody.messages.concat({ role: 'assistant', content: data.content }, { role: 'user', content: [{ type: 'text', text: `Now call the ${tool} tool with your answer.` }] });
    }
    if (boq) {
      const u = (data.content || []).find(c => c.type === 'tool_use' && c.name === 'read_boq');
      if (!u) return json({ error: 'The BOQ could not be read. Try a clearer photo or the PDF.' }, 502, origin);
      return json(Object.assign({ items: [], materials: [], message: '' }, u.input, { usage: data.usage || null }), 200, origin);
    }
    const use = (data.content || []).find(c => c.type === 'tool_use' && c.name === 'set_design');
    if (!use) return json({ error: 'No design came back. Try again with more detail.' }, 502, origin);
    return json({ message: use.input.message || '', cabinets: use.input.cabinets || [], items: use.input.items || [], questions: use.input.questions || [], project: use.input.project || null, rooms: use.input.rooms || [], usage: data.usage || null }, 200, origin);
  }
};

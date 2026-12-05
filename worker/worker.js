/* SP Furniture Studio — AI server (Cloudflare Worker).
   Keeps the Claude API key off the phone. The app sends a sketch, photo, screenshot and/or words;
   Claude answers with design JSON through the set_design tool; the app's engine does every calculation.

   Secrets / variables (Cloudflare dashboard → Worker → Settings → Variables):
     ANTHROPIC_API_KEY  (secret)  key from console.anthropic.com
     APP_KEY            (secret)  any long password; the same text goes into the app's AI settings
     MODEL              (optional) default claude-sonnet-5-5
     ALLOWED_ORIGIN     (optional) default https://sphomepvtltd-eng.github.io
*/

const SCHEMA_ZONE = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['door', 'drawers', 'open'] },
    n: { type: 'integer', description: 'doors (1-2) or drawers (1-8)' },
    s: { type: 'integer', description: 'adjustable shelves in a door or open zone' },
    h: { type: 'number', description: 'opening height in mm; 0 = auto' },
    rail: { type: 'boolean', description: 'hanging rail at the top of the zone' }
  },
  required: ['type']
};
const SCHEMA_CAB = {
  type: 'object',
  properties: {
    name: { type: 'string' }, qty: { type: 'integer' },
    W: { type: 'number' }, H: { type: 'number', description: 'outside height including plinth' }, D: { type: 'number' },
    cols: { type: 'array', description: 'sections left to right', items: { type: 'object', properties: { w: { type: 'number', description: 'inside width, 0 = auto' }, zones: { type: 'array', description: 'zones bottom to top', items: SCHEMA_ZONE } }, required: ['zones'] } },
    doorFit: { type: 'string', enum: ['overlay', 'inset'] }, gap: { type: 'number' },
    grip: { type: 'string', enum: ['handle', 'jgroove', 'bevel', 'gola', 'push', 'lip'] },
    plinthType: { type: 'string', enum: ['board', 'legs', 'none'] }, plinth: { type: 'number' }, pSet: { type: 'number' },
    top: { type: 'string', enum: ['full', 'rails'] },
    back: { type: 'string' }, carc: { type: 'string' }, door: { type: 'string' }
  },
  required: ['name', 'W', 'H', 'D', 'cols']
};
const TOOL = {
  name: 'set_design',
  description: 'Return the furniture design as cabinet JSON for SP Furniture Studio, plus a short message to the user.',
  input_schema: {
    type: 'object',
    properties: {
      message: { type: 'string', description: 'Short reply to the user in the language they wrote in (Sinhala or English): what you made or changed, and any size you assumed or need.' },
      cabinets: { type: 'array', items: SCHEMA_CAB },
      questions: { type: 'array', items: { type: 'string' }, description: 'Only if a size the design cannot do without is missing' }
    },
    required: ['message', 'cabinets']
  }
};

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
- Keep message short and in the person's language.`;

const cors = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-App-Key',
  'Access-Control-Max-Age': '86400'
});
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors(origin)) });

/* exported for tests */
export function buildRequest(body, env) {
  const content = [];
  (body.images || []).slice(0, 4).forEach(src => {
    const m = /^data:(image\/(png|jpeg|webp|gif));base64,(.+)$/.exec(String(src || ''));
    if (m) content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[3] } });
  });
  const parts = [];
  parts.push(body.mode === 'edit' ? 'Change the current cabinet as asked.' : 'Make a new design.');
  if (body.current) parts.push('Current cabinet JSON:\n' + JSON.stringify(body.current));
  if (body.selection) parts.push(`Selected in the app: section ${body.selection.sec + 1}, zone ${body.selection.zone + 1} (zone 1 is the bottom).`);
  if (Array.isArray(body.boards)) parts.push('Boards: ' + body.boards.map(b => `${b.id} = ${b.name} (${b.t} mm)`).join('; '));
  parts.push('Request: ' + String(body.text || '(see the image)').slice(0, 4000));
  content.push({ type: 'text', text: parts.join('\n\n') });
  return {
    model: env.MODEL || 'claude-sonnet-5-5',
    max_tokens: 4000,
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    tools: [TOOL],
    tool_choice: { type: 'tool', name: 'set_design' },
    messages: [{ role: 'user', content }]
  };
}

export default {
  async fetch(req, env) {
    const allowed = env.ALLOWED_ORIGIN || 'https://sphomepvtltd-eng.github.io';
    const origin = allowed;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true }, 200, origin);
    if (req.method !== 'POST' || url.pathname !== '/design') return json({ error: 'Not found' }, 404, origin);
    if (!env.APP_KEY || req.headers.get('X-App-Key') !== env.APP_KEY) return json({ error: 'Wrong app key. Check the AI settings in the app.' }, 401, origin);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'The server has no ANTHROPIC_API_KEY yet.' }, 500, origin);
    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'Bad request' }, 400, origin); }
    if (JSON.stringify(body).length > 8_000_000) return json({ error: 'Images are too large. Send fewer or smaller photos.' }, 413, origin);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(buildRequest(body, env))
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: (data.error && data.error.message) || `Claude API error ${r.status}` }, 502, origin);
    const use = (data.content || []).find(c => c.type === 'tool_use' && c.name === 'set_design');
    if (!use) return json({ error: 'No design came back. Try again with more detail.' }, 502, origin);
    return json({ message: use.input.message || '', cabinets: use.input.cabinets || [], questions: use.input.questions || [], usage: data.usage || null }, 200, origin);
  }
};

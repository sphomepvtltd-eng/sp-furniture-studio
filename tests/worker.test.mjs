/* AI server tests: node tests/worker.test.mjs (no network: the Claude API is mocked) */
import worker, { buildRequest } from '../worker/worker.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } };
const env = { APP_KEY: 'k1', ANTHROPIC_API_KEY: 'sk-test' };
const req = buildRequest({ mode: 'edit', text: 'add 2 drawers', images: ['data:image/jpeg;base64,AAAA', 'bad'], current: { W: 600 }, selection: { sec: 0, zone: 1 }, boards: [{ id: 'm1', name: 'White', t: 18 }] }, env);
ok(req.model === 'claude-sonnet-5-5', 'default model');
ok(req.messages[0].content.filter(c => c.type === 'image').length === 1, 'one valid image kept');
ok(req.tool_choice.name === 'set_design', 'forced tool');
ok(/zone 2/.test(req.messages[0].content.at(-1).text), 'selection passed');
globalThis.fetch = async (url, init) => { ok(init.headers['x-api-key'] === 'sk-test', 'api key sent'); return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'set_design', input: { message: 'ok', cabinets: [{ name: 'X', W: 600, H: 900, D: 500, cols: [{ zones: [{ type: 'drawers', n: 2 }] }] }] } }], usage: { input_tokens: 10 } }), { status: 200 }); };
const post = (key, body) => worker.fetch(new Request('https://w.example/design', { method: 'POST', headers: { 'X-App-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);
ok((await post('wrong', {})).status === 401, 'wrong key refused');
const r = await post('k1', { mode: 'new', text: 'drawer unit' }); const d = await r.json();
ok(r.status === 200 && d.cabinets.length === 1 && d.message === 'ok', 'design returned');
ok((await worker.fetch(new Request('https://w.example/design', { method: 'OPTIONS' }), env)).status === 204, 'CORS preflight');
console.log(fails ? `${fails} failed` : 'Worker checks passed'); process.exit(fails ? 1 : 0);

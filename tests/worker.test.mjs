/* AI server tests: node tests/worker.test.mjs (no network: the Claude API is mocked) */
import worker, { buildRequest, buildBoqRequest, chatHistory } from '../worker/worker.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } };
const env = { APP_KEY: 'k1', ANTHROPIC_API_KEY: 'sk-test' };
const req = buildRequest({ mode: 'edit', text: 'add 2 drawers', images: ['data:image/jpeg;base64,AAAA', 'bad'], current: { W: 600 }, selection: { sec: 0, zone: 1 }, boards: [{ id: 'm1', name: 'White', t: 18 }] }, env);
ok(req.model === 'claude-opus-5-6', 'default model');
ok(req.messages[0].content.filter(c => c.type === 'image').length === 1, 'one valid image kept');
ok(req.tool_choice.type === 'auto' && /set_design tool/.test(JSON.stringify(req.messages)), 'tool asked for, not forced');
ok(/zone 2/.test(req.messages[0].content.at(-1).text), 'selection passed');
globalThis.fetch = async (url, init) => { ok(init.headers['x-api-key'] === 'sk-test', 'api key sent'); return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'set_design', input: { message: 'ok', cabinets: [{ name: 'X', W: 600, H: 900, D: 500, cols: [{ zones: [{ type: 'drawers', n: 2 }] }] }] } }], usage: { input_tokens: 10 } }), { status: 200 }); };
const post = (key, body) => worker.fetch(new Request('https://w.example/design', { method: 'POST', headers: { 'X-App-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);
ok((await post('wrong', {})).status === 401, 'wrong key refused');
const r = await post('k1', { mode: 'new', text: 'drawer unit' }); const d = await r.json();
ok(r.status === 200 && d.cabinets.length === 1 && d.message === 'ok', 'design returned');
ok((await worker.fetch(new Request('https://w.example/design', { method: 'OPTIONS' }), env)).status === 204, 'CORS preflight');
globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'set_design', input: { message: 'sofa', items: [{ kind: 'uph', type: 'sofa', name: 'Sofa', W: 2200, H: 820, D: 900, n: 3 }] } }] }), { status: 200 });
const ri = await post('k1', { mode: 'new', text: 'sofa photo' }); const di = await ri.json();
ok(ri.status === 200 && di.items.length === 1 && di.cabinets.length === 0, 'sofa item returned');
const bq = buildBoqRequest({ files: ['data:application/pdf;base64,AAAA', 'data:image/png;base64,BBBB', 'junk'], text: '1.1 Wardrobe', boards: [{ name: 'MDF', t: 18 }] }, env);
ok(bq.messages[0].content.map(c => c.type).join() === 'document,image,text', 'BOQ PDF and photo passed');
ok(bq.tool_choice.type === 'auto' && /read_boq tool/.test(JSON.stringify(bq.messages)), 'BOQ tool asked for, not forced');
globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'read_boq', input: { message: 'read', items: [{ ref: '1.1', desc: 'Wardrobe', type: 'wardrobe', qty: 2, carcass: { board: 'MR plywood', t: 18 } }], materials: [{ board: 'MR plywood', t: 18 }] } }] }), { status: 200 });
const rb = await worker.fetch(new Request('https://w.example/boq', { method: 'POST', headers: { 'X-App-Key': 'k1' }, body: JSON.stringify({ text: 'x' }) }), env); const db = await rb.json();
ok(rb.status === 200 && db.items.length === 1 && db.materials.length === 1, 'BOQ read returned');
// app key: stray spaces or a line break in the saved secret are ignored; clear messages
{
  const env2 = { APP_KEY: 'k1\n', ANTHROPIC_API_KEY: 'sk-test' };
  const chk = (key, e) => worker.fetch(new Request('https://w.example/check', { method: 'POST', headers: key == null ? {} : { 'X-App-Key': key } }), e);
  ok((await chk(' k1 ', env2)).status === 200, 'key with spaces and newline accepted');
  const bad = await (await chk('k2', env2)).json(); ok(bad.code === 'badkey', 'wrong key named');
  ok((await (await chk(null, env2)).json()).code === 'nokey', 'missing key named');
  ok((await (await chk('k1', { ANTHROPIC_API_KEY: 'x' })).json()).code === 'noappkey', 'server without APP_KEY named');
  ok((await (await chk('k1', { APP_KEY: 'k1' })).json()).code === 'noapikey', 'server without Claude key named');
  const sc = buildRequest({ mode: 'scan', images: ['data:image/jpeg;base64,AAAA'] }, env);
  ok(/Scanned sketch/.test(sc.messages[0].content.at(-1).text) && sc.max_tokens > 4000, 'scan mode request');
  globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'set_design', input: { message: 'm', cabinets: [{ name: 'W', W: 1800, H: 2400, D: 600, cols: [{ zones: [{ type: 'door', n: 2 }] }], room: 'Bedroom' }], rooms: [{ name: 'Bedroom', W: 3600, D: 3000 }], project: { client: 'Mr Perera' } } }] }), { status: 200 });
  const ds = await (await post('k1', { mode: 'scan' })).json();
  ok(ds.rooms.length === 1 && ds.project.client === 'Mr Perera' && ds.cabinets[0].room === 'Bedroom', 'scan returns rooms and project');
}
/* text answer with no tool call: the worker asks once more for the tool call */
{
  const env2 = { APP_KEY: 'k1', ANTHROPIC_API_KEY: 'sk-test' };
  let calls = 0, second = null;
  globalThis.fetch = async (url, init) => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: 'Here is a wardrobe' }] }), { status: 200 });
    second = JSON.parse(init.body);
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'set_design', input: { message: 'ok', cabinets: [{ name: 'W' }] } }] }), { status: 200 });
  };
  const r = await worker.fetch(new Request('https://w.example/design', { method: 'POST', headers: { 'X-App-Key': 'k1' }, body: JSON.stringify({ text: 'wardrobe' }) }), env2);
  const d = await r.json();
  ok(r.status === 200 && calls === 2 && d.cabinets.length === 1, 'retries once for the tool call');
  ok(second.messages.length === 3 && second.messages[1].role === 'assistant' && second.messages[1].content[0].type === 'thinking', 'first answer sent back unchanged');
  calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'no' }] }), { status: 200 }); };
  const r2 = await worker.fetch(new Request('https://w.example/design', { method: 'POST', headers: { 'X-App-Key': 'k1' }, body: JSON.stringify({ text: 'x' }) }), env2);
  ok(r2.status === 502 && calls === 2, 'gives up after one retry');
  console.log('Retry checks passed');
}


{
  const h = chatHistory([{ role: 'assistant', text: 'hi' }, { role: 'user', text: 'a wardrobe 1800' }, { role: 'assistant', text: 'Made Wardrobe 1800' }, { role: 'user', text: 'now' }]);
  ok(h.length === 2 && h[0].role === 'user' && h[1].role === 'assistant', 'chat history alternates, starts with the person, ends with the assistant');
  const c = buildRequest({ mode: 'chat', text: 'make it 2100 wide', history: [{ role: 'user', text: 'wardrobe' }, { role: 'assistant', text: 'made it' }], job: [{ index: 1, name: 'Wardrobe' }], standards: 'we use 2K paint' }, {});
  ok(c.messages.length === 3 && c.messages[2].role === 'user', 'chat sends earlier turns');
  const t = c.messages[2].content.map(x => x.text || '').join(' ');
  ok(/Mode chat/.test(t) && /we use 2K paint/.test(t) && /Wardrobe/.test(t), 'chat request has job, standards and mode');
  ok(/SPH-SOP-2026-V2/.test(c.system[0].text) && c.output_config.effort === 'medium', 'SP standards in the system prompt; effort set');
  console.log('Chat checks passed');
}
console.log(fails ? `${fails} failed` : 'Worker checks passed'); process.exit(fails ? 1 : 0);

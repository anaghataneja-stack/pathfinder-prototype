// Runs the exported WhatsApp flows in goflow, the flow engine inside RapidPro, against a running Pathfinder,
// and proves every step and every branch of every flow is reached. It fails if any is missed, if goflow's own
// inspection finds an issue, if the engine logs an error, or if a conversation doesn't do what it should.
//
// Setup (Go 1.24+), once:
//   git clone --depth 1 --branch v0.304.3 https://github.com/nyaruka/goflow
//   cp -r flows/goflow-tool goflow/cmd/pfcheck && (cd goflow && go build -o ../pfcheck ./cmd/pfcheck)
// Then, with Pathfinder running (RAPIDPRO_TOKEN=demo node serve.mjs):
//   node flows/goflow-check.mjs ./pfcheck http://127.0.0.1:4173 demo
//
// Failure branches (Pathfinder down, no plan possible, a webhook failing) are reached through a small stand-in
// server started here, which fails one kind of call on purpose and passes everything else to the real Pathfinder.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';

const [tool, realUrl, token] = process.argv.slice(2);
if (!tool || !realUrl || !token) { console.log('usage: node flows/goflow-check.mjs <pfcheck> <pathfinder_url> <token>'); process.exit(1); }
const REAL = realUrl.replace(/\/+$/, '');
const exp = JSON.parse(readFileSync(new URL('./pathfinder-rapidpro.json', import.meta.url)));
const dir = mkdtempSync(join(tmpdir(), 'pf-goflow-'));
const env = { ...process.env, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' };

// ---------- the stand-in server for failure branches ----------
// http://127.0.0.1:<port>/<mode>/api/rapidpro/...   modes: down (every call fails), nomatch (no plan possible),
// askfail (questions fail), bpfail (Skills Backpack fails); anything else is passed to the real Pathfinder.
const stub = createServer(async (req, res) => {
  const [, mode, ...rest] = req.url.split('/'); const path = '/' + rest.join('/');
  const chunks = []; for await (const c of req) chunks.push(c);
  const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (mode === 'down' || (mode === 'askfail' && path.endsWith('/ask')) || (mode === 'bpfail' && path.endsWith('/backpack'))) return reply(500, { error: 'stand-in failure' });
  if (mode === 'nomatch' && path.endsWith('/plan')) return reply(200, { ok: false, case_id: 'STUB01', message: "I couldn't find an opening that fits your answers today. A facilitator will contact you." });
  const r = await fetch(REAL + path, { method: req.method, headers: { 'content-type': 'application/json', authorization: req.headers.authorization || '' }, body: chunks.length ? Buffer.concat(chunks) : undefined });
  reply(r.status, await r.json().catch(() => ({})));
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const STUB = `http://127.0.0.1:${stub.address().port}`;

// ---------- assets (one file per server address) ----------
const assetFiles = {};
function assets(mode) {
  if (assetFiles[mode]) return assetFiles[mode];
  const p = join(dir, `assets-${mode}.json`);
  writeFileSync(p, JSON.stringify({
    flows: exp.flows, fields: exp.fields.map(({ key, name, type }) => ({ key, name, type })), groups: exp.groups.map(({ uuid, name }) => ({ uuid, name })),
    globals: [{ key: 'pathfinder_url', name: 'Pathfinder URL', value: mode === 'real' ? REAL : `${STUB}/${mode}` }, { key: 'pathfinder_token', name: 'Pathfinder token', value: token }]
  }));
  return (assetFiles[mode] = p);
}
const flowByName = name => exp.flows.find(f => f.name.toLowerCase().includes(name));
let contactN = 0;
function contactFile(fields) {
  const p = join(dir, `contact-${++contactN}.json`);
  writeFileSync(p, JSON.stringify({ uuid: 'ba96bf7f-bc2a-4873-a7c7-254d1927c4e3', name: 'Test', status: 'active', created_on: '2026-12-01T12:00:00Z', urns: ['tel:+2348000000000'],
    fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { text: v }])), groups: fields.pf_plan_id ? exp.groups.map(({ uuid, name }) => ({ uuid, name })) : [] }));
  return p;
}

// ---------- running conversations and recording coverage ----------
const seenNodes = new Set(), seenEdges = new Set(), seenResults = new Set();
let failed = 0;
// Not spawnSync: the stand-in server in this process must keep answering while goflow runs
function exec(cmd, args, input) {
  return new Promise(resolve => {
    const c = spawn(cmd, args, { env }); let stdout = '', stderr = '';
    const timer = setTimeout(() => c.kill(), 60000);
    c.stdout.on('data', d => { stdout += d; }); c.stderr.on('data', d => { stderr += d; });
    c.on('close', status => { clearTimeout(timer); resolve({ status, stdout, stderr }); });
    c.stdin.end(input);
  });
}
async function run(name, flowName, { msg, replies = [], lang = 'eng', fields = null, mode = 'real' }, expect = [], refuse = []) {
  const f = flowByName(flowName);
  const args = ['-lang', lang, '-msg', msg, ...(fields ? ['-contact', contactFile(fields)] : []), assets(mode), f.uuid];
  const r = await exec(tool, args, replies.join('\n') + '\n');
  const lines = (r.stdout || '').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const events = lines.filter(l => l.event).map(l => l.event);
  for (const p of lines.filter(l => l.path).map(l => l.path)) {
    p.nodes.forEach((n, i) => { seenNodes.add(n); if (i) seenEdges.add(p.nodes[i - 1] + '>' + n); });
  }
  events.filter(e => e.type === 'run_result_changed').forEach(e => seenResults.add(`${f.uuid}|${e.name}|${e.category}`));
  const texts = events.filter(e => e.type === 'msg_created').map(e => e.msg.text).join('\n\n');
  const summary = [texts, ...events.filter(e => e.type !== 'msg_created').map(e => JSON.stringify(e))].join('\n');
  const problems = [
    ...(r.status !== 0 ? ['tool exited ' + r.status + ': ' + (r.stderr || '').trim()] : []),
    ...events.filter(e => e.type === 'error' || e.type === 'failure').map(e => `engine ${e.type}: ${e.text}`),
    ...expect.filter(re => !re.test(summary)).map(re => 'missing: ' + re),
    ...refuse.filter(re => re.test(summary)).map(re => 'should not happen: ' + re)
  ];
  if (problems.length) failed++;
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}`);
  problems.forEach(p => console.log('      ' + p));
  const field = key => { const e = events.filter(x => x.type === 'contact_field_changed' && x.field.key === key).pop(); return e && e.value ? e.value.text : undefined; };
  return { events, texts, field };
}

// ---------- the conversations ----------
const Q = 'is it free?';   // a question typed instead of a menu choice
// Plan flow replies: menus take a value; ask: true types a question first at every menu
function planReplies({ lang = 1, age = '21', guardian = null, work = 'I sell provisions in the market', goal = 1, sector = 1, state = 1, hours = 1, data = 1, size = 1, bp = [1], ask = false }) {
  const m = v => (ask ? [Q, String(v)] : [String(v)]);
  return [...m(lang), age, ...(guardian ? m(guardian) : []), work, ...m(goal), ...m(sector), ...m(state), ...m(hours), ...m(data), ...m(size), ...bp.map(String)];
}
const webhook = path => new RegExp(`"type":"webhook_called"[^\\n]*${path.replace(/\//g, '\\/')}`);
const joined = new RegExp('"groups_added":\\[\\{[^\\]]*"name":"Pathfinder users"');
const left = new RegExp('"groups_removed":\\[\\{[^\\]]*"name":"Pathfinder users"');
const PLAN = /\*Your Pathfinder plan\*|Shirinka na Pathfinder|Ètò Pathfinder rẹ/;

console.log('goflow inspection');
const insp = spawnSync(tool, ['-inspect', assets('real')], { encoding: 'utf8', env });
for (const l of (insp.stdout || '').split('\n').filter(Boolean).map(x => JSON.parse(x).issues)) {
  const ok = !l.list || !l.list.length; if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${l.flow}: ${ok ? 'no issues' : JSON.stringify(l.list)}`);
}

console.log('\nPlan flow (keyword PLAN)');
const first = await run('English, with a question typed at every menu; Backpack: tell me more, then yes', 'goal to plan',
  { msg: 'plan', replies: planReplies({ ask: true, bp: [Q, 2, Q, 1] }) },
  [PLAN, /are free/, /🧰/, webhook('/api/rapidpro/plan'), webhook('/api/rapidpro/ask'), webhook('/api/rapidpro/backpack'), /"key":"pf_plan_id"/, /"key":"pf_plan_saved_on"/, /"key":"pf_handoff"/, joined, /Your Skills Backpack is ready/, /Next in your journey/]);
const planId = first.field('pf_plan_id');
await run('Naija Pidgin, the second option of every menu; Backpack: not now', 'goal to plan',
  { msg: 'plan', replies: planReplies({ lang: 2, goal: 2, sector: 2, state: 2, hours: 2, data: 2, size: 2, bp: [3] }) },
  [/"language":"pcm"/, PLAN, /No wahala/, /"key":"pf_backpack"[^\n]*"text":"no"/]);
await run('Hausa, the third option of every menu; Backpack: tell me more, then not now', 'goal to plan',
  { msg: 'plan', replies: planReplies({ lang: 3, work: 'Ina sayar da kaya a kasuwa', goal: 3, sector: 3, state: 3, hours: 3, data: 3, size: 3, bp: [2, 2] }) },
  [/"language":"hau"/, /Shirinka na Pathfinder/, /Ba komai/]);
await run('Yoruba, the fourth option of every menu', 'goal to plan',
  { msg: 'plan', replies: planReplies({ lang: 4, work: 'Mo n ta oja', goal: 4, sector: 4, state: 4, hours: 4, data: 1, size: 1 }) },
  [/"language":"yor"/, /Ètò Pathfinder rẹ/]);
await run('The fifth to seventh options (goal, work type, state)', 'goal to plan',
  { msg: 'plan', replies: planReplies({ goal: 5, sector: 5, state: 5 }) }, [PLAN]);
await run('Another state', 'goal to plan', { msg: 'plan', replies: planReplies({ state: 6 }) }, [PLAN]);
await run('Online only', 'goal to plan', { msg: 'plan', replies: planReplies({ state: 7 }) }, [PLAN]);
await run('Age 15, guardian agrees (after a question): plan, but no Skills Backpack', 'goal to plan',
  { msg: 'plan', replies: planReplies({ age: '15', guardian: 1, ask: true, bp: [] }) }, [/parent or guardian/, PLAN, /start at 16/], [webhook('/api/rapidpro/backpack')]);
await run('Age 16 (guardian agrees): the Skills Backpack is offered', 'goal to plan', { msg: 'plan', replies: planReplies({ age: '16', guardian: 1 }) }, [/Want to activate your Skills Backpack/]);
await run('Each menu option is the one picked: reply 4 to hours means "More than 10"', 'goal to plan', { msg: 'plan', replies: planReplies({ hours: 4 }) }, [/"name":"hours","value":"4","category":"12"/]);
await run('Age 15, guardian says no: nothing sent', 'goal to plan', { msg: 'plan', replies: ['1', '15', '2'] }, [/parent or guardian/], [/"type":"webhook_called"/]);
await run('Age 30: polite end, nothing sent', 'goal to plan', { msg: 'plan', replies: ['1', '30'] }, [/15 to 24/], [/"type":"webhook_called"/]);
await run('Age not a number: polite end', 'goal to plan', { msg: 'plan', replies: ['1', 'twenty'] }, [/15 to 24/], [/"type":"webhook_called"/]);
await run('Pathfinder down: "can\'t build your plan right now"', 'goal to plan', { msg: 'plan', mode: 'down', replies: planReplies({}) }, [/can't build your plan right now/], [/"key":"pf_plan_id"/]);
await run('No plan possible: the server\'s message, nothing saved', 'goal to plan', { msg: 'plan', mode: 'nomatch', replies: planReplies({}) }, [/A facilitator will contact you/], [/"key":"pf_plan_id"/, joined]);
await run('Skills Backpack service down', 'goal to plan', { msg: 'plan', mode: 'bpfail', replies: planReplies({}) }, [/couldn't open your Skills Backpack/]);
await run('Question service down, at every menu: each menu is asked again', 'goal to plan', { msg: 'plan', mode: 'askfail', replies: planReplies({ ask: true, bp: [Q, 2, Q, 1] }) },
  [/Which language do you prefer[\s\S]*Which language do you prefer/, /main goal[\s\S]*main goal/, /How big a plan[\s\S]*How big a plan/, PLAN, /Your Skills Backpack is ready/]);
await run('Question service down at the guardian question', 'goal to plan', { msg: 'plan', mode: 'askfail', replies: ['1', '15', Q, '2'] }, [/parent or guardian[\s\S]*parent or guardian/]);

const withPlan = id => ({ pf_plan_id: id, pf_backpack: 'yes' });
console.log('\nWeekly check-in (keyword CHECKIN and the campaign)');
if (!planId) { failed++; console.log('FAIL  no plan id from the first plan, so the check-in, report and delete runs were skipped'); }
else {
  await run('A question, then: still working', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: [Q, '2'] }, [/are free/, /30 minutes/, webhook('/api/rapidpro/checkin')]);
  await run('Not started (once): make it smaller', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['3'] }, [/make it smaller/]);
  await run('Not started again: a facilitator', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['3'] }, [/case number/]);
  await run('I need help: a facilitator', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['4'] }, [/case number/]);
  await run('Finished: next step, added to the Skills Backpack', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['1'] }, [/"key":"pf_step"/, /Skills Backpack/]);
  for (let i = 0; i < 3; i++) await run('Finished again', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['1'] }, [/Well done/]);
  await run('Pathfinder down', 'check-in', { msg: 'checkin', mode: 'down', fields: withPlan(planId), replies: ['1'] }, [/couldn't update your plan right now/]);
  await run('Question service down: the menu again', 'check-in', { msg: 'checkin', mode: 'askfail', fields: withPlan(planId), replies: [Q, '2'] }, [/how is your current step going[\s\S]*how is your current step going/]);
}
await run('No plan on the contact', 'check-in', { msg: 'checkin' }, [/don't have a Pathfinder plan yet/], [/"type":"webhook_called"/]);

console.log('\nReport a listing (keyword REPORT)');
if (planId) {
  await run('Report step 2', 'report', { msg: 'report', fields: withPlan(planId), replies: ['2'] }, [webhook('/api/rapidpro/report'), /case number/]);
  await run('Pathfinder down', 'report', { msg: 'report', mode: 'down', fields: withPlan(planId), replies: ['2'] }, [/couldn't send your report right now/]);
}
await run('No plan on the contact', 'report', { msg: 'report' }, [/reply HELP/], [/"type":"webhook_called"/]);

console.log('\nDelete my data (keyword DELETE)');
if (planId) {
  await run('A question, then no: plan kept', 'delete', { msg: 'delete', fields: withPlan(planId), replies: [Q, '2'] }, [/are free/, /kept your plan/], [/"type":"webhook_called"[^\n]*delete/]);
  await run('Pathfinder down: the contact is still cleared', 'delete', { msg: 'delete', mode: 'down', fields: withPlan(planId), replies: ['1'] }, [/"key":"pf_plan_id"/, left]);
  await run('Question service down: the menu again', 'delete', { msg: 'delete', mode: 'askfail', fields: withPlan(planId), replies: [Q, '2'] }, [/delete your Pathfinder answers[\s\S]*delete your Pathfinder answers/]);
  await run('Yes: deleted on the server, fields cleared, campaign left', 'delete', { msg: 'delete', fields: withPlan(planId), replies: ['1'] }, [webhook('/api/rapidpro/delete'), /"key":"pf_plan_id"/, left, /have been deleted/]);
  await run('Check-in after deleting: the plan is gone', 'check-in', { msg: 'checkin', fields: withPlan(planId), replies: ['1'] }, [/"status_code":404/]);
}

console.log('\nQuestions (catch-all: any message that starts no other flow)');
await run('A common question', 'questions', { msg: 'is it free?' }, [/are free/]);
await run('A Hausa question from a Hausa contact', 'questions', { msg: 'menene P2E?', lang: 'hau' }, [/koyo ne kyauta/]);
await run('A Yoma search', 'questions', { msg: 'customer service jobs' }, [/Here are some on Yoma that match|couldn't find a match/]);
await run('HELP opens a facilitator case', 'questions', { msg: 'help' }, [/case number/]);
await run('Words suggesting they are unsafe: the 112 message', 'questions', { msg: 'my boss is threatening me' }, [/call 112/]);
await run('Something it can\'t answer', 'questions', { msg: 'what is the capital of France' }, [/Reply HELP/]);
await run('Pathfinder down', 'questions', { msg: 'is it free?', mode: 'down' }, [/can't answer right now/]);
stub.close();

// ---------- coverage: every step and every branch of every flow ----------
console.log('\nCoverage');
const describe = n => {
  const send = (n.actions || []).find(a => a.type === 'send_msg');
  if (send) return `message "${send.text.split('\n')[0].slice(0, 60)}"`;
  if (n.actions && n.actions[0]) return n.actions[0].type + (n.actions[0].field ? ' ' + n.actions[0].field.key : '') + (n.actions[0].url ? ' ' + n.actions[0].url.replace('@globals.pathfinder_url', '') : '');
  return 'router ' + (n.router.result_name || n.router.operand);
};
let missedTotal = 0;
for (const f of exp.flows) {
  const missed = [];
  let branches = 0, nodesHit = 0;
  for (const n of f.nodes) {
    if (seenNodes.has(n.uuid)) nodesHit++; else missed.push('step never reached: ' + describe(n));
    for (const ex of n.exits) {
      branches++;
      const cat = n.router && n.router.categories.find(c => c.exit_uuid === ex.uuid);
      const label = `${describe(n)}${cat ? ` → ${cat.name}` : ''}`;
      let hit;
      if (!ex.destination_uuid) hit = seenNodes.has(n.uuid);   // the conversation ends here
      else if (n.exits.filter(e => e.destination_uuid === ex.destination_uuid).length === 1) hit = seenEdges.has(n.uuid + '>' + ex.destination_uuid);
      else {   // branches that share a next step (menu options; a webhook's success and failure): use the result goflow recorded
        const result = n.router.result_name || ((n.actions || []).find(a => a.result_name) || {}).result_name;
        hit = cat && result && seenResults.has(`${f.uuid}|${result}|${cat.name}`);
      }
      if (!hit) missed.push('branch never taken: ' + label);
    }
  }
  missedTotal += missed.length;
  console.log(`${missed.length ? 'FAIL' : 'PASS'}  ${f.name}: ${nodesHit}/${f.nodes.length} steps, ${branches - missed.filter(m => m.startsWith('branch')).length}/${branches} branches`);
  missed.forEach(m => console.log('      ' + m));
}
if (missedTotal) failed++;
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed: every step and branch of every flow ran cleanly in goflow');
process.exit(failed ? 1 : 0);

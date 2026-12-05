// The exported RapidPro flows, walked by flows/simulate.mjs against a real Pathfinder server:
// every flow, every path that matters, in all four languages. The webhooks are real HTTP calls.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createAI } from '../lib/ai.mjs';
import { createApp } from '../lib/server.mjs';
import { createStore } from '../lib/store.mjs';
import { mapListing } from '../lib/yoma.mjs';
import { yomaItem } from './helpers/mock-yoma.mjs';
import { runFlow, createContact } from '../flows/simulate.mjs';

const exp = JSON.parse(readFileSync(new URL('../flows/pathfinder-rapidpro.json', import.meta.url)));
const items = [
  yomaItem(1, { title: 'Customer Care Agent in Lagos', type: 'Job', engagementType: null, organizationName: 'Jobberman Nigeria', skills: [{ name: 'Customer service' }, { name: 'Communication' }] }),
  yomaItem(2, { title: 'Sales Representative in Lagos', type: 'Job', engagementType: null, organizationName: 'Shop NG', skills: [{ name: 'Sales' }, { name: 'Customer service' }] }),
  yomaItem(3, { title: 'Retail Assistant in Lagos', type: 'Job', engagementType: null, organizationName: 'Mart Ltd', skills: [{ name: 'Customer service' }, { name: 'Pricing' }] }),
  yomaItem(4, { title: 'Community Survey Task', type: 'Task', organizationName: 'Yoma', zltoReward: 20, dateEnd: null }),
  yomaItem(5, { title: 'Customer Service Basics', type: 'Learning', organizationName: 'P2E (GenU)', commitmentIntervalTotalHours: 4 }),
  yomaItem(6, { title: 'Selling and Pricing for Beginners', type: 'Learning', organizationName: 'Alison Learning', commitmentIntervalTotalHours: 3 })
].map(mapListing);
const catalogue = { source: 'live', fetchedAt: '2026-11-25T05:00:00Z', changes: null, metrics: null, opps: items.filter(i => i.kind === 'opp'), courses: items.filter(i => i.kind === 'course') };

let app, store, globals;
before(async () => {
  store = createStore(mkdtempSync(join(tmpdir(), 'pf-sim-')));
  app = createApp({ sync: { get: () => catalogue, status: () => ({}) }, ai: createAI({}), store, rapidproToken: 'sim-secret' });
  await new Promise(r => app.listen(0, '127.0.0.1', r));
  globals = { pathfinder_url: `http://127.0.0.1:${app.address().port}`, pathfinder_token: 'sim-secret' };
});
after(() => app.close());

const bot = r => r.out.filter(m => m.from === 'bot').map(m => m.text);
const hooks = r => r.out.filter(m => m.from === 'webhook');
// language, age, work, goal, sector, state, hours, data, size
const ANSWERS = ['21', 'I sell provisions in the market', '1', '2', '1', '2', '2', '1'];
const LANGS = [['1', 'eng', /Your Pathfinder plan/], ['2', 'pcm', /Your Pathfinder plan/], ['3', 'hau', /Shirinka na Pathfinder/], ['4', 'yor', /Ètò Pathfinder rẹ/]];

for (const [choice, iso, title] of LANGS) {
  test(`plan flow in ${iso}: plan made, saved to the contact, campaign group joined, Skills Backpack on`, async () => {
    const r = await runFlow(exp, 'goal to plan', [choice, ...ANSWERS, '1'], { globals });
    assert.equal(r.waiting, false);
    assert.equal(r.contact.language, iso);
    assert.ok(hooks(r).every(h => h.status === 200), JSON.stringify(hooks(r)));
    const texts = bot(r);
    assert.ok(texts.some(t => title.test(t)), 'plan message in the chosen language');
    assert.ok(texts.some(t => /🧰/.test(t)), 'skills found in what they typed');
    if (iso !== 'eng') assert.ok(!texts.slice(1).some(t => /^How old are you/.test(t)), 'questions are translated');
    assert.match(r.contact.fields.pf_plan_id, /^[A-Z2-9]{6}$/);
    assert.ok(r.contact.fields.pf_plan_saved_on, 'campaign date saved');
    assert.match(r.contact.fields.pf_handoff, /P2E/);
    assert.equal(r.contact.fields.pf_backpack, 'yes');
    assert.ok(r.contact.groups.has('Pathfinder users'), 'joined the check-in campaign group');
  });
}

test('plan flow: saying no to the Skills Backpack keeps the plan in the chat only', async () => {
  const r = await runFlow(exp, 'goal to plan', ['1', ...ANSWERS, '3'], { globals });
  assert.equal(r.contact.fields.pf_backpack, 'no');
  assert.ok(bot(r).some(t => /Nothing goes in a Skills Backpack/.test(t)));
});

test('plan flow: 15-year-old needs a guardian; with a yes the plan is made but no Skills Backpack', async () => {
  const yes = await runFlow(exp, 'goal to plan', ['1', '15', '1', 'I sell provisions in the market', ...ANSWERS.slice(2)], { globals });
  assert.ok(yes.contact.fields.pf_plan_id, 'plan saved');
  assert.ok(bot(yes).some(t => /start at 16/.test(t)), 'told the Backpack starts at 16');
  assert.notEqual(yes.contact.fields.pf_backpack, 'yes');
  const no = await runFlow(exp, 'goal to plan', ['1', '15', '2'], { globals });
  assert.equal(no.waiting, false);
  assert.equal(no.contact.fields.pf_plan_id, undefined);
  assert.equal(hooks(no).length, 0, 'nothing sent to the server without a guardian');
});

test('plan flow: outside 15 to 24 ends politely without calling the server', async () => {
  const r = await runFlow(exp, 'goal to plan', ['1', '30'], { globals });
  assert.equal(r.waiting, false);
  assert.equal(hooks(r).length, 0);
  assert.ok(bot(r).some(t => /15 to 24/.test(t)));
});

test('plan flow: when no plan can be made the contact gets the server message, not an empty plan', async () => {
  const fetchImpl = async (url, opt) => (url.endsWith('/api/rapidpro/plan')
    ? new Response(JSON.stringify({ ok: false, case_id: 'C-TEST', message: 'A facilitator will contact you.' }), { status: 200 })
    : fetch(url, opt));
  const r = await runFlow(exp, 'goal to plan', ['1', ...ANSWERS], { globals, fetchImpl });
  assert.ok(bot(r).some(t => /A facilitator will contact you/.test(t)));
  assert.equal(r.contact.fields.pf_plan_id, undefined);
  assert.ok(!r.contact.groups.has('Pathfinder users'));
});

test('check-in flow walks the plan to the end; delete and report flows work on the same contact', async () => {
  const made = await runFlow(exp, 'goal to plan', ['1', ...ANSWERS, '1'], { globals });
  const contact = made.contact, id = contact.fields.pf_plan_id;
  let r = await runFlow(exp, 'weekly check-in', ['2'], { globals, contact });
  assert.ok(bot(r).some(t => /30 minutes/.test(t)), 'still working: encouraged');
  for (let i = 0; i < 6 && !bot(r).some(t => /finished your plan/.test(t)); i++) {
    r = await runFlow(exp, 'weekly check-in', ['1'], { globals, contact });
    assert.ok(hooks(r).every(h => h.status === 200));
  }
  assert.ok(bot(r).some(t => /finished your plan/.test(t)), 'plan finished');
  assert.ok(Number(contact.fields.pf_step) >= 3);

  r = await runFlow(exp, 'report a listing', ['2'], { globals, contact });
  assert.ok(hooks(r).every(h => h.status === 200));
  assert.ok(bot(r).some(t => /case number/i.test(t)));
  assert.ok(store.listCases ? store.listCases().some(c => c.kind === 'report') : true);

  r = await runFlow(exp, 'delete my data', ['2'], { globals, contact });
  assert.equal(contact.fields.pf_plan_id, id, 'saying no keeps the data');
  r = await runFlow(exp, 'delete my data', ['1'], { globals, contact });
  assert.ok(hooks(r).every(h => h.status === 200));
  assert.ok(!contact.fields.pf_plan_id, 'contact fields cleared');
  assert.ok(!contact.groups.has('Pathfinder users'), 'left the check-in campaign');
  assert.ok(bot(r).some(t => /deleted/.test(t)));
  const again = await runFlow(exp, 'weekly check-in', ['1'], { globals, contact: { ...createContact(), fields: { pf_plan_id: id } } });
  assert.ok(hooks(again).some(h => h.status === 404), 'the plan is gone from the server');
});

test('a question in the middle of the plan flow is answered, then the same question is asked again', async () => {
  // Hausa: after the work answer, ask "what is P2E?" instead of picking a goal, then carry on
  const r = await runFlow(exp, 'goal to plan', ['3', '21', 'Ina sayar da kaya a kasuwa', 'menene P2E?', ...ANSWERS.slice(2), '1'], { globals });
  const texts = bot(r);
  const i = texts.findIndex(t => /koyo ne kyauta/.test(t));
  assert.ok(i > 0, 'P2E answered in Hausa');
  assert.equal(texts[i + 1], texts[i - 1], 'then the goal question again');
  assert.match(r.contact.fields.pf_plan_id, /^[A-Z2-9]{6}$/, 'and the plan is still made');
});

test('a message outside any flow goes to the questions flow (catch-all): answers, Yoma search, urgent route', async () => {
  let r = await runFlow(exp, 'questions', [], { globals, trigger: 'is it free?' });
  assert.match(bot(r)[0], /are free/);
  r = await runFlow(exp, 'questions', [], { globals, trigger: 'customer service jobs' });
  assert.match(bot(r)[0], /Customer Care Agent in Lagos/);
  r = await runFlow(exp, 'questions', [], { globals, trigger: 'they are beating me at home' });
  assert.match(bot(r)[0], /call 112/);
  assert.ok(store.listCases().some(c => c.urgent));
  r = await runFlow(exp, 'questions', [], { globals, trigger: 'what is the weather', fetchImpl: async () => { throw new Error('down'); } });
  assert.match(bot(r)[0], /can't answer right now/);
  assert.ok(exp.triggers.some(t => t.trigger_type === 'C' && t.flow.name === 'Pathfinder: questions'));
});

test('CHECKIN or REPORT with no plan on the contact says what to do, without calling the server', async () => {
  let r = await runFlow(exp, 'weekly check-in', [], { globals });
  assert.match(bot(r)[0], /don't have a Pathfinder plan yet/); assert.equal(hooks(r).length, 0);
  r = await runFlow(exp, 'report a listing', [], { globals });
  assert.match(bot(r)[0], /reply HELP/); assert.equal(hooks(r).length, 0);
});

test('a numbered reply picks that option, even when option values are numbers (hours: 4 means "More than 10")', async () => {
  for (const [reply, cat] of [['1', '2'], ['2', '4'], ['3', '8'], ['4', '12']]) {
    const r = await runFlow(exp, 'goal to plan', ['1', '21', 'I sell bread', '1', '1', '1', reply], { globals });
    assert.equal(r.results.hours.category, cat, 'reply ' + reply);
  }
});

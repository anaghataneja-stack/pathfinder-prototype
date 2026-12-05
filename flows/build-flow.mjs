// Builds flows/pathfinder-rapidpro.json: a RapidPro (flow spec 13) export with five flows, keyword and catch-all triggers.
//   node flows/build-flow.mjs
// Import in RapidPro: Settings → Import. Then create two globals: pathfinder_url (e.g. https://pathfinder.example.org)
// and pathfinder_token (the server's RAPIDPRO_TOKEN). Not yet tried on a live RapidPro workspace: test in the sandbox.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { TR, LANGS } from './flow-text.mjs';

const uuid = seed => { const h = createHash('sha1').update('pathfinder:' + seed).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

// What a typed message sends to Pathfinder: the text, the contact's language, and their plan (for the case inbox)
const ASK_BODY = context => `@(json(object("text", input.text, "lang", contact.language, "context", "${context}", "plan_id", fields.pf_plan_id)))`;
const KEYCAP = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

function flowBuilder(name) {
  const nodes = [], ui = {}, texts = {}; let y = 0;
  const place = (n, type) => { ui[n.uuid] = { position: { left: 0, top: (y += 180) }, type }; nodes.push(n); return n; };
  const say = (id, text, quick = []) => { const n = place({ uuid: uuid(name + id), actions: [{ type: 'send_msg', uuid: uuid(name + id + 'msg'), text, quick_replies: quick }], exits: [{ uuid: uuid(name + id + 'exit'), destination_uuid: null }] }, 'execute_actions');
    texts[id] = texts[id] || { action: n.actions[0] }; return n; };
  // Any other action in its own node (set language, add to group…)
  const act = (id, action) => place({ uuid: uuid(name + id), actions: [{ uuid: uuid(name + id + 'act'), ...action }], exits: [{ uuid: uuid(name + id + 'exit'), destination_uuid: null }] }, 'execute_actions');
  const numbered = (text, labels) => text + '\n\n' + labels.map((l, i) => `${KEYCAP[i] || i + 1 + '.'} ${l}`).join('\n');
  // A menu question: send, wait, route each option (by number or word) to a category named after its value.
  function menu(id, text, options, resultName) {
    // Numbered like FunDoo's menus (1️⃣ 2️⃣ 3️⃣); a reply of the number or a keyword both work.
    const s = say(id, numbered(text, options.map(o => o.label)), options.map(o => o.label));
    texts[id].menu = true;
    const cats = options.map(o => ({ uuid: uuid(name + id + 'cat' + o.value), name: o.value, exit_uuid: uuid(name + id + 'ex' + o.value) }));
    const other = { uuid: uuid(name + id + 'cat-other'), name: 'Other', exit_uuid: uuid(name + id + 'ex-other') };
    const w = place({ uuid: uuid(name + id + 'wait'), actions: [], router: { type: 'switch', operand: '@input.text', result_name: resultName, wait: { type: 'msg' },
      default_category_uuid: other.uuid, categories: [...cats, other],
      // A value that is itself a number ("4" hours) must not be matched as a word, or the reply "4" (the 4th option)
      // would pick the option whose value is 4. Such options match only their position.
      cases: options.map((o, i) => ({ uuid: uuid(name + id + 'case' + o.value), type: 'has_any_word', arguments: [`${i + 1}${o.words ? ' ' + o.words : /^\d+$/.test(o.value) ? '' : ' ' + o.value}`], category_uuid: cats[i].uuid })) },
      exits: [...cats.map(c => ({ uuid: c.exit_uuid, destination_uuid: null })), { uuid: other.exit_uuid, destination_uuid: s.uuid }] }, 'wait_for_response');
    s.exits[0].destination_uuid = w.uuid;
    // Anything that isn't one of the options is treated as a question: answered (or searched on Yoma), then the menu again
    const askNode = webhook(id + '-ask', '/api/rapidpro/ask', ASK_BODY('menu'), 'asked');
    w.exits[w.exits.length - 1].destination_uuid = askNode.node.uuid;
    const reply = say(id + '-answer', '@webhook.message');
    askNode.onOk(reply); askNode.onFail(s);
    reply.exits[0].destination_uuid = s.uuid;
    return { first: s, wait: w, then(dest) { w.exits.filter(e => e.uuid !== other.exit_uuid).forEach(e => { e.destination_uuid = dest.uuid; }); return dest; } };
  }
  function freeText(id, text, resultName) {
    const s = say(id, text);
    const all = { uuid: uuid(name + id + 'cat-all'), name: 'All Responses', exit_uuid: uuid(name + id + 'ex-all') };
    const w = place({ uuid: uuid(name + id + 'wait'), actions: [], router: { type: 'switch', operand: '@input.text', result_name: resultName, wait: { type: 'msg' }, default_category_uuid: all.uuid, categories: [all], cases: [] },
      exits: [{ uuid: all.exit_uuid, destination_uuid: null }] }, 'wait_for_response');
    s.exits[0].destination_uuid = w.uuid;
    return { first: s, wait: w, then(dest) { w.exits[0].destination_uuid = dest.uuid; return dest; } };
  }
  function webhook(id, path, body, resultName) {
    const ok = { uuid: uuid(name + id + 'ok'), name: 'Success', exit_uuid: uuid(name + id + 'ex-ok') };
    const fail = { uuid: uuid(name + id + 'fail'), name: 'Failure', exit_uuid: uuid(name + id + 'ex-fail') };
    const n = place({ uuid: uuid(name + id), actions: [{ type: 'call_webhook', uuid: uuid(name + id + 'act'), method: 'POST', url: `@globals.pathfinder_url${path}`,
      headers: { 'Content-Type': 'application/json', Authorization: 'Token @globals.pathfinder_token' }, body, result_name: resultName }],
      router: { type: 'switch', operand: `@results.${resultName}.category`, default_category_uuid: fail.uuid, categories: [ok, fail],
        cases: [{ uuid: uuid(name + id + 'case-ok'), type: 'has_only_text', arguments: ['Success'], category_uuid: ok.uuid }] },
      exits: [{ uuid: ok.exit_uuid, destination_uuid: null }, { uuid: fail.exit_uuid, destination_uuid: null }] }, 'split_by_webhook');
    return { node: n, onOk(dest) { n.exits[0].destination_uuid = dest.uuid; return dest; }, onFail(dest) { n.exits[1].destination_uuid = dest.uuid; return dest; } };
  }
  // Route on an expression, e.g. the age someone gave.
  function split(id, operand, cases) {
    const cats = cases.map(c => ({ uuid: uuid(name + id + 'cat' + c.name), name: c.name, exit_uuid: uuid(name + id + 'ex' + c.name) }));
    const other = { uuid: uuid(name + id + 'cat-other'), name: 'Other', exit_uuid: uuid(name + id + 'ex-other') };
    const n = place({ uuid: uuid(name + id), actions: [], router: { type: 'switch', operand, default_category_uuid: other.uuid, categories: [...cats, other],
      cases: cases.map((c, i) => ({ uuid: uuid(name + id + 'case' + c.name), type: c.type, arguments: c.args, category_uuid: cats[i].uuid })) },
      exits: [...cats.map(c => ({ uuid: c.exit_uuid, destination_uuid: null })), { uuid: other.exit_uuid, destination_uuid: null }] }, 'split_by_expression');
    return { node: n, to(catName, dest) { n.exits[catName === 'Other' ? cats.length : cases.findIndex(c => c.name === catName)].destination_uuid = dest.uuid; return dest; } };
  }
  const setField = (id, key, label, value) => place({ uuid: uuid(name + id), actions: [{ type: 'set_contact_field', uuid: uuid(name + id + 'act'), field: { key, name: label }, value }], exits: [{ uuid: uuid(name + id + 'exit'), destination_uuid: null }] }, 'execute_actions');
  const link = (a, b) => { a.exits[0].destination_uuid = b.uuid; return b; };
  // Translations: RapidPro picks the text that matches the contact's language (set after the language question)
  function localization() {
    const loc = {};
    for (const [id, { action, menu }] of Object.entries(texts)) {
      const tr = TR[id]; if (!tr) continue;
      for (const [code, iso] of Object.entries(LANGS)) {
        const labels = tr.options && tr.options[code], text = tr.text[code];
        if (!text) continue;
        (loc[iso] = loc[iso] || {})[action.uuid] = { text: [menu && labels ? numbered(text, labels) : text], ...(menu && labels ? { quick_replies: labels } : {}) };
      }
    }
    return loc;
  }
  const flow = () => ({ uuid: uuid(name), name, spec_version: '13.1.0', language: 'eng', type: 'messaging', revision: 1, expire_after_minutes: 10080, localization: localization(), nodes, _ui: { nodes: ui, stickies: {} } });
  return { say, act, menu, freeText, webhook, split, setField, link, flow };
}

// ---- Flow 1: goal to plan (intake → plan webhook → plan message)
const A = flowBuilder('Pathfinder: goal to plan');
const lang = A.menu('lang', "Hi, I'm Pathfinder from GenU. I turn your goal into a plan: courses to take and openings to apply to. Which language do you prefer?",
  [{ value: 'en', label: 'English', words: 'english' }, { value: 'pcm', label: 'Naija Pidgin', words: 'pidgin naija' }, { value: 'ha', label: 'Hausa', words: 'hausa' }, { value: 'yo', label: 'Yorùbá', words: 'yoruba yorùbá' }], 'lang');
const GROUP = { uuid: uuid('group'), name: 'Pathfinder users' };
const FIELDS = [{ key: 'pf_plan_id', name: 'PathFinder plan id', type: 'text' }, { key: 'pf_backpack', name: 'Skills Backpack on', type: 'text' }, { key: 'pf_handoff', name: 'PathFinder handoff item', type: 'text' }, { key: 'pf_plan_saved_on', name: 'PathFinder plan saved on', type: 'datetime' }, { key: 'pf_step', name: 'PathFinder current step', type: 'number' }];
const setLang = A.act('set-lang', { type: 'set_contact_language', language: '@(if(results.lang.category = "ha", "hau", if(results.lang.category = "yo", "yor", if(results.lang.category = "pcm", "pcm", "eng"))))' });
const age = A.freeText('age', 'Before we start: I only save your answers and your plan. Reply DELETE at any time to erase them.\n\nHow old are you? (Reply with a number)', 'age');
lang.then(setLang); A.link(setLang, age.first);
const work = A.freeText('work', "Tell me about work you already do, even if it's informal (selling, fixing phones, farming, cooking, hair…). Don't include your name or phone number. Or reply SKIP.", 'work');
// Ages 15-17 need a parent or guardian's agreement first; Pathfinder is for 15-24 (same rules as the web app).
const ageCheck = A.split('agecheck', '@results.age.value', [{ name: 'Minor', type: 'has_number_between', args: ['15', '17'] }, { name: 'Adult', type: 'has_number_between', args: ['18', '24'] }]);
age.then(ageCheck.node);
const guardian = A.menu('guardian', "Because you're under 18, a parent or guardian needs to agree before I save anything. Does your parent or guardian agree?", [{ value: 'yes', label: 'Yes, they agree', words: 'yes' }, { value: 'no', label: 'Not yet', words: 'no not' }], 'guardian');
ageCheck.to('Minor', guardian.first);
ageCheck.to('Adult', work.first);
ageCheck.to('Other', A.say('agerange', 'Pathfinder is for young people aged 15 to 24. Reply PLAN to start again, or browse every opportunity on Yoma.'));
const guardianNo = A.say('guardian-no', "That's fine. Nothing has been saved. When they agree, reply PLAN to start again.");
guardian.wait.exits.find(e => e.uuid === guardian.wait.router.categories.find(c => c.name === 'yes').exit_uuid).destination_uuid = work.first.uuid;
guardian.wait.exits.find(e => e.uuid === guardian.wait.router.categories.find(c => c.name === 'no').exit_uuid).destination_uuid = guardianNo.uuid;
const goal = A.menu('goal', "What's your main goal right now?", [{ value: 'job', label: 'Get a job' }, { value: 'earn', label: 'Earn money now' }, { value: 'skills', label: 'Learn new skills' }, { value: 'business', label: 'Start a business' }, { value: 'notsure', label: "I'm not sure", words: 'unsure' }], 'goal');
work.then(goal.first);
const sector = A.menu('sector', 'What kind of work interests you?', [{ value: 'digital', label: 'Digital & tech' }, { value: 'customer', label: 'Customer service & sales' }, { value: 'agri', label: 'Farming & agribusiness' }, { value: 'fashion', label: 'Fashion & beauty' }, { value: 'notsure', label: 'Not sure yet' }], 'sector');
goal.then(sector.first);
const state = A.menu('state', 'Which state do you live in?', [{ value: 'lagos', label: 'Lagos' }, { value: 'kano', label: 'Kano' }, { value: 'fct', label: 'FCT Abuja', words: 'abuja fct' }, { value: 'oyo', label: 'Oyo' }, { value: 'rivers', label: 'Rivers' }, { value: 'other', label: 'Another state' }, { value: 'online', label: 'Online only' }], 'state');
sector.then(state.first);
const hours = A.menu('hours', 'How many hours a week can you spend on this?', [{ value: '2', label: '1–2 hours' }, { value: '4', label: '3–5 hours' }, { value: '8', label: '6–10 hours' }, { value: '12', label: 'More than 10' }], 'hours');
state.then(hours.first);
const data = A.menu('data', 'How much mobile data can you use for learning?', [{ value: 'low', label: 'Very little' }, { value: 'some', label: 'Some' }, { value: 'plenty', label: 'Plenty' }], 'data');
hours.then(data.first);
const size = A.menu('size', 'How big a plan do you want?', [{ value: '3', label: 'Quick: 3 steps', words: 'quick' }, { value: '5', label: 'Bigger: 5 steps', words: 'bigger' }, { value: '7', label: 'Full: 7 steps', words: 'full' }], 'size');
data.then(size.first);
const body = '@(json(object("lang", results.lang.category, "age", results.age.value, "work", results.work.value, "goal", results.goal.category, "sector", results.sector.category, "state", results.state.category, "hours", results.hours.category, "data", results.data.category, "size", results.size.category)))';
const wh = A.webhook('plan', '/api/rapidpro/plan', body, 'plan');
size.then(wh.node);
// The webhook answers 200 with ok:false when no plan can be made (wrong age, nothing matched): don't save anything then
const made = A.split('plan-made', '@webhook.ok', [{ name: 'Made', type: 'has_only_text', args: ['true'] }]);
wh.onOk(made.node);
const saveId = made.to('Made', A.setField('save-plan', 'pf_plan_id', 'PathFinder plan id', '@webhook.plan_id'));
const saveDate0 = A.link(saveId, A.setField('save-date', 'pf_plan_saved_on', 'PathFinder plan saved on', '@(now())'));
const saveHandoff = A.link(saveDate0, A.setField('save-handoff', 'pf_handoff', 'PathFinder handoff item', '@webhook.handoff'));
// Join the group the weekly check-in campaign runs on (without this, no check-in would ever be sent)
const saveDate = A.link(saveHandoff, A.act('join-group', { type: 'add_contact_groups', groups: [GROUP] }));
const show = A.link(saveDate, A.say('show', '@webhook.message\n\nI\'ll check in every week. Reply CHECKIN any time to update me.'));
// A plan the webhook couldn't make (age, or nothing matched): say why; a facilitator case is already open if needed
made.to('Other', A.say('not-made', '@webhook.message'));
const handoffText = 'Next in your journey: @fields.pf_handoff.';
// Skills Backpack, worded as in FunDoo: offered from 16 (YoID's minimum age), asked once, nothing written without a yes.
const bpAge = A.split('bp-age', '@results.age.value', [{ name: 'YoID', type: 'has_number_between', args: ['16', '24'] }]);
A.link(show, bpAge.node);
const bpOpts = [{ value: 'yes', label: 'Yes, activate it', words: 'yes activate' }, { value: 'more', label: 'Tell me more', words: 'more tell' }, { value: 'no', label: 'Not now', words: 'not no' }];
const bp = A.menu('backpack', "🎒 Want to activate your Skills Backpack?\n\nIt keeps the certificates you earn, the skills you learn and your Pathfinder plan in one place, on your Youth Identity (YoID).\n\nYour information is:\n🔒 Private\n🔒 Secure\n🔒 Only shared with your permission", bpOpts, 'backpack');
const bpMore = A.menu('backpack-more', "Your Skills Backpack helps you:\n✅ Keep your certificates safe, so you never lose them.\n✅ Show employers what you can do, with skills from trusted programmes like FunDoo and Yoma.\n✅ Find learning and earning opportunities on yoma.world.\n🔒 You decide when and if you share it.\n\nReady to activate it?", [bpOpts[0], bpOpts[2]], 'backpack');
bpAge.to('YoID', bp.first);
const handoffNo = A.say('handoff', handoffText);
// link(a, b) returns b, so keep hold of the first node of each branch and point the router at that
const bpYoung = A.say('bp-young', 'Skills Backpacks on YoID start at 16, so your plan stays here in this chat for now.');
A.link(bpYoung, handoffNo);
bpAge.to('Other', bpYoung);
const bpWh = A.webhook('backpack-save', '/api/rapidpro/backpack', '@(json(object("plan_id", fields.pf_plan_id, "answer", "yes")))', 'backpack_saved');
const bpNo = A.setField('bp-no', 'pf_backpack', 'Skills Backpack on', 'no');
A.link(A.link(bpNo, A.say('bp-no-msg', "That's fine. Nothing goes in a Skills Backpack. Your plan is still here in this chat.")), handoffNo);
for (const m of [bp, bpMore]) for (const [cat, dest] of [['yes', bpWh.node], ['no', bpNo], ['more', bpMore.first]]) {
  const c = m.wait.router.categories.find(x => x.name === cat); if (c) m.wait.exits.find(e => e.uuid === c.exit_uuid).destination_uuid = dest.uuid;
}
const bpOk = bpWh.onOk(A.setField('bp-yes', 'pf_backpack', 'Skills Backpack on', 'yes'));
A.link(A.link(bpOk, A.say('bp-yes-msg', '@webhook.message')), A.say('handoff-yes', handoffText));
const bpFail = A.say('bp-fail', "Sorry, I couldn't open your Skills Backpack right now. Reply PLAN later to try again.");
A.link(bpFail, handoffNo);
bpWh.onFail(bpFail);
wh.onFail(A.say('busy', "Sorry, Pathfinder can't build your plan right now. Please reply PLAN to try again later."));

// ---- Flow 2: weekly check-in (check-in webhook → next step)
const B = flowBuilder('Pathfinder: weekly check-in');
// No plan saved on the contact (never made one, or deleted it): say so, instead of a failed webhook
const ciHas = B.split('ci-has-plan', '@fields.pf_plan_id', [{ name: 'Has plan', type: 'has_text', args: [] }]);
ciHas.to('Other', B.say('ci-none', "You don't have a Pathfinder plan yet. Reply PLAN to make one."));
const ci = B.menu('ci', 'Pathfinder check-in: how is your current step going?', [{ value: '1', label: 'Finished', words: 'finished done yes' }, { value: '2', label: 'Still working', words: 'working doing' }, { value: '3', label: 'Not started', words: 'not' }, { value: '4', label: 'I need help', words: 'help' }], 'checkin');
const cw = B.webhook('checkin', '/api/rapidpro/checkin', '@(json(object("plan_id", fields.pf_plan_id, "answer", results.checkin.category)))', 'checkin_result');
ci.then(cw.node);
ciHas.to('Has plan', ci.first);
const step = cw.onOk(B.setField('step', 'pf_step', 'PathFinder current step', '@webhook.step'));
B.link(step, B.say('reply', '@webhook.message'));
cw.onFail(B.say('ci-busy', "Sorry, I couldn't update your plan right now. Please try again later."));

// ---- Flow 3: DELETE (erase the plan) and Flow 4: REPORT (a listing asked for money or looks wrong)
const C = flowBuilder('Pathfinder: delete my data');
const del = C.menu('del-ask', 'Do you want to delete your Pathfinder answers and plan? This cannot be undone.', [{ value: 'yes', label: 'Yes, delete it', words: 'yes delete' }, { value: 'no', label: 'No, keep it', words: 'no keep' }], 'delete');
const dw = C.webhook('delete', '/api/rapidpro/delete', '@(json(object("plan_id", fields.pf_plan_id)))', 'deleted');
const delKept = C.say('del-kept', 'Okay, I kept your plan.');
for (const [cat, dest] of [['yes', dw.node], ['no', delKept]]) { const c = del.wait.router.categories.find(x => x.name === cat); del.wait.exits.find(e => e.uuid === c.exit_uuid).destination_uuid = dest.uuid; }
// Clear the contact's PathFinder fields and leave the check-in group, whether or not the server answered
const clears = FIELDS.filter(f => f.key.startsWith('pf_')).map((f, i) => C.setField('clear-' + i, f.key, f.name, ''));
clears.reduce((a, b) => C.link(a, b));
dw.onOk(clears[0]); dw.onFail(clears[0]);
const leave = C.link(clears[clears.length - 1], C.act('leave-group', { type: 'remove_contact_groups', groups: [GROUP], all_groups: false }));
C.link(leave, C.say('del-done', 'Done. Your answers and plan have been deleted. Reply PLAN to start again.'));
const D = flowBuilder('Pathfinder: report a listing');
const repHas = D.split('rep-has-plan', '@fields.pf_plan_id', [{ name: 'Has plan', type: 'has_text', args: [] }]);
repHas.to('Other', D.say('rep-none', "Never pay anyone to apply. I can't see a Pathfinder plan for you, so reply HELP and a facilitator will check the listing with you."));
const rq = D.freeText('rep-ask', 'Which step has the opening that asked you for money or looks wrong? Reply with the step number.', 'report_step');
const rw = D.webhook('report', '/api/rapidpro/report', '@(json(object("plan_id", fields.pf_plan_id, "step", results.report_step.value)))', 'reported');
rq.then(rw.node);
repHas.to('Has plan', rq.first);
rw.onOk(D.say('rep-done', '@webhook.message'));
rw.onFail(D.say('rep-busy', "Thank you. I couldn't send your report right now. Please don't pay anyone, and try again later."));

// Flow 5: questions. Any message that starts no other flow (RapidPro's catch-all trigger) is answered:
// a reviewed answer, a search of Yoma listings, a facilitator (HELP), or the same-day urgent route.
const E = flowBuilder('Pathfinder: questions');
const qw = E.webhook('ask', '/api/rapidpro/ask', ASK_BODY('free'), 'asked');
qw.onOk(E.say('answer', '@webhook.message'));
qw.onFail(E.say('ask-busy', "Sorry, I can't answer right now. Please try again later, or reply PLAN to make a plan."));

const fA = A.flow(), fB = B.flow(), fC = C.flow(), fD = D.flow(), fE = E.flow();
const exp = {
  version: '13', site: 'https://app.rapidpro.io',
  flows: [fA, fB, fC, fD, fE],
  campaigns: [{ uuid: uuid('campaign'), name: 'Pathfinder weekly check-ins', group: { uuid: uuid('group'), name: 'Pathfinder users' },
    events: [1, 2, 3, 4, 5, 6].map(w => ({ uuid: uuid('event' + w), offset: w * 7, unit: 'D', event_type: 'F', delivery_hour: 10,
      relative_to: { key: 'pf_plan_saved_on', label: 'PathFinder plan saved on' }, flow: { uuid: fB.uuid, name: fB.name }, start_mode: 'I' })) }],
  triggers: [
    { trigger_type: 'K', keyword: 'plan', flow: { uuid: fA.uuid, name: fA.name }, groups: [], exclude_groups: [], channel: null, match_type: 'F' },
    { trigger_type: 'K', keyword: 'checkin', flow: { uuid: fB.uuid, name: fB.name }, groups: [], exclude_groups: [], channel: null, match_type: 'F' },
    { trigger_type: 'K', keyword: 'delete', flow: { uuid: fC.uuid, name: fC.name }, groups: [], exclude_groups: [], channel: null, match_type: 'F' },
    { trigger_type: 'K', keyword: 'report', flow: { uuid: fD.uuid, name: fD.name }, groups: [], exclude_groups: [], channel: null, match_type: 'F' },
    { trigger_type: 'C', flow: { uuid: fE.uuid, name: fE.name }, groups: [], exclude_groups: [], channel: null }
  ],
  fields: FIELDS,
  groups: [{ ...GROUP, query: null }]
};
writeFileSync(new URL('./pathfinder-rapidpro.json', import.meta.url), JSON.stringify(exp, null, 2) + '\n');
console.log(`wrote flows/pathfinder-rapidpro.json: ${[fA, fB, fC, fD, fE].map(f => f.nodes.length).join(' + ')} nodes`);

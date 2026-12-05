// Typed questions: the shared answer bank (engine/answers.js), the server routes and the AI picker.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { answers } from '../lib/answers.mjs';
import { routeQuestion } from '../lib/ai-tasks.mjs';
import { createAI } from '../lib/ai.mjs';
import { createApp } from '../lib/server.mjs';
import { createStore } from '../lib/store.mjs';

const C = {
  opps: [
    { id: 'o1', title: 'Tailor in Kano', org: 'Kano Styles', deadline: '2099-01-01', link: 'https://yoma.world/o1', states: ['kano'] },
    { id: 'o2', title: 'Tailor in Lagos', org: 'Lagos Fashion', deadline: '2099-01-01', states: ['lagos'] },
    { id: 'o3', title: 'Tailoring Assistant (pay a registration fee)', org: 'X', deadline: '2099-01-01', scam: true },
    { id: 'o4', title: 'Data Entry Clerk', org: 'Y', deadline: '2099-01-01' },
    { id: 'o5', title: 'Tailor wanted', org: 'Z', deadline: '2020-01-01' },
    { id: 'o6', title: 'Concrete Repair Technician', org: 'W', deadline: '2099-01-01' }
  ],
  courses: [{ id: 'c1', title: 'Professional Resume Writing', src: 'Yoma', hours: 2 }, { id: 'c2', title: 'Couture en ligne pour débutants', src: 'Yoma', otherLanguage: true }]
};

test('common questions get the reviewed answer, in the person\'s language', () => {
  const cases = [['what is P2E?', 'en', 'p2e'], ['is it free?', 'en', 'free'], ['someone asked me to pay 5000 before the interview', 'en', 'scam'],
    ['how do I get zlto', 'en', 'zlto'], ['wetin be pathfinder', 'pcm', 'what'], ['menene P2E?', 'ha', 'p2e'], ['kíni Pathfinder?', 'yo', 'what'],
    ['can I change my plan', 'en', 'change'], ['how much data does it use', 'en', 'data'], ['I am 26', 'en', 'age'], ['thank you', 'en', 'thanks'],
    ['who can see my information', 'en', 'privacy'], ['takardar shaida fa?', 'ha', 'certificate'], ['what is my skills backpack', 'en', 'backpack']];
  for (const [q, lang, topic] of cases) {
    const r = answers.find(q, lang, {});
    assert.equal(r && r.topic, topic, q);
    assert.ok(r.text.length > 20 && !/\{\w+\}/.test(r.text), 'filled-in text: ' + q);
  }
  assert.match(answers.find('menene P2E?', 'ha', {}).text, /koyo ne kyauta/);
  assert.match(answers.find('change my plan', 'en', { channel: 'whatsapp' }).text, /reply PLAN/);
  assert.match(answers.find('change my plan', 'en', { channel: 'web' }).text, /reply RESTART/);
});

test('job and course questions search the real listings, skipping scams, closed and foreign-language ones', () => {
  let r = answers.find('tailoring jobs in Kano', 'en', { catalogue: C });
  assert.equal(r.topic, 'search');
  assert.deepEqual(Array.from(r.items, x => x.id), ['o1', 'o2'], 'Kano first; no scam, no closed listing');
  r = answers.find('Ina son aikin dinki', 'ha', { catalogue: C });   // Hausa: "I want tailoring work"
  assert.ok(r.items.some(x => x.id === 'o1'));
  assert.match(r.text, /Ga wasu a Yoma/);
  assert.equal(answers.find('data entry jobs', 'en', { catalogue: C }).items[0].id, 'o4', '"data entry" is a search, not the data answer');
  assert.equal(answers.find('CV courses', 'en', { catalogue: C }).items[0].id, 'c1', 'CV finds resume courses');
  const none = answers.find('phone repair jobs', 'en', { catalogue: C });
  assert.equal(none.items.length, 0, 'a match on "repair" alone is not a match');
  assert.match(none.text, /couldn't find/);
  assert.equal(answers.find('what is the capital of France', 'en', { catalogue: C }), null);
});

test('the AI may only pick a reviewed answer or a search, never write one', async () => {
  const fake = out => ({ features: { chat: true }, chat: async () => out });
  assert.deepEqual(await routeQuestion(fake({ topic: 'zlto' }), { text: 'how do I get those reward things', topics: answers.topics() }), { topic: 'zlto', source: 'ai' });
  assert.equal((await routeQuestion(fake({ topic: 'make-up-a-topic' }), { text: 'x', topics: answers.topics() })).topic, null);
  const s = await routeQuestion(fake({ topic: 'search', query: 'tailor!!', kind: 'opps' }), { text: 'abeg I wan sew clothes for money', topics: answers.topics() });
  assert.deepEqual(s, { topic: 'search', query: 'tailor', kind: 'opps', source: 'ai' });
  assert.equal((await routeQuestion({ features: { chat: false } }, { text: 'x', topics: [] })).topic, null);
  assert.equal((await routeQuestion({ features: { chat: true }, chat: async () => { throw new Error('timeout'); } }, { text: 'x', topics: answers.topics() })).topic, null);
});

let app, base, store;
before(async () => {
  store = createStore(mkdtempSync(join(tmpdir(), 'pf-ask-')));
  app = createApp({ sync: { get: () => ({ source: 'live', ...C }), status: () => ({}) }, ai: createAI({}), store, rapidproToken: 'tok' });
  await new Promise(r => app.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.address().port}`;
});
after(() => app.close());
const post = (path, body, token) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Token ' + token } : {}) }, body: JSON.stringify(body) });

test('WhatsApp questions: answers, searches with links, HELP, the urgent route, and nothing typed is stored', async () => {
  assert.equal((await post('/api/rapidpro/ask', { text: 'is it free' })).status, 401);
  let j = await (await post('/api/rapidpro/ask', { text: 'menene P2E?', lang: 'hau' }, 'tok')).json();
  assert.equal(j.topic, 'p2e'); assert.match(j.message, /koyo ne kyauta/);
  j = await (await post('/api/rapidpro/ask', { text: 'tailor jobs in Kano', lang: 'eng' }, 'tok')).json();
  assert.match(j.message, /a\) Tailor in Kano, Kano Styles\n   https:\/\/yoma\.world\/o1/);
  j = await (await post('/api/rapidpro/ask', { text: 'blah blah', lang: 'eng', context: 'menu' }, 'tok')).json();
  assert.equal(j.ok, false); assert.match(j.message, /number from the list/);
  j = await (await post('/api/rapidpro/ask', { text: 'blah blah', lang: 'eng', context: 'free' }, 'tok')).json();
  assert.match(j.message, /Reply HELP/);
  j = await (await post('/api/rapidpro/ask', { text: 'help', lang: 'yor' }, 'tok')).json();
  assert.equal(j.topic, 'help'); assert.match(j.case_id, /\w/);
  j = await (await post('/api/rapidpro/ask', { text: 'my uncle is beating me', lang: 'eng' }, 'tok')).json();
  assert.equal(j.urgent, true); assert.match(j.message, /call 112/);
  const cases = store.listCases();
  assert.ok(cases.some(c => c.urgent && c.reason === 'urgent'));
  assert.ok(!JSON.stringify(cases).includes('beating') && !JSON.stringify(store.events()).includes('tailor'), 'typed text is never stored');
  assert.ok(store.events().some(e => e.type === 'question_answered') && store.events().some(e => e.type === 'question_unanswered'));
});

test('web questions: /api/ai/ask returns a reviewed answer or listing ids', async () => {
  let j = await (await post('/api/ai/ask', { text: 'what is zlto', lang: 'en' })).json();
  assert.equal(j.topic, 'zlto');
  j = await (await post('/api/ai/ask', { text: 'tailor jobs', lang: 'en' })).json();
  assert.deepEqual(j.items.slice(0, 1), ['o1']);
  j = await (await post('/api/ai/ask', { text: 'zzz', lang: 'en' })).json();
  assert.equal(j.topic, null);
  assert.equal((await post('/api/ai/ask', { text: '' })).status, 400);
});

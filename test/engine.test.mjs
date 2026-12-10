import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, normalise } from '../lib/plan-server.mjs';
import { mapListing } from '../lib/yoma.mjs';
import { yomaItem } from './helpers/mock-yoma.mjs';

const jobs = ['Shop Floor Assistant', 'Sales Support Officer', 'Telesales Agent', 'Sales & Marketing Assistant', 'Customer Service Rep', 'Retail Cashier']
  .map((t, i) => yomaItem(100 + i, { title: `${t} in Lagos`, type: 'Job', engagementType: null, organizationName: 'Employer ' + i, skills: [{ name: 'Customer service' }, { name: 'Sales' }, { name: 'Communication' }] }));
const task = yomaItem(200, { title: 'GREEN LEARN2EARN - AGROECOLOGY IMPACT TASK', type: 'Task', organizationName: 'GREEN', categories: [{ name: 'Agriculture' }], skills: [{ name: 'Sales' }] });
const courses = [yomaItem(300, { title: 'Sustainable Aquaculture', type: 'Learning', organizationName: 'P2E (GenU)', categories: [{ name: 'Agriculture' }] }),
  yomaItem(301, { title: 'Customer Service Basics', type: 'Learning', organizationName: 'P2E (GenU)' })];
const all = [...jobs, task, ...courses].map(mapListing);
const catalogue = { opps: all.filter(x => x.kind === 'opp'), courses: all.filter(x => x.kind === 'course') };

test('for a job goal, career Apply steps hold jobs, not unrelated tasks, and Start follows them', () => {
  const plan = buildPlan({ answers: normalise({ age: 21, goal: 'job', sector: 'customer', state: 'lagos', hours: 4, data: 'some', size: 5 }), catalogue });
  const career = plan.steps.filter(s => s.kind === 'apply').flatMap(s => s.items);
  assert.ok(career.every(o => o.type === 'job'), career.map(o => o.title).join(' | '));
  assert.equal(plan.steps[0].item.title, 'Customer Service Basics');
});

// ---------- Plan size and goal fit ----------
const job = (n, title, extra = {}) => yomaItem(n, { title, type: 'Job', engagementType: null, organizationName: 'Employer ' + n, ...extra });
const course = (n, title, extra = {}) => yomaItem(n, { title, type: 'Learning', commitmentIntervalTotalHours: 4, ...extra });
const cat = items => { const m = items.map(mapListing); return { opps: m.filter(x => x.kind === 'opp'), courses: m.filter(x => x.kind === 'course') }; };
const plan = (a, catalogue) => buildPlan({ answers: normalise({ age: 21, state: 'lagos', hours: 4, data: 'some', ...a }), catalogue, today: Date.UTC(2026, 11, 1) });
const applyItems = p => p.steps.filter(s => s.kind === 'apply').flatMap(s => s.items);

test('a 7-step plan has 7 steps even when only a few openings and courses fit', () => {
  const small = cat([job(1, 'Customer Service Assistant in Lagos', { skills: [{ name: 'Customer service' }] }),
    job(2, 'Sales Assistant in Lagos', { skills: [{ name: 'Sales' }] }), job(3, 'Shop Attendant in Lagos', { skills: [{ name: 'Customer service' }] }),
    course(10, 'Customer Service Basics'), course(11, 'Selling to Customers'), course(12, 'Retail Shop Skills', { skills: [{ name: 'Bookkeeping' }] })]);
  const p = plan({ goal: 'job', sector: 'customer', size: 7 }, small);
  assert.equal(p.steps.length, 7, p.steps.map(s => s.kind).join(','));
  assert.deepEqual(Array.from(p.steps, s => s.kind), ['start', 'learn', 'learn', 'learn', 'apply', 'apply', 'apply']);
  assert.ok(p.steps.filter(s => s.kind === 'apply').every(s => s.items.length >= 1), 'every Apply step has an opening');
});

test('3- and 5-step plans have the size asked for', () => {
  const many = cat([...Array.from({ length: 12 }, (_, i) => job(20 + i, `Customer Service Assistant ${i} in Lagos`, { skills: [{ name: 'Customer service' }] })),
    ...Array.from({ length: 6 }, (_, i) => course(40 + i, `Customer Service Skills ${i}`, { skills: [{ name: 'Customer service' }, { name: 'Sales' }] }))]);
  for (const size of [3, 5, 7]) assert.equal(plan({ goal: 'job', sector: 'customer', size }, many).steps.length, size);
});

test('openings for experienced staff are left out when entry-level ones fit', () => {
  const c = cat([job(1, 'Senior Sales Manager in Lagos', { skills: [{ name: 'Sales' }] }), job(2, 'Head of Customer Experience in Lagos', { skills: [{ name: 'Customer service' }] }),
    job(3, 'Customer Service Intern in Lagos', { skills: [{ name: 'Customer service' }] }), job(4, 'Sales Assistant in Lagos', { skills: [{ name: 'Sales' }] }),
    job(5, 'Retail Shop Attendant in Lagos', { skills: [{ name: 'Customer service' }] }), course(10, 'Customer Service Basics')]);
  const titles = applyItems(plan({ goal: 'job', sector: 'customer', size: 3 }, c)).map(o => o.title).join(' | ');
  assert.ok(!/Senior|Head of/.test(titles), titles);
});

test('openings outside the chosen area are left out when ones in it fit, even if Yoma tags them with that area', () => {
  const c = cat([job(1, 'IT Systems Administrator in Lagos', { categories: [{ name: 'Agriculture' }], skills: [{ name: 'Communication' }] }),
    job(2, 'Farm Assistant in Lagos', { skills: [{ name: 'Farming' }] }), job(3, 'Poultry Attendant in Lagos', { skills: [{ name: 'Poultry' }] }),
    job(4, 'Agronomist Trainee in Lagos', { skills: [{ name: 'Farming' }] }), course(10, 'Smart Farming Basics', { skills: [{ name: 'Farming' }] })]);
  const titles = applyItems(plan({ goal: 'job', sector: 'agri', size: 3 }, c)).map(o => o.title).join(' | ');
  assert.ok(!/IT Systems/.test(titles), titles);
});

test('a business goal puts business openings ahead of ordinary jobs', () => {
  const c = cat([job(1, 'Sales Representative in Lagos', { skills: [{ name: 'Sales' }] }), job(2, 'Cashier in Lagos', { skills: [{ name: 'Sales' }] }),
    yomaItem(3, { title: 'Young Entrepreneurs Business Pitch Competition', type: 'Other', skills: [{ name: 'Business planning' }] }),
    job(4, 'Shop Assistant in Lagos', { skills: [{ name: 'Customer service' }] }), course(10, 'Start Your Own Business', { skills: [{ name: 'Business planning' }] })]);
  const first = plan({ goal: 'business', sector: 'customer', size: 3 }, c).steps.find(s => s.kind === 'apply').items[0];
  assert.match(first.title, /Entrepreneur/);
});

test('spare course slots go to courses on their area, not to unrelated career courses', () => {
  const c = cat([job(1, 'IT Support Assistant in Lagos', { skills: [{ name: 'Computer literacy' }] }),
    course(10, 'Computer Basics', { skills: [{ name: 'Computer literacy' }] }), course(11, 'Explore Career Opportunities in Tourism', { skills: [{ name: 'Job search' }] }),
    course(12, 'Find your best next step on Yoma', { skills: [{ name: 'Job search' }] }), course(13, 'How to Succeed in Job Interviews', { skills: [{ name: 'Interview skills' }] }),
    course(14, 'Spreadsheets for Beginners', { skills: [{ name: 'Microsoft Excel' }] })]);
  const learn = plan({ goal: 'job', sector: 'digital', size: 7 }, c).steps.filter(s => s.kind !== 'apply').map(s => s.item.title).join(' | ');
  assert.ok(!/Tourism|on Yoma/.test(learn), learn);
  assert.match(learn, /Interviews/);
  assert.match(learn, /Spreadsheets/);
});

test('swapping an Apply step never removes it: it pages through the openings and wraps round', () => {
  const c = cat([...Array.from({ length: 5 }, (_, i) => job(60 + i, `Sales Assistant ${i} in Lagos`, { skills: [{ name: 'Sales' }] })), course(70, 'Selling Basics', { skills: [{ name: 'Sales' }] })]);
  const answers = normalise({ age: 21, state: 'lagos', hours: 4, data: 'some', goal: 'job', sector: 'customer', size: 3 });
  for (const n of [0, 1, 2, 3]) {
    const S = { a: answers.a, age: 21, swap: { apply0: n }, reported: [], doneIds: [], journey: null, aiRank: null };
    const p = buildPlanWithSwap(S, answers, c);
    assert.equal(p.steps.length, 3, `swap ${n}`);
  }
});
// Same as buildPlan, but keeps the swap counters (as the web app does after "Change a step")
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
function buildPlanWithSwap(S, answers, catalogue) {
  const ctx = vm.createContext({ S, TODAY: Date.UTC(2026, 11, 1), held: () => new Set(answers.skills), catalogue: () => ({ ...catalogue }), liveOn: () => true, t: k => k });
  vm.runInContext(readFileSync(new URL('../engine/plan-engine.js', import.meta.url), 'utf8'), ctx);
  vm.runInContext('compute(); S.swap = SW; buildPlan()', Object.assign(ctx, { SW: S.swap }));
  return S.plan;
}

test('under 18: openings they can do now, courses aimed at the jobs in their area that open at 18', () => {
  const c = cat([job(1, 'Customer Service Assistant in Lagos', { skills: [{ name: 'Customer service' }] }), job(2, 'Sales Attendant in Lagos', { skills: [{ name: 'Sales' }] }),
    yomaItem(3, { title: 'Community Clean-up Volunteer', type: 'Event', skills: [{ name: 'Teamwork' }] }), yomaItem(4, { title: 'Youth Survey Task', type: 'Task', zltoReward: 20 }),
    course(10, 'Customer Service Basics'), course(11, 'Selling to Customers', { skills: [{ name: 'Sales' }] }), course(12, 'Introduction to Gold Trading', { skills: [{ name: 'Sales' }, { name: 'Bookkeeping' }] })]);
  const p = buildPlan({ answers: normalise({ age: 17, state: 'lagos', hours: 4, data: 'some', goal: 'job', sector: 'customer', size: 5 }), catalogue: c, today: Date.UTC(2026, 11, 1) });
  assert.ok(applyItems(p).every(o => o.type !== 'job'), 'an 18+ job was offered to a 17-year-old');
  assert.ok(p.future > 0, 'the plan should know which jobs open at 18 (shows the under-18 message)');
  const learn = p.steps.filter(s => s.kind !== 'apply').map(s => s.item.title).join(' | ');
  assert.match(learn, /Customer Service Basics|Selling to Customers/, learn);
  assert.ok(!/Gold Trading/.test(learn), learn);
});

test('a business goal keeps an all-sector venture challenge ahead of jobs that only mention "business"', () => {
  const c = cat([yomaItem(1, { title: 'Youth Venture Challenge', type: 'Other', categories: [{ name: 'Business and Entrepreneurship' }], skills: [{ name: 'Business planning' }] }),
    job(2, 'Business Development Trainee in Lagos', { skills: [{ name: 'Sales' }] }), job(3, 'Fashion Design Intern in Lagos', { skills: [{ name: 'Fashion design' }, { name: 'Tailoring' }] }),
    job(4, 'Tailoring Assistant in Lagos', { skills: [{ name: 'Tailoring' }] }), course(10, 'Start Your Fashion Business', { skills: [{ name: 'Business planning' }, { name: 'Tailoring' }] })]);
  const items = applyItems(plan({ goal: 'business', sector: 'fashion', size: 3 }, c)).map(o => o.title);
  assert.equal(items[0], 'Youth Venture Challenge', items.join(' | '));
  assert.ok(!items.includes('Business Development Trainee in Lagos'), items.join(' | '));
});

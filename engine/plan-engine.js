/* PathFinder plan engine: shared by the web app (pathfinder.html) and the server (RapidPro/WhatsApp webhook).
   A classic script with no DOM access. It reads these from its host:
     S (answers, age, swap, reported, doneIds, journey, aiRank; it writes S.calc and S.plan),
     held(), catalogue(), liveOn(), TODAY and t(key).
   The browser defines them in pathfinder.html; lib/plan-server.mjs defines them for each WhatsApp request. */
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return Date.UTC(y, m-1, d); };
const hasDeadline = o => o.deadline && o.deadline !== 'ongoing';

const SK = {
  'digital-basics':'Using a phone & computer','online-safety':'Staying safe online','job-search':'Finding & applying for jobs',
  comms:'Clear communication',customer:'Serving customers',spreadsheets:'Spreadsheets & data entry','social-media':'Social media marketing',
  cv:'Writing a CV',interview:'Interview skills',teamwork:'Working in a team',bookkeeping:'Basic bookkeeping',
  'business-plan':'Business planning',pricing:'Pricing & selling','agri-practice':'Modern farming practices',poultry:'Poultry care',
  tailoring:'Sewing & tailoring','design-basics':'Graphic design basics','coding-basics':'Coding basics',
  'phone-repair':'Phone & electronics repair','market-trading':'Market trading & stock','food-prep':'Cooking & food selling',
  'hair-beauty':'Hair & beauty','driving-delivery':'Driving & delivery',childcare:'Caring for children',
  'solar-install':'Solar panel installation','work-at-height':'Working safely at height'
};

const PROFILE_STEP = {id:'p1',title:'Complete your Yoma profile',src:'Yoma',kind:'course',skills:[],hours:1,pseudo:true,sectors:['all'],data:1};

const GOAL_TYPES = {earn:['task','self','apprenticeship','job'],job:['job','learnership','apprenticeship','self'],skills:['learnership','volunteer','task','apprenticeship'],business:['challenge','self','apprenticeship'],notsure:['task','learnership','volunteer','challenge']};

function oppBlock(o){
  const a = S.a;
  if (S.reported.includes(o.id)) return 'Reported by the user';
  if ((S.doneIds || []).includes(o.id)) return 'Applied to in an earlier plan';
  if (o.forOrgs) return 'For organisations, not individuals';
  if (o.otherCountry) return 'For another country';
  if (o.otherLanguage) return 'Not in English or a Nigerian language';
  if (o.scam) return 'Asks for a fee or payment, flagged for review';
  if (o.deadline === 'ongoing' || (!o.deadline && !o.openEnded)) return 'No clear deadline ("ongoing")';
  if (o.linkBroken) return 'Application link broken';
  if (hasDeadline(o) && parseD(o.deadline) < TODAY) return 'Deadline passed';
  if (S.age < o.minAge) return `Needs age ${o.minAge}+`;
  const st = o.states || [];
  const okLoc = a.state === 'online' ? !!o.remote : (o.remote || st.includes('all') || st.includes(a.state));
  if (!okLoc) return a.state === 'online' ? 'In person only' : 'Outside your state';
  return null;
}
function courseBlock(c){
  if (S.reported.includes(c.id)) return 'Reported by the user';
  if ((S.doneIds || []).includes(c.id)) return 'Finished in an earlier plan';
  if (c.otherLanguage) return 'Not in English or a Nigerian language';
  if (c.expired || (c.deadline && parseD(c.deadline) < TODAY)) return 'Course closed (expired)';
  if (S.a.data === 'low' && c.data === 3 && !c.offline) return 'Video-heavy, over data budget';
  if (S.age < 18 && /invest|forex|crypto|gold trading|stock market|betting|gambl/i.test(c.title)) return 'Not suitable under 18 (investing or trading)';
  return null;
}

/* ---------- Plans: 3, 5 or 7 steps; Apply steps hold several openings ----------
   Start (1) + Learn (1-3) + Apply (1-3). Each Apply step lists up to 3 openings from different employers,
   so one rejection doesn't end the plan. Courses are chosen to cover the skills the whole set of openings
   asks for, weighted by how many openings need each skill. */
const PLAN_SHAPES = {3: {learn: 1, apply: ['best']}, 5: {learn: 2, apply: ['now', 'later']}, 7: {learn: 3, apply: ['now', 'later', 'earn']}};
const PER_GROUP = 3;
const GENERIC = new Set(['comms', 'teamwork', 'job-search']);
// Skills that belong to each sector choice, so a listing tagged with them counts as on-topic
const SECTOR_SKILLS = {digital: ['digital-basics', 'spreadsheets', 'social-media', 'design-basics', 'coding-basics', 'phone-repair', 'online-safety'],
  customer: ['customer', 'pricing', 'market-trading', 'bookkeeping'], agri: ['agri-practice', 'poultry', 'food-prep'],
  fashion: ['tailoring', 'hair-beauty', 'design-basics'], notsure: []};
// Title words for each sector choice: a listing whose title has none of them, and no specific skill of theirs, is off-topic
const SECTOR_WORDS = {digital: /digital|computer|data|\btech\b|technology|software|cod(e|ing)|programm|developer|\bit\b|ict|web|phone|gadget|electronic|ai\b|online|graphic|design|cyber/i,
  customer: /sales|sell|customer|retail|shop|store|cashier|market|service|business|trader|trading|front desk|call cent|hospitality|waiter|attendant/i,
  agri: /farm|agri|agro|crop|poultry|livestock|fish|aquacult|food|plant|garden|harvest|cassava|rice|maize/i,
  fashion: /fashion|hair|beauty|tailor|sew|cloth|garment|textile|design|makeup|make-up|barber|stylist|cosmet|salon|nail/i, notsure: /$^/};
// Title words for the work they already do (from their own description), so a keke rider sees driver and delivery jobs
const SKILL_WORDS = {'driving-delivery': /driver|delivery|dispatch|rider|logistics|courier/i, 'hair-beauty': /hair|beauty|barber|salon|stylist|makeup|nail|cosmet/i,
  'phone-repair': /phone|gadget|electronic|solar|inverter|(computer|laptop) (technician|repair)/i, 'food-prep': /food|cook|chef|kitchen|catering|bak(er|ing)|restaurant|pastry/i,
  tailoring: /tailor|fashion|sew|garment|cloth/i, 'market-trading': /sales|trader|retail|shop|store|market/i, 'agri-practice': /farm|agri|agro|crop|harvest/i,
  poultry: /poultry|livestock|farm/i, childcare: /child|nanny|crèche|creche|early years|teacher assistant/i, 'social-media': /social media|digital market|content/i,
  'coding-basics': /develop|software|cod(e|ing)|programm/i, 'design-basics': /graphic|design/i, bookkeeping: /account|bookkeep|cashier|finance/i};
let TOPIC = [];   // set in compute(): the patterns for their sector and their own work
const topical = x => TOPIC.some(re => re.test(x.title));
let OWN = [];     // the patterns for their own work only (a closer match than the broad sector)
const ownTopic = x => OWN.some(re => re.test(x.title));
// Courses written for experienced professionals aren't a sensible step for a young person starting out
const ADVANCED = /\b(professionals?|advanced|masterclass|executives?|managers?|for leaders|phd|msc|mba|postgraduate|diploma in)\b/i;
// Roles that ask for years of experience aren't a realistic next step for a young person starting out
const SENIOR = /\b(senior|snr|sr|manager|head of|director|supervisor|principal|chief|lead(?!\s*gen)|experienced|architect)\b/i;
const ENTRY_LEVEL = /\b(intern|internship|trainee|junior|entry[- ]level|assistant|apprentice\w*|graduate|attendant|learnership|fellowship|volunteer|cadet)\b/i;
// Words that tie an opening to each goal, for listings whose Yoma type is too broad ("Other", "Task", "Job")
const GOAL_WORDS = {business: /\b(entrepreneur\w*|business|startup|start-up|venture|enterprise|founder|smes?|accelerat\w*|incubat\w*|pitch|innovat\w*|self[- ]employ\w*)\b/i,
  skills: /\b(intern|internship|trainee\w*|learnership|apprentice\w*|fellowship|bootcamp|programme|program|academy|mentorship|volunteer)\b/i,
  earn: /\b(part[- ]time|freelance|commission|gig|paid|earn|delivery|rider|sales|agent|cashier|attendant)\b/i,
  job: /$^/, notsure: /$^/};
const goalWords = o => (GOAL_WORDS[S.a.goal] || GOAL_WORDS.notsure).test(o.title);
const earns = o => !!(o.informal && o.informal.earnNow) || o.type === 'task' || o.type === 'self' || GOAL_WORDS.earn.test(o.title);
// Listings about Yoma itself or for organisations (information sessions, partner webinars) rarely move someone towards their goal
const META = /\b(on yoma|information session|webinar|onboarding activation)\b/i;
// Courses whose title is about getting a job in general: CVs, interviews, job search, work readiness
const JOB_READY_TITLE = /\b(cv|resume|r[ée]sum[ée]|interview\w*|job[- ]?(search|seeking|hunting|ready|readiness)|finding work|employab\w*|work[- ]?readiness|career readiness|workplace skills|soft skills)\b/i;
// Fields none of the sector choices cover: a course about one of them is off-topic unless it matches their own goal
const OTHER_FIELD = /touris|hospitality|health|nurs|medic|aviation|maritime|oil and gas|mining|real estate|invest|forex|crypto|gold trading|stock market/i;
const STOPWORDS = new Set(['with','your','from','into','skills','skill','course','introduction','basic','basics','work','working','assistant','officer','become','learn','master','nigeria','lagos','abuja','remote','home','state','junior','senior','level','entry']);
const words = s => new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOPWORDS.has(w)));
const hasKey = (o, ids) => ids.includes(o.id);
// Yoma's category tags are broad (a job board's "IT Administrator" can carry an agriculture tag), so an opening only
// counts as in their chosen area when its title says so or it asks for a skill that belongs to that area
const inSector = o => S.a.sector === 'notsure' || topical(o) || (o.sectors.includes(S.a.sector) && o.skills.some(k => SECTOR_SKILLS[S.a.sector].includes(k)));

function compute(){
  const a = S.a, have = held(), excluded = [], CAT = catalogue();
  OWN = [...have].map(k => SKILL_WORDS[k]).filter(Boolean);
  TOPIC = [a.sector !== 'notsure' && SECTOR_WORDS[a.sector], ...OWN].filter(Boolean);
  const pin = S.journey && S.journey.listing;
  if (pin && !CAT.opps.some(o => o.id === pin.id)) CAT.opps = [pin, ...CAT.opps];
  // Journey mode: the shared mock data's courses and listings join the catalogue (the scam one is then filtered like any other)
  for (const jc of S.journey ? [S.journey.course, S.journey.learnCourse].filter(Boolean) : []) if (!CAT.courses.some(c => c.id === jc.id)) CAT.courses = [jc, ...CAT.courses];
  for (const jo of S.journey ? S.journey.extraOpps || [] : []) if (!CAT.opps.some(o => o.id === jo.id)) CAT.opps = [...CAT.opps, jo];
  const courses = CAT.courses.filter(c => { const r = courseBlock(c); if (r) excluded.push({name:c.title, src:c.src, why:r}); return !r; });
  const teachable = new Set(courses.flatMap(c => c.skills));
  // The verified opportunity from Phase 1 stays in the plan (only scam and age checks apply to it)
  const block = o => pin && o.id === pin.id ? (o.scam ? 'Asks for a fee or payment' : S.age < o.minAge ? `Needs age ${o.minAge}+` : null) : oppBlock(o);
  // Under 18, almost every Yoma job is out of reach (they're 18+). Volunteering, programmes and tasks are what they can do now.
  const minor = S.age !== null && S.age !== undefined && S.age < 18;
  const pref = minor ? [...new Set([...GOAL_TYPES[a.goal].filter(x => x !== 'job'), 'volunteer', 'other', 'task', 'challenge'])] : GOAL_TYPES[a.goal];
  const ageOnly = [];   // openings they could act on except for their age: the jobs their courses prepare them for
  const opps = CAT.opps.filter(o => { const r = block(o); if (r) { excluded.push({name:o.title, src:o.src, why:r}); if (/^Needs age/.test(r) && o.minAge - S.age <= 3) ageOnly.push(o); } return !r; })
    .map(o => ({o, score: fitScore(o)})).sort((x, y) => y.score - x.score);
  // For under-18s: the best-fitting jobs in their chosen area that open up at 18, used to aim their courses
  const future = minor ? ageOnly.filter(o => o.type === 'job' && !SENIOR.test(o.title) && (a.sector === 'notsure' || inSector(o)) && oppBlock({...o, minAge: 0}) === null)
    .map(o => ({o, score: fitScore(o)})).sort((x, y) => y.score - x.score).slice(0, 6) : [];
  function fitScore(o){
      // Yoma files programmes and competitions under "Other": one whose title matches the goal counts as that kind of opening
      const ty = o.type === 'other' && goalWords(o) ? ({business: 'challenge', skills: 'learnership'})[a.goal] || o.type : o.type;
      const ti = pref.indexOf(ty);
      let s = ti >= 0 ? 4 - ti * .5 : -2;
      if (a.goal === 'earn' && o.informal && o.informal.earnNow) s += 1.5;
      if (a.sector !== 'notsure') s += inSector(o) ? 4 : o.sectors.includes(a.sector) ? 1.5 : o.sectors.includes('all') ? 1 : -3;
      else if (o.sectors.includes('all')) s += 1;
      const st = o.states || [];
      if (st.includes(a.state)) s += 2; else if (st.includes('all')) s += 1.5; else if (o.remote) s += a.data === 'low' ? 0 : 1;
      const gap = o.skills.filter(k => !have.has(k));
      s += (o.skills.length - gap.length) - gap.length * .5;
      // Keyword tags give almost everything "communication" and "all sectors". An opening outside their sector whose only
      // link to them is such a generic skill is a weak match, not a good one.
      const specific = o.skills.filter(k => !GENERIC.has(k));
      if (topical(o)) s += 2;
      else if (a.sector !== 'notsure' && !o.sectors.includes(a.sector) && !specific.some(k => have.has(k) || (S.a.sector !== 'notsure' && SECTOR_SKILLS[a.sector].includes(k)))) s -= 3;
      s -= gap.filter(k => !teachable.has(k)).length * 1.5;
      // Pitched at someone starting out, and the kind of opening their goal asks for
      if (SENIOR.test(o.title)) s -= 5; else if (ENTRY_LEVEL.test(o.title)) s += 1.5;
      if (a.goal === 'business') s += goalWords(o) || o.type === 'challenge' || o.type === 'self' ? 3 : o.type === 'job' ? -2 : 0;
      else if (a.goal === 'skills') s += goalWords(o) ? 2.5 : o.type === 'job' && !ENTRY_LEVEL.test(o.title) ? -1.5 : 0;
      else if (a.goal === 'earn' && (goalWords(o) || o.zlto > 0)) s += 1.5;
      if (META.test(o.title)) s -= 3;
      if (pin && o.id === pin.id) s += 100;
      return Math.round(s * 10) / 10;
  }
  S.calc = {courses, opps, excluded, future, considered: CAT.courses.length + CAT.opps.length, live: liveOn()};
  if (!opps.length) { S.plan = null; return; }
  S.swap = {};
  buildPlan();
}

// Prefer different employers: one per organisation first, then the rest.
// Only a nearly-as-good opening (within 2 points) is moved up for variety: most Yoma jobs come through one
// job board (Jobberman), and swapping in weak openings from other organisations would hide the best matches.
function diversify(list){
  const head = list.slice(0, 60), out = [], seen = new Set(), key = x => x.o.org || x.o.id;
  while (head.length) {
    const top = head[0], alt = seen.has(key(top)) ? head.find(x => !seen.has(key(x)) && x.score >= top.score - 2) : null, pick = alt || top;
    out.push(pick); seen.add(key(pick)); head.splice(head.indexOf(pick), 1);
  }
  return [...out, ...list.slice(60)];
}
const MIN_FIT = 2;   // openings below this fit score only fill a group when nothing better is left
function groupCandidates(group, used, gapOf){
  const free = S.calc.opps.filter(x => !used.has(x.o.id));
  if (!free.length) return [];
  // Good = a decent score and not far below the best one left (so one strong match isn't padded with poor ones)
  const best = free.reduce((m, x) => Math.max(m, x.score), -Infinity), good = free.filter(x => x.score >= Math.max(MIN_FIT, best - 6));
  const pref = GOAL_TYPES[S.a.goal] || [];
  const onGoal = x => pref.includes(x.o.type) || goalWords(x.o);
  // A business goal's challenges and venture programmes are open to every sector
  const onSector = x => inSector(x.o) || (S.a.goal === 'business' && (x.o.type === 'challenge' || x.o.type === 'self' || (goalWords(x.o) && x.o.type !== 'job')) && (x.o.sectors.includes('all') || x.o.sectors.includes(S.a.sector)));
  const fits = {now: x => !gapOf(x.o).length, later: x => gapOf(x.o).length > 0, earn: x => earns(x.o), best: () => true}[group] || (() => true);
  const goalOK = x => group === 'earn' || onGoal(x);
  // Tiers from the best fit down. The group fills from the first tiers; weaker tiers only fill what's left,
  // so a step is never dropped while there is still an opening that suits the person.
  // An opening in their chosen area with a decent score beats a stronger one in a different area
  const near = free.filter(x => x.score >= MIN_FIT && onSector(x) && !SENIOR.test(x.o.title));
  const tiers = [near.filter(x => fits(x) && goalOK(x)), near.filter(fits), near.filter(goalOK), near, good.filter(fits)];
  if (group === 'now') tiers[2].sort((p, q) => gapOf(p.o).length - gapOf(q.o).length || q.score - p.score);
  const seen = new Set(), out = [];
  for (const tier of tiers) for (const x of diversify(tier)) if (!seen.has(x.o.id)) { seen.add(x.o.id); out.push(x); }
  if (out.length) return out;
  // Nothing fits well: the best of what's left, so the plan still has this step
  return diversify(good.length ? good : free);
}
function buildPlan(){
  const a = S.a, have = held(), c = S.calc, shape = PLAN_SHAPES[a.size] || PLAN_SHAPES[3], sw = S.swap || {};
  const gapOf = o => o.skills.filter(k => !have.has(k));
  const scoreOf = new Map(c.opps.map(x => [x.o.id, x.score]));
  const used = new Set();
  const pinX = S.journey && S.journey.listing && c.opps.find(x => x.o.id === S.journey.listing.id);
  if (pinX) used.add(pinX.o.id);
  let pinned = false;
  // 1. Apply steps (the verified opportunity from Phase 1 leads the first career group)
  const applySteps = [];
  shape.apply.forEach((group, gi) => {
    // "Swap" pages through the candidates and wraps round to the first page, so a swap never empties the step
    const cands = groupCandidates(group, used, gapOf), pages = Math.max(1, Math.ceil(cands.length / PER_GROUP)), off = ((sw['apply' + gi] || 0) % pages) * PER_GROUP;
    const lead = pinX && !pinned && (group === 'best' || group === 'later');
    // When openings are scarce, share them out so every Apply step the person asked for gets at least one
    const left = c.opps.filter(x => !used.has(x.o.id)).length + (lead ? 1 : 0), groupsLeft = shape.apply.length - gi;
    const take = Math.max(1, Math.min(PER_GROUP, Math.floor(left / groupsLeft)));
    const items = (lead ? [pinX, ...cands.slice(off, off + take - 1)] : cands.slice(off, off + take)).map(x => x.o);
    if (lead) pinned = true;
    if (!items.length) return;
    items.forEach(o => used.add(o.id));
    applySteps.push({kind:'apply', group, items, more: cands.length > PER_GROUP, status:'todo', applied:0,
      item: {id: 'g:' + items.map(o => o.id).join(','), title: t({best:'applyTitleBest', now:'applyTitleNow', later:'applyTitleLater', earn:'applyTitleEarn'}[group])}});
  });
  if (!applySteps.length) { S.plan = null; return; }
  // 2. Skills the career openings ask for that the person doesn't have yet, weighted by how many need them
  //    ("earn now" tasks and openings they can already apply to don't drive the courses)
  const targets = applySteps.filter(s => s.group === 'later' || s.group === 'best').flatMap(s => s.items);
  // Under 18: the jobs in their area that open up at 18 also shape the courses, so they're ready when they can apply
  const future = (c.future || []).map(x => x.o);
  const tgt = [...(targets.length ? targets : applySteps.flatMap(s => s.items)), ...future];
  const need = {};
  tgt.forEach(o => gapOf(o).forEach(k => { need[k] = (need[k] || 0) + 1; }));
  const tWords = new Set(tgt.flatMap(o => [...words(o.title), ...o.skills.flatMap(k => [...words(SK[k])])]));
  const aiBonus = id => { const i = (S.aiRank && S.aiRank.ids || []).indexOf(id); return i < 0 ? 0 : Math.max(0, 3 - i * .5); };
  const overlap = x => [...words(x.title)].filter(w => tWords.has(w)).length;
  const relevant = x => x.skills.some(k => need[k]) || overlap(x) > 0 || (a.sector !== 'notsure' && x.sectors.includes(a.sector));
  const onTarget = x => x.skills.some(k => need[k]) || overlap(x) > 0;   // matches the openings, not just the sector
  const covered = new Set();
  // 3. Start Here is meant to be a Passport to Earning course: reserve a relevant real one first
  let start = null;
  if (!(sw.start > 0)) {
    // Only when it teaches a skill the openings need (not just a generic one) and suits their sector; otherwise step 5 picks
    const fits = x => x.skills.some(k => need[k] && !GENERIC.has(k)) && (overlap(x) > 0 || topical(x) || (a.sector === 'notsure' && x.sectors.includes('all')));
    const p2e = c.courses.filter(x => x.p2e && x.entry && !used.has(x.id) && !ADVANCED.test(x.title) && (fits(x) || (S.journey && S.journey.course && x.id === S.journey.course.id)))
      .sort((p, q) => (S.journey && S.journey.course ? (q.id === S.journey.course.id) - (p.id === S.journey.course.id) : 0) || q.skills.filter(k => need[k]).length - p.skills.filter(k => need[k]).length || overlap(q) - overlap(p) || p.hours - q.hours)[0];
    if (p2e) { used.add(p2e.id); p2e.skills.forEach(k => { if (need[k]) covered.add(k); }); start = {kind:'start', item: p2e, more: true, status:'todo'}; }
  }
  // 4. Learn steps: greedy cover of the weighted gap
  const learnSteps = [];
  for (let i = 0; i < shape.learn; i++) {
    const scored = c.courses.filter(x => !used.has(x.id)).map(x => {
      const cov = x.skills.filter(k => need[k] && !covered.has(k));
      if (!cov.length) return null;
      // A course that only covers a generic skill (communication, teamwork) must at least be on their topic;
      // otherwise the spare slot goes to a job-ready course (CV, interviews) below, which helps everyone
      if (cov.every(k => GENERIC.has(k)) && !topical(x) && overlap(x) === 0) return null;
      let s = cov.reduce((t, k) => t + need[k], 0) * 3;
      s += Math.min(2, overlap(x));
      if (x.sectors.includes(a.sector)) s += 1;
      if (x.p2e) s += 1;
      s += x.hours <= a.hours * 3 ? 1 : -1;
      if (a.data === 'low' && x.data > 1) s -= 1;
      s += aiBonus(x.id);
      if (ADVANCED.test(x.title)) s -= 4;
      if (META.test(x.title)) s -= 4;
      if (OTHER_FIELD.test(x.title) && !topical(x)) s -= 3;   // e.g. a tourism course for someone heading into tech
      if (topical(x)) s += 2;
      if (ownTopic(x)) s += 2;   // about the work they already do
      if (a.sector !== 'notsure' && !topical(x) && overlap(x) === 0) s -= 2;   // nothing to do with their sector or the openings
      if (a.sector !== 'notsure' && !x.sectors.includes(a.sector) && !cov.some(k => !GENERIC.has(k))) s -= 2;   // only a generic skill, off-sector
      if (S.journey && S.journey.learnCourse && x.id === S.journey.learnCourse.id) s += 10;   // the course the shared Learning Plan names
      return {c: x, cov, score: s};
    }).filter(Boolean).sort((p, q) => q.score - p.score || p.c.hours - q.c.hours);
    const off = sw['learn' + i] || 0, pick = scored[off];
    if (!pick) break;
    used.add(pick.c.id); pick.cov.forEach(k => covered.add(k));
    learnSteps.push({kind:'learn', item: pick.c, cov: pick.cov, more: scored.length > off + 1, status:'todo'});
  }
  // Spare Learn slots: first, more of the skills their chosen area (or business goal) uses; then job-ready
  // courses (CV, interviews, finding work) that help with every application; then any course on their topic.
  const want = new Set([...(a.sector !== 'notsure' ? SECTOR_SKILLS[a.sector] : []), ...(a.goal === 'business' ? ['business-plan', 'bookkeeping', 'pricing'] : [])].filter(k => !have.has(k)));
  const JOB_READY = ['cv', 'interview', 'job-search'];
  const certifiesTopic = x => x.p2e && (topical(x) || overlap(x) > 0);
  const fillers = c.courses.filter(x => !used.has(x.id) && !x.pseudo && !ADVANCED.test(x.title) && !META.test(x.title)).map(x => {
    const onTopic = topical(x) || ownTopic(x) || overlap(x) > 0, otherField = OTHER_FIELD.test(x.title) && !onTopic;
    const deep = x.skills.filter(k => want.has(k) && !covered.has(k));
    const ready = x.skills.filter(k => JOB_READY.includes(k) && !have.has(k));
    const jobReady = JOB_READY_TITLE.test(x.title) && ready.length && !otherField;
    let tier = 0, s = 0;
    if (deep.length && !otherField && (onTopic || x.sectors.includes(a.sector) || (a.goal === 'business' && goalWords(x)))) { tier = 3; s = deep.length * 2; }
    else if (jobReady && a.goal !== 'business') tier = 2;
    else if (onTopic && !otherField && x.skills.some(k => !have.has(k) && !GENERIC.has(k))) tier = 1;
    // Last resort (small catalogues): a general course for everyone that still teaches them something new
    else if (!otherField && x.skills.some(k => !have.has(k)) && (x.sectors.includes('all') || x.sectors.includes(a.sector))) tier = 0.5;
    if (!tier && !(onTopic && certifiesTopic(x))) return null;
    if (x.p2e) s += 1;
    if (topical(x)) s += 2;
    if (ownTopic(x)) s += 2;
    s += x.hours <= a.hours * 3 ? 1 : -1;
    if (a.data === 'low' && x.data > 1) s -= 1;
    return {c: x, tier, score: s, extra: tier === 3 ? deep : tier === 2 ? ready : x.skills.filter(k => !have.has(k)), deep: tier === 3 || tier === 1};
  }).filter(Boolean).sort((p, q) => q.tier - p.tier || q.score - p.score || p.c.hours - q.c.hours);
  for (const f of fillers) {
    if (learnSteps.length >= shape.learn) break;
    // One course per skill: skip a filler whose skills are already covered by an earlier Learn step
    const fresh = f.extra.filter(k => !covered.has(k));
    if (f.extra.length && !fresh.length) continue;
    used.add(f.c.id); fresh.forEach(k => covered.add(k));
    learnSteps.push({kind:'learn', item: f.c, cov: [], extra: fresh.length ? fresh : f.c.skills, deep: f.deep, more: false, status:'todo'});
  }
  // Still short (a tiny catalogue): "Complete your Yoma profile" takes the slot, so the plan keeps the size they chose
  if (learnSteps.length < shape.learn) {
    const r = PROFILE_STEP; used.add(r.id);
    learnSteps.push({kind:'learn', item: r, cov: [], ready: true, more: false, status:'todo'});
  }
  // 5. Otherwise the Start step is an entry-level course, ideally a prerequisite of a Learn step, related to the goal
  const prereqs = learnSteps.map(s => s.item.prereq).filter(k => k && !have.has(k));
  // A course on skills they already have is skipped, except a Passport to Earning course on their topic: its certificate proves those skills
  const certifies = x => x.p2e && (topical(x) || overlap(x) > 0);
  const startList = c.courses.filter(x => x.entry && !used.has(x.id) && (certifies(x) || !(x.skills.length && x.skills.every(k => have.has(k))))).map(x => {
    let s = 0; const pre = x.skills.some(k => prereqs.includes(k));
    if (pre) s += 5;
    s += x.skills.filter(k => need[k] && !covered.has(k)).length * 2;
    if (x.sectors.includes(a.sector)) s += 2; else if (x.sectors.includes('all')) s += 1;
    s += x.hours <= a.hours * 3 ? 2 : -1;
    if (x.p2e && (onTarget(x) && (overlap(x) > 0 || topical(x)))) s += 3;   // Start Here is meant to be a P2E course, but only one that fits
    if (topical(x)) s += 2;
    if (ownTopic(x)) s += 2;
    s += Math.min(2, overlap(x));
    if (!pre && !relevant(x)) s -= 3;   // a short course that has nothing to do with the goal is not a good start
    if (ADVANCED.test(x.title)) s -= 4;
    if (META.test(x.title)) s -= 4;
    if (OTHER_FIELD.test(x.title) && !topical(x) && overlap(x) === 0) s -= 4;
    if (a.data === 'low' && x.data > 1) s -= 1;
    return {c: x, score: s, pre};
  }).sort((p, q) => q.score - p.score || p.c.hours - q.c.hours);
  // "Complete your Yoma profile" beats a course that has nothing to do with their goal
  if (!learnSteps.some(s => s.item.pseudo)) { startList.push({c: PROFILE_STEP, score: -2.5, profile: true}); startList.sort((p, q) => q.score - p.score); }
  // Nothing left to start with (tiny catalogue): the "complete your profile" step moves from Learn to Start
  if (!startList.length && !start) { const i = learnSteps.findIndex(s => s.item.pseudo); if (i >= 0) learnSteps.splice(i, 1); startList.push({c: PROFILE_STEP, score: -9, profile: true}); }
  if (!start) {
    const off = Math.max(0, (sw.start || 0) - (sw.start > 0 ? 1 : 0)), st0 = startList[Math.min(off, startList.length - 1)];
    start = {kind:'start', item: st0.c, pre: st0.pre, profile: st0.profile, more: startList.length > off + 1, status:'todo'};
  }
  // "Apply after your courses" only makes sense when the plan has a real course before it
  if (start.item.pseudo && learnSteps.every(s => s.item.pseudo)) applySteps.forEach(s => { if (s.group === 'later') s.item.title = t('applyTitleBest'); });
  const old = S.plan;
  S.plan = {steps: [start, ...learnSteps, ...applySteps], need, covered: [...covered], targets: tgt, future: future.length,
    // Weak = even the best opening in the plan is a poor fit (not just the first one shown)
    weak: Math.max(...applySteps.flatMap(s => s.items).map(o => scoreOf.get(o.id) ?? 0)) < 5};
  if (old && S.saved) S.plan.steps.forEach(st => { const o = old.steps.find(x => x.item.id === st.item.id); if (o) { st.status = o.status; st.applied = o.applied; } });
}

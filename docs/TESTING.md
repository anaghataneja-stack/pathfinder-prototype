# Testing

Last run: 10 December 2026, Node 22, Chromium (Playwright).

| Suite | Command | Result |
|---|---|---|
| Unit, API and WhatsApp-flow tests | `npm test` | **126 / 126 pass** (a few seconds) |
| Browser scenarios | `npm run e2e` | **25 / 25 pass** |
| WhatsApp flows in RapidPro's own engine (goflow v0.304.3) | `node flows/goflow-check.mjs ./pfcheck <url> <token>` | **All pass: 44 conversations, 100 / 100 steps and 168 / 168 branches of all 5 flows**, no inspection issues or engine errors (5 Dec 2026, live Yoma data). Setup in [RAPIDPRO.md](RAPIDPRO.md#checking-in-rapidpros-own-engine-goflow-every-step-and-branch) |
| Live check, real Yoma API | `node sync.mjs` + the app | **Done 14 Nov 2026**: 5,171 real listings. Results and fixes [below](#live-check-real-yoma-14-november-2026) |
| Live check, real Azure OpenAI | see [Live check](#live-check-run-this-before-the-demo) | **Not run yet.** Needs the team's Azure keys |

The automated tests use **mock** Yoma and Azure servers (`test/helpers/`) that copy the real request and response shapes. They prove Pathfinder's own logic and its failure handling. They don't prove the real services' content.

## Unit and API tests (`test/`)

| Area | What's covered |
|---|---|
| Rules (`rules.test.mjs`) | Informal-work phrases in English and Pidgin map to the right skills. The scam check catches fees but not "paid internship". Typed answers match by number, label or prefix |
| Privacy (`privacy.test.mjs`) | Nigerian phone numbers (`0803…`, `+234…`), emails and long digit runs are removed. Text is capped at 600 characters |
| Settings (`env.test.mjs`) | `.env` loading. Existing environment variables win |
| Yoma sync (`sync.test.mjs`) | Paging through 230 results. Filtering to Nigeria and Worldwide. Mapping and informal signals. Change counts ("1 new, 1 closed"). Yoma down: saved copy kept. Yoma returns 0 listings: the catalogue isn't wiped. Corrupt cache plus Yoma down: bundled sample. AI enrichment failure keeps the rule tags. Next run time. Hourly retry after a failure |
| AI layer (`ai.test.mjs`) | Azure URL and `api-key` header. Unknown skills dropped. Phone numbers never reach the AI. Fenced or prose-wrapped JSON parsed. Bad JSON falls back to rules. Timeout falls back within the time limit. One retry after a 500. No AI configured: no network calls. Plain-word answers: local match first, AI second, invalid AI value rejected. Reasons with promises ("guarantee") or invented numbers rejected. Listing tagging in batches survives a failed batch. Transcripts cleaned. Empty audio flagged |
| Server (`server.test.mjs`) | Listings with source, gzip and ETag/304. Status. Personal details stripped on the route. 400 for bad input. 413 for oversized JSON and audio over 2 MB. 429 after 30 AI calls in 10 minutes. 404. Static files. Access code (401 without it, cookie after `?code=`) |
| WhatsApp flows (`flow-sim.test.mjs`) | The exported RapidPro file is walked by `flows/simulate.mjs` against a real server, with real webhook calls. Covers the plan flow in English, Pidgin, Hausa and Yoruba (language switch, translated questions, skills line, fields saved, campaign group joined, Skills Backpack). Also: a question in the middle of the plan flow (answered, then the same menu again), the catch-all questions flow (answer, Yoma search, urgent route, server down), Backpack "Not now", the 15-year-old with and without a guardian, ages outside 15–24, no plan possible, check-ins to the end of the plan, report a listing, delete my data (fields cleared, group left, plan gone from the server) |
| Typed questions (`answers.test.mjs`) | Common questions get the right reviewed answer in all four languages, with the right keyword for the channel (RESTART on the web, PLAN on WhatsApp). Searches find real listings and skip scams, closed and foreign-language ones. "Data entry jobs" is a search, not the data answer. A match on a broad word alone ("repair") doesn't count. The AI can only pick an existing answer or a search. The WhatsApp route handles answers, search links, HELP and the urgent route. Typed text is never stored |
| WhatsApp webhooks (`rapidpro.test.mjs`) | Token required. Same engine as the web app. Message under WhatsApp's limit. Check-ins, Backpack, report, delete |
| Plan engine (`engine.test.mjs`) | A job goal gets jobs. 3-, 5- and 7-step plans have exactly that many steps, even with few openings and courses. Senior roles left out when entry-level ones fit. Openings outside the chosen area left out even when Yoma tags them with it. A business goal puts business openings first. Spare course slots go to the person's area and interview skills, not unrelated career courses. Swapping an Apply step pages through openings and never removes the step. Under 18: no 18+ jobs, courses aimed at the jobs in their area that open at 18, no investing or trading courses. A business goal keeps an all-sector venture challenge first |
| App text (`html.test.mjs`) | The app's skill list matches the server's. Every English message has a Hausa and Yoruba version. Placeholders such as `{date}` are kept in every translation |

## Browser scenarios (`e2e/scenarios.mjs`)

| # | Scenario | What it checks | Result |
|---|---|---|---|
| 1 | Amina, 17, Kano, **Hausa**, types "ina sayar da kaya a kasuwa" | Guardian step. AI skills shown with Hausa names. Confirmed skills count in the plan. Plan in Hausa. **No AI-written reasons for an under-18** | Pass |
| 2 | Tunde, 21, Lagos, English, types "I fit do like 4 hours" | AI understands plain words. Plan reasons written by AI and labelled in the panel. AI chip shows Azure | Pass |
| 3 | AI switched off | Voice option hidden. Typed work still mapped by keyword rules (labelled). Template reasons. AI chip says off | Pass |
| 4 | Yoma down, yesterday's copy on disk | App says "saved copy" with the date | Pass |
| 5 | A live listing asks for a registration fee | Removed, shown in the panel as "Asks for a fee or payment", never in the plan | Pass |
| 6 | Voice note: silence, then a real note | Silence gets "I couldn't hear that clearly…". A real note is played back as "I heard: …" and turned into skills. *Proven against the mock only*: real speech-to-text can "hear" filler words in silence. The server treats common filler ("Thank you.", "you") and recordings under about 1.5 KB as empty | Pass |
| 7 | Offline reload after one visit | Page loads from the offline cache and the offline banner shows | Pass |
| 8 | Yorùbá chosen | Conversation switches to Yoruba, with the review notice | Pass |
| 9 | Report a step, save, reload, resume, DELETE | Reported step replaced. Plan survives a reload. DELETE clears it | Pass |
| 10 | Basic phone (SMS) | Numbered replies work. No voice offered. Plan sent as text with REPORT instructions | Pass |
| 11 | Page opened as a file, no server | Says "not reachable" and "sample", and the flow still runs | Pass |
| 12 | Slow data: listings take 12 s | The listings saved on the phone show within 8 s, with a "slow connection" banner | Pass |
| 13 | The server returns a 404 page once | The 404 doesn't replace the offline copy, and the app still opens offline afterwards | Pass |
| 14 | AI over its rate limit | Shows "try again in a minute", not a network error | Pass |
| 15 | Real-data shape: Start step | A real P2E course on Yoma is chosen and labelled; sample courses say "(sample)" | Pass |
| 18 | Bigger plan (5 steps) | Several openings per Apply step, no opening twice, "Show more openings" works | Pass |
| 19 | Finishing a plan | Check-ins through to the end, then "Make my next plan" builds a different plan and the panel shows plan 2 | Pass |
| 20 | Continue with Yoma | Sign-in through a fake Yoma Keycloak (PKCE). Real Yoma skills are read. "Save my plan" saves the opportunities to the Yoma account | Pass |
| 21 | Skills Backpack (YoID) and next prototype | Nothing is written before the Skills Backpack question. "Tell me more" then "Yes, activate it" adds the confirmed skills and the plan. "Not now" (scenarios 9 and 19) writes nothing. The "Next: continue in YoCV" button has the right link and readable colours | Pass |
| 22 | Journey from Ziqi to SkillLens (team's shared mock data) | `?journey=demo`: "Saved Opportunity" card for Halima's solar job, goal not asked again. The plan matches the shared Learning Plan (height safety → solar PV → the saved job). The pay-to-apply job is removed. The SkillLens link carries `plan-001`, `opp-course-001` and `opp-job-001` | Pass |
| 24 | Full plan, 7 steps | "Full: 7 steps" shows seven step cards with a step 7. Changing step 7 keeps all seven | Pass |
| 23 | 15-year-old | Guardian agrees and the plan is saved, but the Skills Backpack isn't offered (YoID starts at 16, as in FunDoo) | Pass |
| 17 | Demo voice without Azure | With `DEMO_BROWSER_VOICE=true`, voice uses Chrome speech recognition (a stand-in in the test), is labelled "Demo only", and the words become skills | Pass |
| 16 | Pilot: urgent message | A case reaches the staff inbox with a code shown to the young person. No message text is stored. A listing report and the pilot counts are recorded | Pass |

The test fake microphone is Chromium's `--use-fake-device-for-media-stream`.

## Issues found and fixed this sprint

| Issue | Fix |
|---|---|
| No real AI calls anywhere. Every reason was a fixed template | Azure OpenAI layer with checked outputs (`lib/ai.mjs`, `lib/ai-tasks.mjs`) |
| Yoma data was only fetched when someone opened the page. No daily refresh, no copy kept | Server-side daily sync with saved copy, sample fallback and hourly retry |
| A failed sync at start-up waited about 24 hours for the next try | Retries every hour after a failure (test: *after a failed sync the next try is within an hour*) |
| After rejecting a too-large voice upload, the next request on the same connection failed | Connection closed after a 413 (test: *audio over 2 MB…* followed by *unknown API routes…*) |
| Served page had no `<!doctype>`, charset or mobile viewport, so it rendered zoomed-out on phones | Proper document head added. Checked at 390 px wide with no sideways scroll |
| Web fonts (~100 KB) always loaded, even on tiny data bundles | Skipped when the phone asks to save data or the person picks "Very little data" |
| The plan card collapsed to a thin line in long chats (fixed earlier in this branch) | Chat items no longer shrink |
| The rate limit counted everyone behind App Service (or one Wi-Fi) as one person, so AI would have stopped for a whole room | Real client address used when `TRUST_PROXY=true`. Limit raised to 60 and configurable. Busy message on the phone |
| On slow data the page waited up to 15 s, then showed invented sample listings | The service worker answers from the phone's copy after 4 s and the page says so |
| Any page response (even a 404 or the access-code page) could replace the offline copy of the app | Only the real app page is saved |
| `node sync.mjs` didn't reach a running server until it restarted | The server re-reads the saved copy when it changes |
| Urgent-help words only worked in English and Pidgin | Hausa and Yoruba terms added (draft, for review), matched with or without tone marks |
| A non-https link from Yoma could have run as a script when opened | Only `https:` links are kept |
| After a restart the footer said Yoma "couldn't be reached" when nothing had failed | Wording now depends on a real failure |
| Informal work wasn't recognised. The skill list had no trading, repairs, cooking, hair, driving or childcare | Six informal skills added, recognised from voice or text, counted towards skill gaps |

## Live check: real Yoma, 14 November 2026

`node sync.mjs` against `api.yoma.world` took 17 seconds and returned **2,867 opportunities and 2,304 courses** for Nigeria and Worldwide. Payload to a phone: 246 KB gzipped, downloaded again only when the daily sync changes something.

What the real data showed, and what was fixed (each fix has a test built from the real case):

| Found in real data | Fix |
|---|---|
| Only the first 1,000 of 5,171 listings were fetched | Pages of 500, up to 10,000 |
| Most listings are **Jobberman Nigeria** jobs whose city is only in the title ("Baking Assistant in Lagos"), with no engagement type. All 2,867 were treated as remote | Location read from the title. Now 1,288 Lagos, 346 Abuja, 235 Rivers, 112 Oyo, 245 nationwide, 453 other states, 188 remote |
| 6 normal jobs flagged as scams ("deposit conversion", "cash deposits") | Scam check now needs real money-asking wording. 0 false flags on the real data. Fee requests are still caught |
| "Marketing"/"Marketer" tagged as market trading. Broad category names ("Career and Personal Development") tagged 887 courses as job search, so two generic 1-hour courses appeared in every plan | Keyword fixes. Categories now set the sector only |
| A 17-year-old was offered jobs, an undergraduate scholarship and NYSC onboarding | Jobs and graduate/NYSC listings are 18+. Yoma "Other" (scholarships) no longer counts as earn-now |
| **Yoma already hosts 13 real Passport to Earning courses** (organisation "P2E (GenU)") | Labelled as Passport to Earning and preferred for Start Here. Built-in sample courses now say "(sample)" |

Plans on real data after the fixes:
- **Tunde, 21, Lagos, customer service:** Start is a real P2E course. Apply is "Customer sales support in Lagos" (Jobberman Nigeria).
- **Amina, 17, Kano, earn money now, typed market and tailoring work:** no adult listings. Apply is a real UNICEF Nigeria phone task that earns.

Still weak: Yoma has no Kano jobs. The real P2E courses on Yoma are mostly green-skills and hospitality, so Start/Learn matches are approximate until AI tagging is on.

## Real-data check of 5- and 7-step plans (24 November 2026)

Run on 2,706 live opportunities and 2,312 courses. Fixed with tests:
- **Off-goal openings** filled Apply groups → groups now use only openings above a minimum fit score.
- **Noisy "earn now" tasks drove the course choice** → courses now follow the career openings only.
- **"Hospitality" was read as a customer-service skill** → it now counts as a sector only.
- **Organisation-only listings and other-country listings** reached young Nigerians, e.g. "Become a Yoma partner", "Grant Alert", "…for Nigerian SMEs", "[Botswana] Mapathons" → now removed, with the reason shown.
- **Bigger plans came out short** → spare Learn slots now get job-readiness courses.

Still approximate: tags come from keyword rules, so some Learn picks are loosely related. Azure AI tagging during the daily sync, plus AI course re-ranking, is the planned fix once keys arrive.

## WhatsApp flows and matching, checked on real Yoma data (5 December 2026)

Run on 2,554 live opportunities and 2,319 courses. Six personas went through the WhatsApp plan webhook: hairdresser, phone repairer, farmer, shop worker, "not sure" online, and cook. Fixed, with tests:
- **Three flow branches skipped their first node.** The under-16 "Backpack starts at 16" message, saving "Not now" on the contact, and the Backpack failure message were never reached. Found by the new flow runner.
- **The check-in campaign would never have fired.** Contacts weren't added to its group. Now they join **Pathfinder users** when a plan is saved, and leave it on DELETE.
- **DELETE and REPORT were promised in messages but had no flows.** Both flows and their webhooks were added.
- **A "no plan possible" reply was saved as an empty plan.** Now the contact gets the server's message and a facilitator case is opened.
- **Courses in French, Portuguese or Spanish** were offered. They are now flagged and left out.
- **"Driving Quality Projects" counted as driving work.** The rule now needs real driving words.
- **Off-topic openings:**
  - pharmacy internships for a hairdresser;
  - big employers' jobs pushed out by the "different organisations" rule;
  - weak openings padding a group.

  Openings now get a bonus when on the person's sector or own work, and groups are no longer padded with weak openings.
- **Someone who already had the skills lost the Passport to Earning course**, and with it the hand-off to SkillLens. A P2E course on their topic now stays as Start Here, because its certificate proves those skills.
- **"Apply after your courses" appeared with no courses.** It now says "Apply to one or more of these".
- **Start Here now prefers courses about the person's own work.** For example, "Introduction to Salon Management" for a hairdresser, "Essentials of IT Technician Skills" for a phone repairer, and "Agricultural Science" for a farmer.

Still approximate: some Learn picks are only loosely related, because the course tags come from keyword rules. Azure listing tagging is the fix once keys arrive.

## 7-step plans and goal fit, checked on real Yoma data (10 December 2026)

Run on 2,420 live opportunities and 2,317 courses, plus the built-in sample data, across every goal, sector, state, persona, age (15, 17, 21), data budget and hours choice (6,300 plans each). Fixed, with tests:
- **7-step plans could lose steps.** An Apply step with no openings left, or a short course list, was dropped silently. On the sample data, 64% of 7-step plans came out with 4 to 6 steps. On live data, swapping an Apply step could remove it, and sometimes the whole plan. Now:
  - weaker tiers fill a step before it's dropped;
  - scarce openings are shared so each Apply step gets at least one;
  - spare Learn slots fall back to an on-topic course, then "Complete your Yoma profile";
  - "Change a step" pages through the openings and wraps round.

  Result: 6,300 of 6,300 plans have 7 steps, before and after swapping every step.
- **Senior roles for young people**, e.g. "Operations and Marketing Manager", "Senior Sales Representative", "Farm Manager". They're now only used when nothing else fits, and entry-level titles (intern, trainee, assistant, junior) get a bonus.
- **The goal barely changed the plan.** A business goal got sales jobs, and a skills goal got partner webinars. Now:
  - a business goal prefers ventures, challenges and entrepreneurship listings;
  - a skills goal prefers internships, traineeships and programmes;
  - an earn goal prefers part-time, sales and Zlto-earning listings.

  Yoma information sessions and webinars get a penalty.
- **Off-sector openings**, e.g. "IT & Systems Administrator" and "Field Data Collector" for a farmer, "Health Technologist" for tech. Yoma's category tags are broad, so an opening now counts as in the chosen area only when its title says so or it asks for a skill from that area. "Tech" no longer matches "Technologist".
- **Unrelated filler courses**, e.g. "Find your best next step on Yoma" and "Explore Career Opportunities in Tourism" in a digital plan. Spare Learn slots now go first to more skills from the chosen area (new reason: "This builds more of the skills your chosen area asks for"), then to CV and interview courses.
- **"Technician" and "repair" were read as phone repair**, so a hospital sterilising course showed up in a farming plan. The rule now needs phone, gadget or electronics words.

### Under-18 plans and business challenges (10 December 2026)

- **Under-18s almost always got "I couldn't find a strong match".** Only 16 of 2,420 live Yoma openings can be used under 18. Every job is 18+, which leaves tasks, volunteering and programmes. Now:
  - their plans prefer volunteering, programmes, tasks and challenges;
  - their courses are aimed at the best jobs in their chosen area that open at 18, so they're ready when they can apply;
  - the message says so: "Most jobs on Yoma are for people aged 18 and over…" (new text in all four languages, still to be reviewed);
  - investing, trading and betting courses are left out under 18.
- **A business goal could lose its best venture challenge.** All-sector challenges and Yoma "Other" programmes with venture or business words weren't counted as in the person's sector or as matching the goal. Now they are, and jobs that only mention "business" in the title don't get that bonus.
- **"No strong match" was judged on the first opening shown, not the best one.** It now checks the best opening in the plan. For adults it shows in 2% of plans, down from 12%.

## Open issues for the next sprint

1. **Live check with real services hasn't been run here.** Run it with the team's Azure keys before the demo (below).
2. **Hausa, Yoruba and Pidgin text needs native-speaker review.** It was written for the prototype. Keyword rules for Hausa and Yoruba are also first drafts.
3. **Speech-to-text accuracy for Pidgin, Hausa and Yoruba is unmeasured.** Test with 10 to 20 real voice notes per language. People can always correct or type instead.
4. **Yoma listings have no Nigerian state or minimum age.** In-person listings count as nationwide and the age check assumes 15+.
5. **Not yet imported into a real RapidPro workspace.** The flows pass in goflow (RapidPro's engine) and in `flows/simulate.mjs`. The import, the channel and the campaign timing are only checked by a real workspace: import once into TextIt or the Yoma sandbox ([RAPIDPRO.md](RAPIDPRO.md)) before a demo.
6. **Small mixed-language bits for Hausa and Yoruba users:** opportunity type labels ("Job", "Learnership"), the message box placeholder and the tester controls are still in English.
7. **Typing while Pathfinder is still "typing" is ignored.** The text stays in the box, so a fast typist may need to press Enter again.
8. **Basic-phone mode is a simulation** in the browser. A real SMS/USSD gateway and guardian SMS codes are next sprint.
9. **Facilitator handoffs and listing reports go to the staff inbox (`/staff`) on the Pathfinder server.** They are not yet connected to GenU's own case system (see [INTEGRATION.md](INTEGRATION.md)).
10. Fixed since review (with tests): access-code guess limit and Secure cookie; work-history years kept; a courses-only Yoma reply rejected; plan reasons now time out at 3.5 s with no retry; skill summaries checked for promises.
11. **The urgent-help message only lists 112.** GenU needs to add vetted Nigerian youth and mental-health helplines.

## Live check (run this before the demo)

With `.env` filled in and internet access:

```bash
node sync.mjs                       # expect: "live: N opportunities, M courses"
node serve.mjs
curl -s localhost:4173/api/status   # expect: "provider":"azure","chat":true and yoma "source":"live"
curl -s -X POST localhost:4173/api/ai/skills -H 'content-type: application/json' \
  -d '{"text":"I dey sell provisions for market and I fit fix phone","lang":"pcm"}'
# expect: "source":"ai" with market-trading / phone-repair skills
```

Then in the browser at http://localhost:4173:
1. Run scenario 1 (Hausa) and scenario 2 (English adult).
2. Record one real voice note in each of English, Pidgin, Hausa and Yoruba, and write down what was heard.

Record the results in this file.

# Pathfinder on WhatsApp: aligning with Yoma's RapidPro sandbox

Client feedback (November 2026):
- **Ben** liked that Pathfinder uses RapidPro, which UNICEF co-created.
- **Camila** will share Yoma's existing **WhatsApp/RapidPro sandbox**. It's connected to youth identity and credentials, and lets young people see their credentials on WhatsApp, build a CV and get recommended next steps.

The plan is to align with that sandbox, or merge into it, instead of building a separate bot.

This doc maps Pathfinder's flow onto RapidPro, so the team is ready as soon as the sandbox is shared.

## What already lines up

| Pathfinder today | RapidPro equivalent |
|---|---|
| Button and numbered replies, never free chat | WhatsApp quick replies and lists / SMS numbered menus (`wait_for_response` + `switch` on the answer) |
| Basic-phone mode (`Phone → Basic phone`) | The same flow on an SMS channel |
| Six intake questions + plan size | Flow nodes saving to contact fields (`@fields.pf_goal`, `pf_sector`, `pf_state`, `pf_hours`, `pf_data`, `pf_size`) |
| Plan-reason templates in 4 languages | RapidPro flow translations (en, pcm, ha, yo) |
| Weekly check-ins | A RapidPro **campaign** event every Monday after `@fields.pf_plan_saved_on` |
| Two missed check-ins, help or urgent words → a facilitator | A `send_email`/webhook to the case inbox (`POST /api/cases`) and a `start_session` into a human-agent ticket |
| DELETE / RESTART keywords | RapidPro keyword triggers |
| "Continue with Yoma" | Already solved in the sandbox: the contact is linked to the Yoma identity |

## What is built now

The WhatsApp version uses **the same plan engine** as the web app (`engine/plan-engine.js`). The server runs it for RapidPro, so a plan on WhatsApp and a plan on the web match.

| Part | File |
|---|---|
| Webhooks `POST /api/rapidpro/plan`, `/checkin`, `/backpack`, `/report`, `/delete`, `/ask` | `lib/server.mjs`, `lib/plan-server.mjs` |
| Webhook replies in English, Pidgin, Hausa, Yoruba | `lib/wa-text.mjs` |
| RapidPro import file: 5 flows, weekly campaign, keywords, catch-all, fields, group, translations | `flows/pathfinder-rapidpro.json`, rebuilt by `node flows/build-flow.mjs` (question text in `flows/flow-text.mjs`) |
| A small flow runner to try the flows without a RapidPro workspace | `flows/simulate.mjs` |
| Tests | `test/flow-sim.test.mjs` (whole conversations, 4 languages), `test/rapidpro.test.mjs`, `test/engine.test.mjs` |

**Flow 1, "Pathfinder: goal to plan"** (keyword **PLAN**):
- Asks language first, then switches the contact's language, so every later question is in Pidgin, Hausa or Yoruba if chosen (RapidPro codes `pcm`, `hau`, `yor`).
- Asks age, current work (free text), goal, type of work, state, hours, data budget and plan size (3, 5 or 7).
- Ages 15–17 must get a parent or guardian's OK first. Without it, nothing is sent to the server. Other ages get a "for 15 to 24" message.
- Calls the plan webhook. The server turns the free-text work answer into skills (Azure AI when set up, otherwise keyword rules in all four languages) and sends back the plan with a 🧰 skills line.
- If no plan can be made, the contact gets the server's message and a facilitator case is opened; nothing is saved.
- Saves `pf_plan_id`, `pf_plan_saved_on` and `pf_handoff`, and adds the contact to the group **Pathfinder users**. That group is what starts the weekly check-in campaign.
- Then, for ages 16 to 24, offers the **Skills Backpack** (see below). A yes calls `POST /api/rapidpro/backpack`. Under 16 they are told the Backpack starts at 16.
- Ends with the hand-off line for SkillLens: *"Learning Plan (plan step: complete a P2E course): …"*.

**Flow 2, "Pathfinder: weekly check-in"** (keyword **CHECKIN**, plus a campaign every week for 6 weeks after the plan is saved):
- Replies: 1 done, 2 still doing, 3 not started, 4 need help.
- "Done" moves to the next step and adds it to the Skills Backpack if it is on. After the last step it offers a next plan.
- Two stalls, or "need help", opens a facilitator case with a case code.

**Flow 3, "Pathfinder: delete my data"** (keyword **DELETE**): asks to confirm, deletes the plan on the server, clears every `pf_` field and takes the contact out of the group, so check-ins stop.

**Questions, anywhere:**
- A reply that isn't one of a menu's options is sent to `POST /api/rapidpro/ask`. The contact gets an answer, then the same menu again.
- **Flow 5, "Pathfinder: questions"**, runs on RapidPro's **catch-all** trigger, for any message that starts no other flow.

The server answers from the reviewed answer bank (`engine/answers.js`, shared with the web app):
- what Pathfinder, P2E, Yoma, Zlto and the Skills Backpack are;
- whether it costs anything, and what to do if asked for money;
- data, certificates, applying, check-ins, ages, privacy, and changing the plan.

Other replies are handled like this:
- **A job or course question** ("tailoring jobs in Kano", "CV courses") gets up to 3 real Yoma listings with links.
- **HELP** opens a facilitator case.
- **Words that suggest someone is unsafe** open an urgent case, with the 112 message.
- **Anything else** gets "Reply HELP and a facilitator will answer you".

If the workspace already has a catch-all trigger (FunDoo may), keep FunDoo's and have it call the same webhook instead.

**Flow 4, "Pathfinder: report a listing"** (keyword **REPORT**): asks which step, and opens a report case for a facilitator (for example, someone asking for money to apply).

**What the webhooks keep:** only the answers given as menu choices, and plan progress. They keep no name, phone number or typed text (the work description is turned into skills and then dropped).

### Trying the flows without RapidPro

`flows/simulate.mjs` walks the exported file the way RapidPro does: it sends the messages in the contact's language, routes the replies, calls the real webhooks over HTTP and sets the contact's fields and groups. With Pathfinder running (`RAPIDPRO_TOKEN=demo node serve.mjs`):

```bash
node flows/simulate.mjs http://localhost:4173 demo plan 3 21 "Ina sayar da kaya a kasuwa" 1 2 2 2 2 1 1
```

That is a Hausa conversation: language 3, age 21, the work answer, then the menu answers, then 1 for the Skills Backpack. `test/flow-sim.test.mjs` runs every flow like this in all four languages.

It is a stand-in. It only knows the actions and tests these flows use. It runs on every `npm test`, but it is not RapidPro's engine.

### Checking in RapidPro's own engine (goflow): every step and branch

`flows/goflow-check.mjs` runs the export in **goflow**, the open-source flow engine inside RapidPro (by Nyaruka). That means expressions, routers, translations, contact fields, groups and webhook calls are handled exactly as a workspace would handle them. It uses a small Go tool in `flows/goflow-tool/` built on goflow. The tool reports every event, and the exact steps each conversation took.

The check:
1. Runs **goflow's own inspection** of all 5 flows.
2. Runs **44 conversations** against a running Pathfinder: every menu option, a question typed at every menu, all ages and guardian answers, all four languages (switching mid-chat), check-ins to the end of a plan, report, delete, and the questions flow.
   - Failure branches are reached through a small stand-in server started by the script. It fails one kind of call on purpose and passes everything else to the real Pathfinder. The branches are: Pathfinder down, no plan possible, the Skills Backpack failing, and the question service failing.
3. Measures **coverage**, and fails unless every step and every branch of every flow was taken.

It also fails on any engine error, or when a conversation doesn't do what it should.

```bash
git clone --depth 1 --branch v0.304.3 https://github.com/nyaruka/goflow
```

```bash
cp -r flows/goflow-tool goflow/cmd/pfcheck && (cd goflow && go build -o ../pfcheck ./cmd/pfcheck)
```

```bash
node flows/goflow-check.mjs ./pfcheck http://127.0.0.1:4173 demo
```

It needs Go 1.24 or newer and a Pathfinder started with `RAPIDPRO_TOKEN=demo`. Run it again after any change to the flows.

**Last run: 5 December 2026, goflow v0.304.3, live Yoma data. All checks pass, no inspection issues, no engine errors.**

| Flow | Steps | Branches |
|---|---|---|
| Goal to plan | 67 / 67 | 121 / 121 |
| Weekly check-in | 10 / 10 | 17 / 17 |
| Delete my data | 13 / 13 | 17 / 17 |
| Report a listing | 7 / 7 | 9 / 9 |
| Questions | 3 / 3 | 4 / 4 |

**Found and fixed by this check:**
- **The hours menu picked the wrong option.** Replying 4 ("More than 10") was read as the option whose value is 4 (3–5 hours), and 2 as 1–2 hours. Numbered replies now always pick that position.
- **All WhatsApp users shared one per-address rate limit.** Every message comes from RapidPro's server, so 120 calls per 10 minutes would have blocked everyone during a pilot. Token-checked RapidPro calls now share their own limit, `RAPIDPRO_RATE_LIMIT` (default 3,000 per 10 minutes).
- **CHECKIN or REPORT with no plan** gave a "couldn't update right now" error. They now say what to do.

## Fitting into FunDoo (UNICEF's chat bot)

We were given the **FunDoo chat-flow chart** and its Telegram sandbox bot (`fundoo_sandbox_bot`). FunDoo is the "digital life coach" that Yoma's WhatsApp work builds on, so PathFinder should be one more thing FunDoo can do, not a separate bot.

What the chart shows, and what PathFinder now does to match:

| FunDoo | PathFinder |
|---|---|
| **Skills Backpack**: certificates, skills and achievements, stored on the young person's **YoID** | Plan, self-declared skills, finished courses and applications go into the same Skills Backpack (mocked writes) |
| Asked once: *"Would you like to activate your Skills Backpack now?"* 1️⃣ Yes, activate it · 2️⃣ Tell me more · 3️⃣ Not now | The same question and options, asked once when the plan is first saved, on the web and on WhatsApp. Nothing is written before a yes; "Not now" writes nothing |
| *"Your information is private, secure, only shared with your permission"* | The same promise, in English, Pidgin, Hausa and Yoruba |
| **Only users aged 16 or over can get a YoID** | 15-year-olds still get a plan, but aren't offered the Skills Backpack and nothing goes to YoID |
| Menus numbered 1️⃣ 2️⃣ 3️⃣; reply with the number | The WhatsApp flow uses the same numbering |
| Onboarding already asks name, age, country, gender | When merged, PathFinder should take age from FunDoo instead of asking again |
| Type **FUNDOO** to return to the home menu | When merged, PathFinder becomes a home-menu option ("Make a plan"), and its "Not now" paths go back to HOME |
| Backpack levels from FunRuns (Explorer 0–10, Builder 11–30, Achiever 31–60, Trailblazer 60+) and points | Not done. Finished PathFinder steps could count as FunRuns; to agree with the FunDoo team |

Questions on the chart that PathFinder also depends on:
1. Can FunDoo users get a link to register on Yoma automatically, using their phone number? (PathFinder's "Continue with Yoma" needs a Yoma account.)
2. Can certificates and skills in the Skills Backpack be added to the CV automatically? (This is the hand-on to YoCV in Phase 4.)
3. Is the chart's gamified version (a 3-question challenge to unlock the backpack) the one going ahead?

## How to connect it to RapidPro

You need two things: Pathfinder **online** at an https address (see `docs/DEPLOY.md`), and a **RapidPro workspace** you can edit.
- **UNICEF / Yoma's workspace:** ask Camila for editor access to the sandbox workspace (see the questions below).
- **Your own, to try it first:** TextIt (textit.com) is the hosted RapidPro run by its makers, Nyaruka. Its trial workspace is enough to import and test the flows.

Steps in the workspace:
1. **Settings → Import**, choose `flows/pathfinder-rapidpro.json`, then **Import**. You get the 5 flows, the catch-all trigger, the campaign, the keywords, the 5 `pf_` fields and the group **Pathfinder users**.
2. **Globals** (under Settings or the Flows menu), add:
   - `pathfinder_url`: the online address, e.g. `https://pathfinder-ab12.onrender.com` (no `/` at the end);
   - `pathfinder_token`: the same value as `RAPIDPRO_TOKEN` on the server (on Render: the Environment tab).
3. **Settings → Languages**: add Nigerian Pidgin (`pcm`), Hausa (`hau`) and Yoruba (`yor`). Without this the translations are kept but not used.
4. **Channels**: connect one.
   - The quickest test is a **Telegram** bot: create one with @BotFather and paste its token.
   - For **WhatsApp**, use the sandbox's number, or connect one through a WhatsApp provider.
5. From your phone, send **PLAN** to the channel.
6. Check it worked:
   - the plan arrives in the chosen language;
   - in RapidPro, the contact has `pf_plan_id` set and is in **Pathfinder users**;
   - on the server, `/staff?code=…` shows any cases.

Without `RAPIDPRO_TOKEN`, the webhooks are switched off (404). With a wrong token they refuse the request (401).

**What has been checked.** Every step and branch of every flow has been run against the real server in RapidPro's own engine (goflow, `flows/goflow-check.mjs`, see above). The flows are also walked on every `npm test` by `flows/simulate.mjs` and `test/flow-sim.test.mjs`:
- all 5 flows;
- all 4 languages;
- the under-16, guardian and no-plan paths.

They have also been run on the live Yoma catalogue. **They have not yet been imported into a real RapidPro workspace.** goflow checks the flow logic, but not the import itself, the channel (WhatsApp/Telegram), the campaign timing, or the workspace's language settings. Do steps 1 to 6 above once before showing it to anyone.

## Still to do

1. **Merge with the sandbox's own flows** instead of running alongside them, once we see them. Identity should come from the sandbox contact (the Yoma account), not new questions.
2. **Native-speaker review** of the Pidgin, Hausa and Yoruba text (`flows/flow-text.mjs`, `lib/wa-text.mjs`), as for the web app.
3. **Yoma identity in the webhook.** Read the person's skills from Yoma (`/user/skills`) and save plan steps to their account, as the web app does after "Continue with Yoma".
4. **SMS.** Plans fit in one WhatsApp message (under 4,000 characters). SMS needs one message per step.
5. **More answers.** Unanswered questions are counted (`question_unanswered` in `npm run pilot-report`). Add the common ones to `engine/answers.js` after the first pilot weeks.

## Questions for Camila when the sandbox is shared

1. Which RapidPro workspace and channel (WhatsApp number, SMS shortcode) does the sandbox use?
2. How does a flow get the young person's Yoma identity and a token to call the Yoma API on their behalf?
3. Is there already a "recommended next steps" flow that Pathfinder's plan should replace or feed?
4. Which languages are enabled in the workspace?
5. Who handles human-agent tickets today? This decides where Pathfinder's urgent cases should go.

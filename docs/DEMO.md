# Pathfinder: 3-minute demo script

This script works without Azure keys. About 400 spoken words: speak at a steady pace and let each screen land.

## Before you present (10 minutes ahead)

1. In Terminal, go to the project folder (if you downloaded the ZIP, it's `~/Downloads/pathfinder-prototype-main`), refresh the Yoma listings and start the server:
   ```bash
   cd ~/Downloads/pathfinder-prototype-main
   ```
   ```bash
   node sync.mjs
   ```
   ```bash
   lsof -ti :4173 | xargs kill; DEMO_BROWSER_VOICE=true STAFF_CODE=demo node serve.mjs
   ```
   The log should say *"DEMO ONLY: browser speech recognition is on"* and give the staff inbox address.
2. In Chrome, open two tabs:
   - **Tab 1:** http://localhost:4173. Press Cmd+Shift+R and click **Start over**. Check the **Listings** chip shows either a listing count with a sync time, or **saved copy** with today's date. Both are today's real Yoma listings.
   - **Tab 2:** http://localhost:4173/staff?code=demo
3. Do one practice voice note so Chrome has already asked for microphone permission.
4. Have the slide and the GitHub repo open in other tabs, in case anything fails.

**For the joint four-prototype demo** (PathFinder as Phase 2): start the server with the SkillLens address too, then open **http://localhost:4173/?journey=demo** instead of Tab 1.
```bash
DEMO_BROWSER_VOICE=true STAFF_CODE=demo NEXT_PROTOTYPE_URL=<SkillLens address> node serve.mjs
```
Show the **"From Ziqi"** card (*A verified opportunity and the user's goal*), make the plan, save it, tap **Yes, activate it** for the Skills Backpack (the same question FunDoo asks), then show the **"Handing on to SkillLens"** card (*Plan step: complete a P2E course*) and click **Next: continue in SkillLens →**.

## Script

**0:00–0:25 · The problem and what Pathfinder does** *(Tab 1, Test as: Tunde)*
> "Young Nigerians can find thousands of opportunities on Yoma, but not which ones fit them, or what to do first. Pathfinder turns a goal into a short, ordered plan: start here, learn here, apply here. Then it checks in every week to keep them moving."

*Point at the chips above the phone:*
> "These are live Yoma listings, about 2,400 opportunities and 2,300 courses for Nigeria, synced every day. The AI chip says off: the Azure connection is built and tested and switches on when we get keys. Until then everything uses checked rules and says so on screen."

**0:25–1:05 · Start from the work they already do**
1. Tap **English** → **21** → **Yes, use my profile**.
2. At "Tell me about work you already do", tap **Record a voice note** and say: *"I sell provisions in the market and I fix phones for people in my area."* Tap the red mic to stop.
   > "Most youth work in Nigeria is informal, so we start with what they already do, by voice or text, in English, Pidgin, Hausa or Yoruba."
3. Point at **"I heard: …"** and the skill chips, then tap **Yes, that's right**.
   > "It plays back what it heard and turns it into recognised skills: market trading, serving customers, phone repair. Those count in the plan."

**1:05–2:00 · A plan that fits their goal**
1. Tap **Get a job** → **Customer service & sales** → **Lagos** → **3–5 hours** → **Some** → **Full: 7 steps**.
   > "They choose a quick 3-step plan or a full 7-step one."
2. Scroll the plan card slowly:
   > "Step 1 is a short course that fits their hours. The Learn steps cover the skills these jobs ask for that Tunde doesn't have yet. Then three Apply steps: jobs he can apply for now, jobs for after his courses, and ways to earn while he learns. Each holds several real Lagos openings, because nobody gets every job they apply for. And every step says why it was picked."
3. Point at **Behind the scenes → Live listings check**:
   > "It removes anything he can't act on: closed deadlines, the wrong state, roles for senior staff, and anything asking for money. Never pay to apply."
   > "Plans change with the goal. 'Start a business' brings up venture challenges. A 17-year-old, who can't take Yoma's 18-plus jobs, gets volunteering and programmes now, with courses aimed at the jobs that open to them at 18."

**2:00–2:30 · When they need a person**
1. Type **I'm not safe** and press Enter.
   > "Words like this skip the bot. They get the 112 emergency number first, then a case code to quote."
2. Switch to **Tab 2 (staff inbox)** and reload.
   > "The case reaches facilitators straight away, urgent first. Two missed check-ins, or asking for help, also hands them to a person. We store no names, numbers or messages."

**2:30–3:00 · Close**
> "It also runs on WhatsApp through RapidPro, and on basic phones by SMS. We tested it on every combination of answers against the real Yoma listings: every plan has the size the person asked for and stays on their goal. There are 126 automated tests and 25 browser tests, and it runs with one command. For the pilot we need Azure keys, a native-speaker review of Pidgin, Hausa and Yoruba, vetted helplines, and Yoma partner access for real profiles. Thank you."

## If something goes wrong

| Problem | Do this |
|---|---|
| Voice doesn't pick up | Say "let me type it instead", tap **Type it** and type the same sentence. It shows the same skills |
| The plan says "I couldn't find a strong match" | Check you chose age 18 or over and **Get a job** in **Customer service & sales**, **Lagos**. That's the strongest real-data path |
| Listings say "saved copy" with an old date, or "sample" | Say "Yoma isn't reachable on this Wi-Fi, so it uses the last saved copy. That's the offline mode." |
| Anything else breaks | Show the slide and screenshots. The repo and test results back it up |

**Optional extras if you have time:**
- Switch **Phone → Basic phone** to show numbered SMS replies.
- Restart and pick **Hausa** to show the language switch.

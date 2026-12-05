# Putting Pathfinder online

Pathfinder is one Node program with no dependencies (`node serve.mjs`). Any host that runs Node 18+ can run it. Once it is online:
- anyone with the link can use the web app on their phone;
- RapidPro (WhatsApp, Telegram, SMS) can reach the webhooks, which needs a public **https** address.

Everything below works from an iPad browser. You don't need a computer.

## Option A: Render (recommended, about 10 minutes)

The repository has a `render.yaml` "Blueprint", so Render sets most things up for you.

1. Go to **render.com** and choose **Get Started** → **GitHub**. Sign in with the GitHub account that owns `pathfinder-prototype`.
2. Choose **New +** → **Blueprint**.
3. Pick the `pathfinder-prototype` repository. If it isn't listed, choose **Configure GitHub** and give Render access to it.
4. Render reads `render.yaml` and shows one web service, **pathfinder**, plus a list of settings. Fill in the ones it asks for:

   | Setting | What to put |
   |---|---|
   | `PUBLIC_URL` | Leave empty for now. Fill it in at step 7. |
   | `PILOT_ACCESS_CODE` | Leave empty for an open demo. For a closed pilot, use a code and share links like `…/?code=THECODE`. |
   | `AZURE_OPENAI_*` | Your Azure OpenAI details, if you have them. Leave empty and Pathfinder uses its keyword rules instead (it still works). |
   | `NEXT_PROTOTYPE_URL` | The SkillLens address, when the team has one. |

   You don't type `RAPIDPRO_TOKEN` or `STAFF_CODE`: Render makes long random values for them.

   For a pilot with more than a few hundred WhatsApp users a day, also add `RAPIDPRO_RATE_LIMIT` (default 3000). It is the number of WhatsApp webhook calls allowed per 10 minutes, for all users together.
5. Choose **Apply**. The first deploy takes 2 to 3 minutes. It is ready when the service page says **Live**.
6. Open the address at the top of the service page (like `https://pathfinder-ab12.onrender.com`). You should see Pathfinder. `…/healthz` should show `{"ok":true,"yoma":"live",…}` within a minute or two (the first Yoma download runs on start).
7. Copy that address. In the service, go to **Environment** → `PUBLIC_URL` → paste it (no `/` at the end) → **Save Changes**. Render restarts the service.

**Cost.** `render.yaml` asks for the **Starter** plan with a 1 GB disk (about US$7.25 a month). That keeps it always on and keeps plans and cases when it restarts.
- For a free demo, change `plan: starter` to `plan: free` and delete the `disk:` block (four lines) in `render.yaml` before step 2.
- Free services sleep after 15 minutes. The first visit then takes up to a minute, which is fine for showing the web app, **but WhatsApp replies will fail** (RapidPro waits only a few seconds). Free services also lose saved plans when they restart.

**Updates.** Every time you push to `main` (for example after uploading a new zip), Render redeploys by itself.

**Where are the secrets?** In the service's **Environment** tab. Click the eye icon next to `RAPIDPRO_TOKEN` to copy it into RapidPro, and next to `STAFF_CODE` to open the facilitator inbox at `…/staff?code=THATCODE`. Never put these in GitHub.

## Option B: Azure App Service (if UNICEF or GenU hosts it)

Use this if the team already has an Azure subscription, for example the one with the Azure OpenAI keys.

1. In the Azure portal: **Create a resource → Web App**.
2. Settings:
   - Publish: **Code**.
   - Runtime: **Node 22 LTS**.
   - OS: **Linux**.
   - Plan: B1 or bigger. Free F1 sleeps, like Render's free plan.
3. When it's created: **Deployment Center** → Source **GitHub** → pick the repository and branch `main` → **Save**.
4. **Settings → Environment variables**, add:
   - `RAPIDPRO_TOKEN` and `STAFF_CODE`: long random values.
   - `PUBLIC_URL`: `https://<app-name>.azurewebsites.net`.
   - `TRUST_PROXY`: `true`.
   - `DATA_DIR`: `/home/data`. The `/home` folder is kept when the app restarts.
   - The `AZURE_OPENAI_*` settings, if you have them.
5. **Configuration → Startup Command**: `node serve.mjs`.
6. **Monitoring → Health check**: path `/healthz`.

## Option C: any Docker host

There is a `Dockerfile` (Node 22, `node serve.mjs`, port 8080, data in `/data`):

```bash
docker build -t pathfinder .
```

```bash
docker run -p 8080:8080 -v pathfinder-data:/data -e RAPIDPRO_TOKEN=change-me -e STAFF_CODE=change-me pathfinder
```

The Dockerfile hasn't been built yet: the machine it was written on had no Docker. Render (Option A) doesn't use it.

## After it is online

- **Web app:** share the address. On Android, Chrome offers **Add to Home screen**. After one visit it works offline.
- **WhatsApp / Telegram through RapidPro:** follow "How to connect it to RapidPro" in `docs/RAPIDPRO.md`, using the address and `RAPIDPRO_TOKEN` from above.
- **Check it is healthy:** `…/healthz`. `yoma` should say `live`. If it says `sample`, Yoma couldn't be reached and the app is using its built-in examples.

## Privacy reminders for a real pilot

- Keep `DEMO_BROWSER_VOICE` off. It sends audio to Google.
- Set `PILOT_ACCESS_CODE` for a closed pilot.
- The servers keep no names, phone numbers or typed text. Plans and cases are stored only in `DATA_DIR` on that service.
- Pick a region close to Nigeria if the host offers one. Render's closest is Frankfurt. Azure has South Africa North and West Europe.

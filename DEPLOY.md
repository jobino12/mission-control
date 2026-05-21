# Deploying Mission Control

Step-by-step. Allow ~20 minutes total. Free on Vercel Hobby; ~$240/yr on Pro
if you want commercial-use peace of mind (see the FAQ at the bottom).

---

## 1. Push to GitHub (one time)

Already set up by Claude — your repo lives at the URL it shared with you. If
you ever need to push manually:

```bash
git push
```

## 2. Create a Vercel account

1. Go to **https://vercel.com/signup**.
2. Sign in with the same GitHub account that holds the Boreal Mission Control
   repo. This connects them automatically.

## 3. Import the project

1. On the Vercel dashboard, click **Add New → Project**.
2. Find `boreal-mission-control` in the list of repos → click **Import**.
3. Framework Preset will auto-detect as **Next.js**. Leave defaults.
4. **Do NOT click Deploy yet** — we need env vars first.

## 4. Add Vercel KV (the persistent database)

1. In your new project, go to **Storage** tab → **Browse Marketplace**.
2. Pick **Upstash → Marketplace KV** (or "Vercel KV" if shown — same thing).
3. Choose **Free** tier, region close to Montreal (e.g. `us-east-1`).
4. Click **Create**. The addon will inject `KV_REST_API_URL`,
   `KV_REST_API_TOKEN`, `KV_URL`, and `KV_REST_API_READ_ONLY_TOKEN` env vars
   into your project automatically.

## 5. Add the rest of your env vars

1. In your project, **Settings → Environment Variables**.
2. For each of these, click **Add New**. Paste the value from your local
   `.env.local` file. Apply to **Production**, **Preview**, and **Development**:

   - `ANTHROPIC_API_KEY`
   - `AFFINITY_API_KEY`
   - `NOTION_TOKEN`
   - `SLACK_BOT_TOKEN`
   - `SLACK_CHANNEL_IDS`

## 6. Enable password protection

1. **Settings → Deployment Protection**.
2. Toggle on **Vercel Authentication** *(SSO with your GitHub team)* OR
   **Password Protection** *(simpler — one shared password)*.
3. If password: pick something memorable, e.g. `boreal-mc-2026`. Save.

## 7. Deploy

1. Go to the **Deployments** tab → **Redeploy** the latest commit.
2. Wait ~2 minutes. You'll get a URL like
   `boreal-mission-control.vercel.app`.

## 8. Migrate your local data to KV (one time, after first deploy)

Your data lives in `data/*.json` on your laptop right now. After the first
successful deploy, run this once to copy it all into KV:

```bash
# Pull the production env vars (including KV creds) to your laptop
vercel env pull .env.production.local

# Run the migration
npx tsx scripts/migrate-to-kv.ts
```

You'll see a checkmark for each file uploaded. Future writes from the
deployed app go straight to KV.

## 9. Add a custom domain (optional)

1. **Settings → Domains → Add**.
2. Type `mc.boreal.vc` (or whatever you want).
3. Follow the DNS instructions Vercel shows you — usually adding a CNAME
   record in your registrar's DNS panel.

---

## Bookmarks

After deploy, replace any `localhost:3000` bookmarks with the Vercel URL:

- **My Day** → `https://<your-url>/my-day`
- **Operations pillar** → `https://<your-url>/pillars/operations`
- **Actions** → `https://<your-url>/actions`

Right-click any tab → **Pin tab** to keep it always-visible in your browser.
Or use Chrome's **Install Mission Control** option to put it in your dock.

---

## FAQ

**Q: What does it cost?**
Free on the Hobby plan for our usage levels. The catch: Hobby is technically
"personal, non-commercial." For peace of mind, upgrade to **Pro ($20/seat/month)**.

**Q: What features don't work on Vercel?**
Two — both rely on spawning the Claude CLI as a subprocess (which Vercel's
serverless functions don't allow):
- **Email triage** (`/api/email-actions`) — returns empty on prod; works locally.
- **Run Task on a priority** (`/api/priorities/run`) — returns 503 on prod.

The rest of the app (My Day, Actions, all 6 pillars with comments + drag, the
real Priorities widget, Pipeline, Portfolio, LP Management) works fully.

**Q: How do future updates get deployed?**
Every `git push` to the `main` branch triggers an auto-deploy. ~30 seconds
later your live URL has the changes.

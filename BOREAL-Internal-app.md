# Boreal Internal App — Build Guide

A guide for the Boreal team to build your own internal app, the same way Yan's
"Mission Control" works. **You don't need coding experience.** This guide is
written so you can follow it step by step, or hand it to an AI coding assistant
(see Section 2) and let it do the typing.

You were given two things:

1. **This guide** (`BOREAL-Internal-app.md`) — what to do and why.
2. **A starter app** (the `boreal-starter/` folder) — a real, working app you
   open, rebrand, and add to. You are **not** starting from a blank page.

---

## 1. What you're building

An *internal app* is a private website only your team uses. It's a set of
dashboards for looking at and acting on your data — deals, companies, tasks,
whatever you track.

Three words you'll see throughout this guide:

| Word | Plain meaning |
|------|---------------|
| **Panel** | One page in the app. It shows up as a clickable item in the left sidebar. |
| **Side panel** | A smaller panel that **slides in from the right** when you click a row, showing that row's details. |
| **Workflow** | A panel built around a **table of data** — the main thing you'll build over and over. The starter ships with one example workflow. |

The whole app is a sidebar on the left plus a content area on the right. Every
new feature is just another workflow added to the sidebar.

---

## 2. How to use this guide if you've never coded

The realistic way to build this without coding experience is to **let an AI
assistant write the code**, while you direct it. You make the decisions
(what data, what columns, what it should do); the AI types.

**Install these first (all free):**

1. **A code editor with a built-in AI** — install **[Cursor](https://cursor.com)**
   (recommended) or **[VS Code](https://code.visualstudio.com)**. This is the
   program you open the project folder in.
2. **Node.js** — download the "LTS" version from
   [nodejs.org](https://nodejs.org). This is the engine that runs the app on
   your computer. Install it and restart your editor.
3. *(Optional, powerful)* **[Claude Code](https://claude.com/claude-code)** — an
   AI assistant that lives in your terminal and can build and edit the whole
   project for you.

**Vocabulary you'll meet:**

- **Terminal** — a text window where you type commands. In Cursor/VS Code open
  it with the menu: `Terminal → New Terminal`.
- **Command** — a line of text you paste into the terminal and press Enter.
- **Repo / repository** — just the project folder and all its files.
- **Component** — a reusable piece of the interface (a button, a table, a card).
  The starter already includes a library of these.

**The golden rule:** when you want a change, describe it in plain English to
your AI assistant and point it at the relevant file from this guide. Example
prompt: *"In boreal-starter, add a new workflow called 'Companies' following the
same pattern as the example workflow. Columns: name, sector, headcount."*

---

## 3. Run the starter once

Before changing anything, see it work.

1. Open the `boreal-starter/` folder in Cursor or VS Code
   (`File → Open Folder`).
2. Open a terminal (`Terminal → New Terminal`).
3. Type this and press Enter (it downloads the building blocks — do it once):
   ```
   npm install
   ```
4. Then type this and press Enter (it starts the app):
   ```
   npm run dev
   ```
5. Open your browser to **http://localhost:3000**

You'll see the sidebar, a Home page, and an **Example Workflow** with a table.
Click a row — a side panel slides in from the right. That is the whole pattern
you'll be reusing.

To stop the app, click the terminal and press `Ctrl + C`. While `npm run dev`
is running, any file you save updates the browser instantly.

---

## 4. The stack, and why (plain English)

The app is built from a few well-known tools. You don't need to master them —
just know what each one is for.

| Tool | What it does |
|------|--------------|
| **Next.js** | The framework that turns a folder of files into a working website. Each page is a file. |
| **React** | The system for building the interface out of reusable components. |
| **TypeScript** | JavaScript with type-checking — it catches mistakes as you type. |
| **React Query** | Fetches data and keeps it fresh, so pages don't show stale info. |
| **Lucide** | A big set of clean icons (used in the sidebar). Browse at [lucide.dev](https://lucide.dev). |
| **Design tokens** | See below — this is the key idea for branding. |

### What are "design tokens"?

A **design token** is just a named value — a color, a spacing size, a font.
Instead of every file picking its own shade of blue, there is **one file**,
`lib/tokens.ts`, that lists every color, size, and font the app is allowed to
use. Every component reads from it.

The payoff: **to rebrand the entire app, you edit that one file.** Change the
brand color there and every button, link, and highlight updates at once. No
hunting through dozens of files.

---

## 5. Branding — what Boreal needs to provide

Before customizing, gather these. This is your first real task as a team.

| You provide | Where it goes |
|-------------|---------------|
| **App name** (e.g. "Boreal") | `src/app/layout.tsx` (browser tab) and `components/Sidebar.tsx` (top-left label) |
| **Primary brand color** (hex code, e.g. `#2563EB`) | `lib/tokens.ts` → `colors.primary.brand` |
| **Hover shade** (a slightly darker version) | `lib/tokens.ts` → `colors.primary.brandHover` |
| **Font** | `src/app/layout.tsx` (the `Red_Hat_Display` import) + `lib/tokens.ts` → `fontFamily` |
| **Logo / wordmark** | Replace the dot + text in `components/Sidebar.tsx` |
| **Favicon** (the tiny browser-tab icon) | Replace `public/favicon.svg` |

Every spot you need to change is marked in the code with a `CHANGE ME` comment,
so you (or your AI assistant) can find them by searching for `CHANGE ME`.

**Rebranding task for the team:**
1. Decide your brand color and pick a hex code ([a color picker](https://htmlcolors.com)).
2. Open `lib/tokens.ts`, change `colors.primary.brand` and `brandHover`.
3. Open `components/Sidebar.tsx`, change the word "Boreal" to your app name.
4. Save, look at the browser — the sidebar and buttons should be your color.

---

## 6. Anatomy of a workflow

Every workflow is the same four pieces. Learn this once and you can build any
number of them.

```
  1. SIDEBAR ENTRY        2. THE PAGE              3. THE DATA SOURCE
  components/Sidebar.tsx  src/app/<name>/page.tsx  src/app/api/<name>/route.ts
  adds it to the nav      the screen the user sees  returns the data as JSON
          │                       │                         │
          └───────────────────────┴─────────────────────────┘
                                  │
                        4. TABLE + SIDE PANEL
                        the table lists rows; clicking
                        a row opens the side panel
```

### How data flows (this is backend-agnostic)

The **page** never talks to a database directly. It asks the **API route** for
data, and the API route is the only place that touches your real backend:

```
  Browser page  ──asks──▶  API route  ──asks──▶  Your backend
  (page.tsx)               (route.ts)            (database, internal API,
        ▲                       │                 a spreadsheet, anything)
        └──────JSON data────────┘
```

Why this matters:
- **Secrets stay safe.** API keys and database passwords live in the API route
  (server-side). The browser never sees them.
- **You can plug in any backend later.** The starter's API route returns fake
  in-file data so it runs immediately. When you're ready, you change *only the
  API route* to fetch from your real database or internal API — the page
  doesn't change. Boreal can decide its backend later without redoing the UI.

---

## 7. Build your first workflow

This walkthrough mirrors the shipped example. To create a new workflow called,
say, **Companies**, do these four steps. (Best done by telling your AI
assistant: *"Create a new workflow 'Companies' by copying the example workflow
pattern."* — but here's exactly what happens.)

**Step 1 — Add it to the sidebar.** Open `components/Sidebar.tsx`. In the
`sections` array, add a line:
```ts
{ href: '/companies', label: 'Companies', icon: Building2 },
```
(and add `Building2` to the `lucide-react` import line at the top).

**Step 2 — Create the data source.** Create the file
`src/app/api/companies/route.ts`. Copy `src/app/api/example/route.ts` and change
the sample data to companies. This is where you'll later swap in your real
backend.

**Step 3 — Create the page.** Create the file `src/app/companies/page.tsx`. Copy
`src/app/example/page.tsx` and adjust the table columns and side-panel fields to
match your company data.

**Step 4 — Look at it.** With `npm run dev` running, go to
`http://localhost:3000/companies`. Done.

The shipped files `src/app/example/page.tsx` and `src/app/api/example/route.ts`
are heavily commented — read them once and the pattern is clear.

---

## 8. Adding more panels and side panels

- **A plain panel** (no table) — just create `src/app/<name>/page.tsx` with a
  `PageHeader` and some `Card`s, and add it to the sidebar. See
  `src/app/page.tsx` (the Home page) for the simplest possible example.
- **Grouped pages** — if a section gets big, the sidebar supports expandable
  folders (a "NavGroup"). There's a commented example in `components/Sidebar.tsx`.
- **Side panels** — use the `SidePanel` component (`components/ui/SidePanel.tsx`).
  Keep a piece of state for the selected row, pass it to the table's
  `onRowClick`, and open the panel when something is selected. The example
  workflow shows this exactly.
- **Pop-up dialogs** — for short confirmations or forms, use `Modal`
  (`components/ui/Modal.tsx`) instead of a side panel.

### The reusable building blocks (`components/ui/`)

You already have these — don't rebuild them:

| Component | Use it for |
|-----------|-----------|
| `PageHeader` | The title bar at the top of every page |
| `Card` | A white rounded container to group content |
| `Table` | A sortable data table |
| `SidePanel` | The slide-in detail panel |
| `Modal` | A centered pop-up dialog |
| `Button` | Buttons (`primary`, `secondary`, `ghost`, `danger`) |
| `Input` | Text fields |
| `Badge` | Small colored status labels |
| `Spinner` | A loading indicator |
| `Toast` | Brief notifications — call `useToast()` then `showToast('Saved!')` |
| `Text` | Consistent typography |

---

## 9. Rules to keep it clean

Follow these and the app stays consistent as it grows:

1. **One page = one folder** with a `page.tsx` inside, under `src/app/`.
2. **Interactive pages start with `'use client';`** as their first line (any
   page with clicks, typing, or data fetching). The example page shows this.
3. **Never write raw colors or sizes.** Always pull from `lib/tokens.ts`
   (`colors.primary.brand`, `spacing[4]`, etc.). This keeps rebranding to one file.
4. **The API route is the only place** that touches a database or holds secret
   keys. Pages just call the API route.
5. **Secrets go in `.env.local`**, never in normal code files. Copy
   `.env.local.example` to `.env.local` when you need them. `.env.local` is
   never shared or committed.
6. **Reuse the `components/ui/` blocks.** If you need something new, add it
   there once so every page can use it.

---

## 10. Getting-started checklist

Work through these in order. Each is a discrete task you can hand off.

- [ ] **1. Install tools** — Cursor (or VS Code) and Node.js (Section 2).
- [ ] **2. Run the starter** — `npm install`, then `npm run dev`, open
      `http://localhost:3000` (Section 3).
- [ ] **3. Click around** — open the Example Workflow, click a row, watch the
      side panel. Get a feel for the pattern.
- [ ] **4. Gather branding** — app name, brand color hex, font, logo, favicon
      (Section 5).
- [ ] **5. Rebrand** — apply the branding by editing the `CHANGE ME` spots.
- [ ] **6. Decide your first real workflow** — what's the first table your team
      actually needs? (deals, companies, tasks...)
- [ ] **7. Build it** — follow Section 7, or have your AI assistant build it
      from the example pattern.
- [ ] **8. Connect a real backend** — when ready, change the workflow's API
      route to fetch real data (Section 6). The page stays the same.
- [ ] **9. Deploy** — put it online so the team can use it (Section 11).

---

## 11. Deploying (putting it online)

While developing, the app only runs on your own computer. To share it:

1. Create a free account at [vercel.com](https://vercel.com) — Vercel is made by
   the same team as Next.js and hosts this kind of app with no setup.
2. Put your project on [GitHub](https://github.com) (Cursor and Claude Code can
   do this for you — ask: *"push this project to a new private GitHub repo"*).
3. In Vercel, click **Add New → Project**, pick your GitHub repo, click
   **Deploy**. You get a live URL in a couple of minutes.
4. Any later change you push to GitHub redeploys automatically.

If you add secrets (`.env.local`), re-enter those same values in Vercel under
**Project Settings → Environment Variables** (the `.env.local` file itself is
never uploaded).

> **Access control:** the starter has no login screen — anyone with the URL can
> view it. For an internal tool, the simplest fix is Vercel's built-in
> password/SSO protection (Project Settings → Deployment Protection). A proper
> login page can be added later; ask your AI assistant when you need it.

---

## 12. Quick reference — where everything lives

```
boreal-starter/
├── lib/tokens.ts                  ← colors, spacing, fonts (rebrand here)
├── components/
│   ├── Sidebar.tsx                ← the left nav — add pages here
│   ├── Providers.tsx              ← app-wide setup (rarely touched)
│   └── ui/                        ← reusable building blocks
│       ├── PageHeader, Card, Table, Badge, Button, Input,
│       ├── Modal, Spinner, Toast, Text
│       └── SidePanel.tsx          ← the slide-in side panel
├── src/app/
│   ├── layout.tsx                 ← the shell (sidebar + content), app name, font
│   ├── globals.css                ← global styles + animations
│   ├── page.tsx                   ← the Home page ("/")
│   ├── example/page.tsx           ← the sample workflow — copy this
│   └── api/example/route.ts       ← the sample workflow's data source — copy this
├── public/favicon.svg             ← browser-tab icon
└── package.json                   ← the project's tool list
```

When in doubt: open the **example workflow** files, read the comments, and copy
the pattern. That's how the whole app is meant to grow.

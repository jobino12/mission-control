# Boreal Internal App — Starter

A working internal-dashboard starter. Sidebar navigation, a reusable UI
component library, and one sample "workflow" (a data table with a slide-in
side panel). Built with Next.js + React + TypeScript.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000

The sample workflow is at http://localhost:3000/example — it works with no
database or API keys (it uses fake in-file data).

## Where things live

```
boreal-starter/
├── lib/tokens.ts            ← colors, spacing, fonts (edit this to rebrand)
├── components/
│   ├── Sidebar.tsx          ← the left navigation (add pages here)
│   ├── Providers.tsx        ← app-wide data + toast setup
│   └── ui/                  ← reusable building blocks (Button, Card, Table, SidePanel...)
├── src/app/
│   ├── layout.tsx           ← the page shell (sidebar + content area)
│   ├── globals.css          ← global styles + animations
│   ├── page.tsx             ← the home page
│   ├── example/page.tsx     ← the sample workflow (copy this to make new ones)
│   └── api/example/route.ts ← the sample workflow's data source
└── public/favicon.svg       ← browser tab icon
```

## Next steps

Read `../BOREAL-Internal-app.md` — the full guide. It explains how to rebrand,
how to add your own workflows, and how to deploy.

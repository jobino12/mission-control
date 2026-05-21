import { NextResponse, NextRequest } from 'next/server';
import { readJson, writeJson } from '@/lib/store';

export type FundTaskStatus = 'not_started' | 'in_progress' | 'completed';

export type FundTaskData = {
  id: string;
  period: string | null;      // e.g. "Q2 2026"
  folderUrl: string | null;   // link to Drive / Notion / Box folder
  notes: string | null;
  status: FundTaskStatus;
  lastRun: string | null;     // ISO — set when "Run Report" is triggered (future)
  updatedAt: string;
};

type Store = { items: FundTaskData[] };
const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('fund-tasks', EMPTY);
}

async function writeStore(data: Store): Promise<void> {
  await writeJson('fund-tasks', data);
}

// GET /api/fund-tasks  → all task data
export async function GET() {
  const store = await readStore();
  return NextResponse.json({ tasks: store.items });
}

// PATCH /api/fund-tasks?id=xxx  → upsert task data
export async function PATCH(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const updates = await req.json();
  const store = await readStore();

  const existing = store.items.find((t) => t.id === id);
  const now = new Date().toISOString();

  if (existing) {
    Object.assign(existing, updates, { id, updatedAt: now });
  } else {
    store.items.push({
      id,
      period: null,
      folderUrl: null,
      notes: null,
      status: 'not_started',
      lastRun: null,
      ...updates,
      updatedAt: now,
    });
  }

  await writeStore(store);
  const saved = store.items.find((t) => t.id === id)!;
  return NextResponse.json({ task: saved });
}

import { NextResponse, NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { readJson, writeJson } from '@/lib/store';

export type NoteEntry = {
  id: string;
  text: string;
  author: string;
  createdAt: string;
};

export type DealNotesRecord = {
  dealId: string;
  docUrl: string | null;
  entries: NoteEntry[];
  updatedAt: string;
};

type Store = { items: DealNotesRecord[] };
const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('deal-notes', EMPTY);
}

async function writeStore(data: Store): Promise<void> {
  await writeJson('deal-notes', data);
}

function getOrCreate(store: Store, dealId: string): DealNotesRecord {
  let record = store.items.find((r) => r.dealId === dealId);
  if (!record) {
    record = { dealId, docUrl: null, entries: [], updatedAt: new Date().toISOString() };
    store.items.push(record);
  }
  return record;
}

// GET /api/deal-notes?dealId=xxx
export async function GET(req: NextRequest) {
  const dealId = req.nextUrl.searchParams.get('dealId');
  if (!dealId) return NextResponse.json({ error: 'dealId required' }, { status: 400 });
  const store = await readStore();
  const record = store.items.find((r) => r.dealId === dealId) ?? null;
  return NextResponse.json({ notes: record });
}

// PATCH /api/deal-notes?dealId=xxx   body: { docUrl: string | null }
export async function PATCH(req: NextRequest) {
  const dealId = req.nextUrl.searchParams.get('dealId');
  if (!dealId) return NextResponse.json({ error: 'dealId required' }, { status: 400 });
  const body = await req.json();
  const store = await readStore();
  const record = getOrCreate(store, dealId);
  if ('docUrl' in body) record.docUrl = body.docUrl ?? null;
  record.updatedAt = new Date().toISOString();
  await writeStore(store);
  return NextResponse.json({ notes: record });
}

// POST /api/deal-notes?dealId=xxx   body: { text: string, author: string }
export async function POST(req: NextRequest) {
  const dealId = req.nextUrl.searchParams.get('dealId');
  if (!dealId) return NextResponse.json({ error: 'dealId required' }, { status: 400 });
  const body = await req.json();
  if (!body.text?.trim()) return NextResponse.json({ error: 'text required' }, { status: 400 });
  const store = await readStore();
  const record = getOrCreate(store, dealId);
  const entry: NoteEntry = {
    id: `note-${randomUUID()}`,
    text: body.text.trim(),
    author: body.author ?? 'Sam',
    createdAt: new Date().toISOString(),
  };
  record.entries.unshift(entry);
  record.updatedAt = new Date().toISOString();
  await writeStore(store);
  return NextResponse.json({ entry }, { status: 201 });
}

// DELETE /api/deal-notes?dealId=xxx&entryId=yyy
export async function DELETE(req: NextRequest) {
  const dealId = req.nextUrl.searchParams.get('dealId');
  const entryId = req.nextUrl.searchParams.get('entryId');
  if (!dealId || !entryId) return NextResponse.json({ error: 'dealId and entryId required' }, { status: 400 });
  const store = await readStore();
  const record = store.items.find((r) => r.dealId === dealId);
  if (record) {
    record.entries = record.entries.filter((e) => e.id !== entryId);
    record.updatedAt = new Date().toISOString();
    await writeStore(store);
  }
  return NextResponse.json({ ok: true });
}

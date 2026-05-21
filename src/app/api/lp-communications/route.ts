import { NextResponse, NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { readJson, writeJson } from '@/lib/store';

export type CommType = 'email' | 'call' | 'meeting' | 'note';

export type Communication = {
  id: string;
  lpId: string;
  type: CommType;
  subject: string | null;
  body: string;
  sentBy: string;    // team member name
  sentAt: string;    // ISO timestamp
  createdAt: string;
};

type Store = { items: Communication[] };
const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('lp-communications', EMPTY);
}
async function writeStore(data: Store): Promise<void> {
  await writeJson('lp-communications', data);
}

// GET /api/lp-communications?lpId=xxx
export async function GET(req: NextRequest) {
  const lpId = req.nextUrl.searchParams.get('lpId');
  const store = await readStore();
  const items = lpId
    ? store.items.filter((c) => c.lpId === lpId)
    : store.items;
  // Most recent first
  items.sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
  return NextResponse.json({ communications: items });
}

// POST /api/lp-communications
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { lpId, type, subject, message, sentBy, sentAt } = body;
  if (!lpId || !message?.trim()) {
    return NextResponse.json({ error: 'lpId and message are required' }, { status: 400 });
  }
  const store = await readStore();
  const comm: Communication = {
    id: `comm-${randomUUID()}`,
    lpId,
    type: type ?? 'note',
    subject: subject ?? null,
    body: message.trim(),
    sentBy: sentBy ?? 'Sam',
    sentAt: sentAt ?? new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  store.items.unshift(comm);
  await writeStore(store);
  return NextResponse.json({ communication: comm }, { status: 201 });
}

// DELETE /api/lp-communications?id=xxx
export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  const store = await readStore();
  store.items = store.items.filter((c) => c.id !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}

import { NextResponse, NextRequest } from 'next/server';
import type { LP } from '@/app/api/lps/route';
import { readJson, writeJson } from '@/lib/store';

type Store = { items: LP[] };
const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('lps', EMPTY);
}
async function writeStore(data: Store): Promise<void> {
  await writeJson('lps', data);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const updates = await req.json();
  const store = await readStore();
  const idx = store.items.findIndex((lp) => lp.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  store.items[idx] = { ...store.items[idx], ...updates, id, updatedAt: new Date().toISOString() };
  await writeStore(store);
  return NextResponse.json({ lp: store.items[idx] });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const store = await readStore();
  store.items = store.items.filter((lp) => lp.id !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}

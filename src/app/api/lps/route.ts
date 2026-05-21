import { NextResponse, NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { readJson, writeJson } from '@/lib/store';

export type LP = {
  id: string;
  name: string;            // entity name (e.g. "ABC Family Office")
  contactName: string;     // primary contact person
  email: string;
  fund: string;            // 'BVII' | 'BVI' | 'BVE' | 'Multiple'
  commitment: number | null; // in USD
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

type Store = { items: LP[] };
const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('lps', EMPTY);
}
async function writeStore(data: Store): Promise<void> {
  await writeJson('lps', data);
}

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ lps: store.items });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, contactName, email, fund, commitment, notes } = body;
  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json({ error: 'name and email are required' }, { status: 400 });
  }
  const store = await readStore();
  const now = new Date().toISOString();
  const lp: LP = {
    id: `lp-${randomUUID()}`,
    name: name.trim(),
    contactName: (contactName ?? '').trim(),
    email: email.trim(),
    fund: fund ?? '',
    commitment: typeof commitment === 'number' ? commitment : null,
    notes: notes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  store.items.push(lp);
  await writeStore(store);
  return NextResponse.json({ lp }, { status: 201 });
}

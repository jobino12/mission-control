import { NextResponse, NextRequest } from 'next/server';
import { readJson, writeJson } from '@/lib/store';

export type DealOverride = {
  dealId: string;
  ownerTeamId: string | null;
  updatedAt: string;
};

type Store = { items: DealOverride[] };

const EMPTY: Store = { items: [] };

async function readStore(): Promise<Store> {
  return readJson<Store>('deal-overrides', EMPTY);
}

async function writeStore(data: Store): Promise<void> {
  await writeJson('deal-overrides', data);
}

// GET /api/deal-overrides → { overrides: DealOverride[] }
export async function GET() {
  const store = await readStore();
  return NextResponse.json({ overrides: store.items });
}

// PATCH /api/deal-overrides?dealId=xxx   body: { ownerTeamId: string | null }
export async function PATCH(req: NextRequest) {
  const dealId = req.nextUrl.searchParams.get('dealId');
  if (!dealId) return NextResponse.json({ error: 'dealId required' }, { status: 400 });
  const body = await req.json();
  const store = await readStore();
  const existing = store.items.find((o) => o.dealId === dealId);
  const now = new Date().toISOString();
  if (existing) {
    existing.ownerTeamId = body.ownerTeamId ?? null;
    existing.updatedAt = now;
  } else {
    store.items.push({ dealId, ownerTeamId: body.ownerTeamId ?? null, updatedAt: now });
  }
  await writeStore(store);
  return NextResponse.json({ ok: true });
}

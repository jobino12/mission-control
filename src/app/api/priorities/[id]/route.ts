import { NextResponse, NextRequest } from 'next/server';
import type { CompletedSnapshot, PriorityLevel, ActionPillar } from '@/app/api/priorities/route';
import { markCompletedInBoth, unmarkCompletedInBoth } from '@/lib/completions';
import { readJson, writeJson } from '@/lib/store';

type StoredData = {
  manualItems: Array<{ id: string; text: string; createdAt: string; owner?: string | null; priorityLevel?: PriorityLevel | null; dueDate?: string | null; pillar?: ActionPillar | null }>;
  completedIds: string[];
  completedSnapshots: CompletedSnapshot[];
  itemMetadata: Record<string, { owner?: string | null; priorityLevel?: PriorityLevel | null; dueDate?: string | null; pillar?: ActionPillar | null }>;
};

const EMPTY_STORE: StoredData = { manualItems: [], completedIds: [], completedSnapshots: [], itemMetadata: {} };

async function readStore(): Promise<StoredData> {
  const s = await readJson<Partial<StoredData>>('priorities', EMPTY_STORE);
  return {
    manualItems: s.manualItems ?? [],
    completedIds: s.completedIds ?? [],
    completedSnapshots: s.completedSnapshots ?? [],
    itemMetadata: s.itemMetadata ?? {},
  };
}
async function writeStore(data: StoredData): Promise<void> {
  await writeJson('priorities', data);
}

// PATCH /api/priorities/[id]
// Body shapes:
//   { action: 'complete', snapshot: CompletedSnapshot }  → mark done, store snapshot
//   { action: 'uncomplete' }                             → undo completion
//   { owner: string | null }                             → set owner
//   { priorityLevel: 'A'|'B'|'C'|null }                 → set priority level
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const store = await readStore();

  // Complete
  if (body.action === 'complete') {
    if (!store.completedIds.includes(id)) store.completedIds.push(id);
    if (body.snapshot) {
      store.completedSnapshots = store.completedSnapshots.filter((s) => s.id !== id);
      store.completedSnapshots.unshift(body.snapshot as CompletedSnapshot);
    }
    await writeStore(store);
    await markCompletedInBoth(id); // mirror to actions store
    return NextResponse.json({ ok: true });
  }

  // Uncomplete
  if (body.action === 'uncomplete') {
    store.completedIds = store.completedIds.filter((c) => c !== id);
    store.completedSnapshots = store.completedSnapshots.filter((s) => s.id !== id);
    await writeStore(store);
    await unmarkCompletedInBoth(id); // mirror to actions store
    return NextResponse.json({ ok: true });
  }

  // Update metadata (owner / priorityLevel / dueDate / pillar)
  if ('owner' in body || 'priorityLevel' in body || 'dueDate' in body || 'pillar' in body) {
    const meta = store.itemMetadata[id] ?? {};
    if ('owner' in body) meta.owner = body.owner;
    if ('priorityLevel' in body) meta.priorityLevel = body.priorityLevel;
    if ('dueDate' in body) meta.dueDate = body.dueDate;
    if ('pillar' in body) meta.pillar = body.pillar;
    store.itemMetadata[id] = meta;
    // Also update manualItems directly if it's a manual item
    const manual = store.manualItems.find((m) => m.id === id);
    if (manual) {
      if ('owner' in body) manual.owner = body.owner;
      if ('priorityLevel' in body) manual.priorityLevel = body.priorityLevel;
      if ('dueDate' in body) manual.dueDate = body.dueDate;
      if ('pillar' in body) manual.pillar = body.pillar;
    }
    await writeStore(store);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unrecognised action' }, { status: 400 });
}

// DELETE /api/priorities/[id] — remove manual item
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id.startsWith('m-')) {
    return NextResponse.json({ error: 'Can only delete manual items' }, { status: 400 });
  }
  const store = await readStore();
  store.manualItems = store.manualItems.filter((item) => item.id !== id);
  store.completedIds = store.completedIds.filter((c) => c !== id);
  store.completedSnapshots = store.completedSnapshots.filter((s) => s.id !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}

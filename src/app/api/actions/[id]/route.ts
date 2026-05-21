import { NextResponse, NextRequest } from 'next/server';
import { writeStore } from '@/app/api/actions/route';
import type { TaskStatus } from '@/app/api/actions/route';
import { markCompletedInBoth, unmarkCompletedInBoth } from '@/lib/completions';
import { readJson } from '@/lib/store';
import type { ActionPillar } from '@/lib/actionExtraction';

type StoredData = {
  doneIds: string[];
  manualItems: Array<{ id: string; text: string; pillar: ActionPillar; owner: string | null; dueDate: string | null; createdAt: string }>;
  statusByTaskId: Record<string, TaskStatus>;
};

const EMPTY_STORE: StoredData = { doneIds: [], manualItems: [], statusByTaskId: {} };

async function readStore(): Promise<StoredData> {
  const s = await readJson<Partial<StoredData>>('action-items', EMPTY_STORE);
  return {
    doneIds: s.doneIds ?? [],
    manualItems: s.manualItems ?? [],
    statusByTaskId: s.statusByTaskId ?? {},
  };
}

const VALID_STATUSES: TaskStatus[] = ['open', 'in_progress', 'blocked', 'done'];

// PATCH /api/actions/[id]
// Body: { done: boolean }                          → toggle done (legacy)
//       { status: 'open'|'in_progress'|'blocked'|'done' } → set status
//       { owner: string | null }                   → set owner
//       { dueDate: string | null }                 → set due date
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const store = await readStore();
  const doneSet = new Set(store.doneIds);

  if ('done' in body) {
    if (body.done) {
      doneSet.add(id);
      await markCompletedInBoth(id);
      store.statusByTaskId[id] = 'done';
    } else {
      doneSet.delete(id);
      await unmarkCompletedInBoth(id);
      // Reverting from done — default back to open unless explicitly set elsewhere.
      store.statusByTaskId[id] = 'open';
    }
    store.doneIds = [...doneSet];
  }

  if ('status' in body) {
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'invalid status' }, { status: 400 });
    }
    const status = body.status as TaskStatus;
    store.statusByTaskId[id] = status;
    if (status === 'done') {
      doneSet.add(id);
      await markCompletedInBoth(id);
    } else if (doneSet.has(id)) {
      // Was done, now reverted to a non-done status — un-complete.
      doneSet.delete(id);
      await unmarkCompletedInBoth(id);
    }
    store.doneIds = [...doneSet];
  }

  if ('owner' in body) {
    const manual = store.manualItems.find((m) => m.id === id);
    if (manual) manual.owner = body.owner;
  }

  if ('dueDate' in body) {
    const manual = store.manualItems.find((m) => m.id === id);
    if (manual) manual.dueDate = body.dueDate;
  }

  await writeStore(store);
  return NextResponse.json({ ok: true });
}

// DELETE /api/actions/[id] — manual items only
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id.startsWith('m-')) {
    return NextResponse.json({ error: 'Can only delete manual items' }, { status: 400 });
  }
  const store = await readStore();
  store.manualItems = store.manualItems.filter((m) => m.id !== id);
  store.doneIds = store.doneIds.filter((d) => d !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}

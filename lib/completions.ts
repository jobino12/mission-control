/**
 * Shared completion store helpers.
 *
 * The Home tab (Priorities widget → /api/priorities) and the Actions page
 * (→ /api/actions) historically wrote completions to separate JSON files,
 * which meant marking an item done on one tab did not propagate to the other.
 *
 * These helpers read the UNION of both completion lists and provide a single
 * write path that updates BOTH files so the two views stay in sync.
 */

import { readJson, writeJson } from '@/lib/store';

const PRIORITIES_KEY = 'priorities';
const ACTIONS_KEY    = 'action-items';

/** Union of completion IDs from both stores. */
export async function readAllCompletedIds(): Promise<Set<string>> {
  const set = new Set<string>();
  const p = await readJson<{ completedIds?: string[] }>(PRIORITIES_KEY, {});
  const a = await readJson<{ doneIds?: string[] }>(ACTIONS_KEY, {});
  for (const id of p.completedIds ?? []) set.add(id);
  for (const id of a.doneIds ?? []) set.add(id);
  return set;
}

/** Mark an id as completed in BOTH stores. Idempotent. */
export async function markCompletedInBoth(id: string): Promise<void> {
  // Priorities store
  const p = await readJson<{ completedIds?: string[]; manualItems?: unknown[]; completedSnapshots?: unknown[]; itemMetadata?: object }>(PRIORITIES_KEY, {});
  const pIds = new Set(p.completedIds ?? []);
  if (!pIds.has(id)) {
    pIds.add(id);
    await writeJson(PRIORITIES_KEY, {
      manualItems: p.manualItems ?? [],
      completedIds: [...pIds],
      completedSnapshots: p.completedSnapshots ?? [],
      itemMetadata: p.itemMetadata ?? {},
    });
  }

  // Actions store
  const a = await readJson<{ doneIds?: string[]; manualItems?: unknown[]; statusByTaskId?: object }>(ACTIONS_KEY, {});
  const aIds = new Set(a.doneIds ?? []);
  if (!aIds.has(id)) {
    aIds.add(id);
    await writeJson(ACTIONS_KEY, {
      doneIds: [...aIds],
      manualItems: a.manualItems ?? [],
      statusByTaskId: a.statusByTaskId ?? {},
    });
  }
}

/** Remove an id from completion in BOTH stores. Idempotent. */
export async function unmarkCompletedInBoth(id: string): Promise<void> {
  const p = await readJson<{ completedIds?: string[]; manualItems?: unknown[]; completedSnapshots?: { id: string }[]; itemMetadata?: object }>(PRIORITIES_KEY, {});
  if ((p.completedIds ?? []).includes(id)) {
    await writeJson(PRIORITIES_KEY, {
      manualItems: p.manualItems ?? [],
      completedIds: (p.completedIds ?? []).filter((c) => c !== id),
      completedSnapshots: (p.completedSnapshots ?? []).filter((s) => s.id !== id),
      itemMetadata: p.itemMetadata ?? {},
    });
  }

  const a = await readJson<{ doneIds?: string[]; manualItems?: unknown[]; statusByTaskId?: object }>(ACTIONS_KEY, {});
  if ((a.doneIds ?? []).includes(id)) {
    await writeJson(ACTIONS_KEY, {
      doneIds: (a.doneIds ?? []).filter((d) => d !== id),
      manualItems: a.manualItems ?? [],
      statusByTaskId: a.statusByTaskId ?? {},
    });
  }
}

import { NextResponse, NextRequest } from 'next/server';
import { fetchRecentNotes } from '@/lib/affinity';
import {
  readCallActionsCache,
  isCallActionsCacheFresh,
  generateCallActions,
  callActionsToPriorities,
} from '@/lib/callActions';
import { randomUUID } from 'crypto';
import { readAllCompletedIds } from '@/lib/completions';
import { readJson, writeJson } from '@/lib/store';
import type { ActionPillar } from '@/lib/actionExtraction';

// ─── Storage ──────────────────────────────────────────────────────────────────

export type PriorityLevel = 'A' | 'B' | 'C';
export type { ActionPillar };

type ItemMetadata = {
  owner?: string | null;
  priorityLevel?: PriorityLevel | null;
  dueDate?: string | null;
  pillar?: ActionPillar | null;
};

type ManualItem = {
  id: string;
  text: string;
  createdAt: string;
  owner?: string | null;
  priorityLevel?: PriorityLevel | null;
  dueDate?: string | null;
  pillar?: ActionPillar | null;
};

export type CompletedSnapshot = {
  id: string;
  text: string;
  company: string | null;
  companyPage: 'pipeline' | 'portfolio' | 'basecamp' | null;
  source: 'suggested' | 'manual';
  tag: string | null;
  owner: string | null;
  priorityLevel: PriorityLevel | null;
  pillar: ActionPillar | null;
  completedAt: string;
};

type StoredData = {
  manualItems: ManualItem[];
  completedIds: string[];
  completedSnapshots: CompletedSnapshot[];
  itemMetadata: Record<string, ItemMetadata>;
};

const EMPTY_STORE: StoredData = { manualItems: [], completedIds: [], completedSnapshots: [], itemMetadata: {} };

async function readStore(): Promise<StoredData> {
  const stored = await readJson<Partial<StoredData>>('priorities', EMPTY_STORE);
  return {
    manualItems: stored.manualItems ?? [],
    completedIds: stored.completedIds ?? [],
    completedSnapshots: stored.completedSnapshots ?? [],
    itemMetadata: stored.itemMetadata ?? {},
  };
}

export async function writeStore(data: StoredData): Promise<void> {
  await writeJson('priorities', data);
}

// ─── Public type ──────────────────────────────────────────────────────────────

export type Priority = {
  id: string;
  text: string;
  company: string | null;
  companyPage: 'pipeline' | 'portfolio' | 'basecamp' | null;
  source: 'suggested' | 'manual' | 'email';
  tag: string | null;
  done: boolean;
  owner: string | null;
  priorityLevel: PriorityLevel | null;
  dueDate: string | null;
  pillar: ActionPillar | null;
  createdAt: string | null;
  emailMeta?: {
    from: string;
    fromName: string;
    category: 'action_required' | 'fyi';
    reason: string;
    snippet: string;
  };
};

// (suggested items are now built from call notes — see callActionsToPriorities in lib/callActions.ts)

// ─── GET /api/priorities ──────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const view = req.nextUrl.searchParams.get('view');
  const store = await readStore();

  // Completed view
  if (view === 'completed') {
    return NextResponse.json({ completed: store.completedSnapshots });
  }

  // Active view — build suggested items from call notes cache
  const affinityKey = process.env.AFFINITY_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  // Union of completions from both stores so Home + Actions stay in sync.
  const completedSet = await readAllCompletedIds();
  for (const id of store.completedIds) completedSet.add(id);
  let suggested: Priority[] = [];

  try {
    let cache = await readCallActionsCache();

    if (!cache || !isCallActionsCacheFresh(cache)) {
      // Stale or missing — regenerate if we have both API keys
      if (affinityKey && anthropicKey) {
        if (cache) {
          // Serve stale immediately (caller gets it below), refresh in background
          void (async () => {
            try {
              const notes = await fetchRecentNotes(affinityKey, 60);
              if (notes.length > 0) await generateCallActions(notes, anthropicKey);
            } catch (err) {
              console.error('[priorities] background refresh failed:', err);
            }
          })();
        } else {
          // No cache at all — wait for first generation
          const notes = await fetchRecentNotes(affinityKey, 60);
          if (notes.length > 0) {
            cache = { generatedAt: new Date().toISOString(), latestNoteId: null, actions: await generateCallActions(notes, anthropicKey) };
          }
        }
      }
    }

    if (cache) {
      suggested = callActionsToPriorities(cache.actions, completedSet, store.itemMetadata);
    }
  } catch (err) {
    console.error('[priorities] call notes fetch failed:', err);
  }

  const manual: Priority[] = store.manualItems
    .filter((item) => !completedSet.has(item.id))
    .map((item) => {
      const meta = store.itemMetadata[item.id] ?? {};
      return {
        id: item.id,
        text: item.text,
        company: null,
        companyPage: null,
        source: 'manual' as const,
        tag: null,
        done: false,
        owner: meta.owner !== undefined ? meta.owner : (item.owner ?? null),
        priorityLevel: meta.priorityLevel !== undefined ? meta.priorityLevel : (item.priorityLevel ?? null),
        dueDate: meta.dueDate !== undefined ? meta.dueDate : (item.dueDate ?? null),
        pillar: meta.pillar !== undefined ? meta.pillar : (item.pillar ?? null),
        createdAt: item.createdAt,
      };
    });

  return NextResponse.json({ priorities: [...manual, ...suggested] });
}

// ─── POST /api/priorities — add manual item ───────────────────────────────────

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { text, owner, priorityLevel, dueDate, pillar } = body;
  if (!text?.trim()) {
    return NextResponse.json({ error: 'text is required' }, { status: 400 });
  }

  const store = await readStore();
  const item: ManualItem = {
    id: `m-${randomUUID()}`,
    text: text.trim(),
    createdAt: new Date().toISOString(),
    owner: owner ?? null,
    priorityLevel: priorityLevel ?? null,
    dueDate: dueDate ?? null,
    pillar: pillar ?? null,
  };
  store.manualItems.unshift(item);
  await writeStore(store);

  return NextResponse.json({
    priority: {
      id: item.id,
      text: item.text,
      company: null,
      companyPage: null,
      source: 'manual',
      tag: null,
      done: false,
      owner: item.owner ?? null,
      priorityLevel: item.priorityLevel ?? null,
      dueDate: item.dueDate ?? null,
      pillar: item.pillar ?? null,
      createdAt: item.createdAt,
    } satisfies Priority,
  });
}

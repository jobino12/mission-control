import { NextResponse, NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { readActionsCache } from '@/lib/actionExtraction';
import type { ActionPillar, ActionSource } from '@/lib/actionExtraction';
import { readCallActionsCache } from '@/lib/callActions';
import { readAllCompletedIds } from '@/lib/completions';
import { readJson, writeJson } from '@/lib/store';
import type { EmailActionsResponse } from '@/app/api/email-actions/route';

// ─── Storage ──────────────────────────────────────────────────────────────────

export type TaskStatus = 'open' | 'in_progress' | 'blocked' | 'done';

type ManualItem = {
  id: string;
  text: string;
  pillar: ActionPillar;
  owner: string | null;
  dueDate: string | null;
  createdAt: string;
};

type StoredData = {
  doneIds: string[];
  manualItems: ManualItem[];
  /**
   * Status for any task (manual or extracted) keyed by task id.
   * Resolution: if id in doneIds → 'done'; else this map; else 'open'.
   */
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

export async function writeStore(data: StoredData): Promise<void> {
  await writeJson('action-items', data);
}

/**
 * Resolve a task's status from the store.
 * Done state wins (so existing /actions + /my-day done-toggles stay authoritative).
 */
export function resolveStatus(
  id: string,
  doneSet: Set<string>,
  statusByTaskId: Record<string, TaskStatus>,
): TaskStatus {
  if (doneSet.has(id)) return 'done';
  return statusByTaskId[id] ?? 'open';
}

// ─── Public type ──────────────────────────────────────────────────────────────

export type ActionItem = {
  id: string;
  text: string;
  pillar: ActionPillar;
  owner: string | null;
  source: ActionSource | 'manual';
  sourceTitle: string | null;
  sourceDate: string;
  dueDate: string | null;
  done: boolean;
  status: TaskStatus;
  tag: string | null;
};

// ─── GET /api/actions ─────────────────────────────────────────────────────────

// Email-actions cache lives in the same store under its own key.
async function readEmailActionsCache(): Promise<EmailActionsResponse | null> {
  return readJson<EmailActionsResponse | null>('email-actions', null);
}

export async function GET() {
  const store = await readStore();
  // Union of completions from both stores so Home + Actions stay in sync.
  const doneSet = await readAllCompletedIds();
  for (const id of store.doneIds) doneSet.add(id);

  // ── Source 1: Notion/Slack extraction (existing pipeline) ─────────────────
  const cache = await readActionsCache();
  const fromExtraction: ActionItem[] = (cache?.actions ?? []).map((a) => ({
    id: a.id,
    text: a.text,
    pillar: a.pillar,
    owner: a.owner,
    source: a.source,
    sourceTitle: a.sourceTitle,
    sourceDate: a.sourceDate,
    dueDate: a.dueDate,
    done: doneSet.has(a.id),
    status: resolveStatus(a.id, doneSet, store.statusByTaskId),
    tag: null,
  }));

  // ── Source 2: Affinity call notes ─────────────────────────────────────────
  // Every CallAction with a pillar gets surfaced as an ActionItem so the
  // Actions page shows the same items as the home Priorities widget.
  const callCache = await readCallActionsCache();
  const fromCallNotes: ActionItem[] = (callCache?.actions ?? [])
    .filter((a) => a.pillar !== null)
    .map((a) => ({
      id: a.id,
      text: a.text,
      pillar: a.pillar as ActionPillar,
      owner: a.owner,
      source: 'affinity' as const,
      sourceTitle: a.company ?? 'Call note',
      sourceDate: a.noteDate,
      dueDate: null,
      done: doneSet.has(a.id),
      status: resolveStatus(a.id, doneSet, store.statusByTaskId),
      tag: a.tag,
    }));

  // ── Source 3: Email triage (Outlook MCP) ──────────────────────────────────
  // Each email needing action becomes an ActionItem under the Engage pillar by
  // default. Email triage isn't classified by deal pillar at extraction time,
  // so we put inbound responses into Engage (external relationship work).
  const emailCache = await readEmailActionsCache();
  const fromEmail: ActionItem[] = (emailCache?.items ?? [])
    .filter((e) => e.category === 'action_required')
    .map((e) => ({
      id: e.id,
      text: e.reason || `Reply to ${e.fromName}: ${e.subject}`,
      pillar: 'engage' as ActionPillar,
      owner: e.ownerId || null,
      source: 'email' as const,
      sourceTitle: `${e.fromName} — ${e.subject}`,
      sourceDate: e.received.slice(0, 10),
      dueDate: null,
      done: doneSet.has(e.id),
      status: resolveStatus(e.id, doneSet, store.statusByTaskId),
      tag: 'Engage',
    }));

  // ── Manual items ─────────────────────────────────────────────────────────
  const manual: ActionItem[] = store.manualItems.map((m) => ({
    id: m.id,
    text: m.text,
    pillar: m.pillar,
    owner: m.owner,
    source: 'manual' as const,
    sourceTitle: null,
    sourceDate: m.createdAt.slice(0, 10),
    dueDate: m.dueDate,
    done: doneSet.has(m.id),
    status: resolveStatus(m.id, doneSet, store.statusByTaskId),
    tag: null,
  }));

  // Most-recent first within each source, manual at the very top.
  return NextResponse.json({
    items: [...manual, ...fromEmail, ...fromCallNotes, ...fromExtraction],
    syncedAt: cache?.generatedAt ?? callCache?.generatedAt ?? null,
  });
}

// ─── POST /api/actions — add manual item ──────────────────────────────────────

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { text, pillar, owner, dueDate } = body;

  if (!text?.trim()) return NextResponse.json({ error: 'text is required' }, { status: 400 });
  if (!['discover', 'engage', 'commit', 'accelerate', 'fundraising', 'operations'].includes(pillar)) {
    return NextResponse.json({ error: 'invalid pillar' }, { status: 400 });
  }

  const store = await readStore();
  const item: ManualItem = {
    id: `m-${randomUUID()}`,
    text: text.trim(),
    pillar,
    owner: owner ?? null,
    dueDate: dueDate ?? null,
    createdAt: new Date().toISOString(),
  };
  store.manualItems.unshift(item);
  await writeStore(store);

  return NextResponse.json({
    item: { ...item, source: 'manual', sourceTitle: null, sourceDate: item.createdAt.slice(0, 10), done: false, status: 'open' as TaskStatus, tag: null } satisfies ActionItem,
  });
}

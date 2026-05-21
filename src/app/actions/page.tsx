'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search, Users, ClipboardCheck, Zap, Banknote, Settings,
  RefreshCw, Plus, Loader2, ChevronDown, ChevronRight,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { TaskRow } from '@/components/ui/TaskRow';
import { Avatar } from '@/components/ui/Avatar';
import { AddTaskRow } from '@/components/ui/AddTaskRow';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import type { ActionItem } from '@/app/api/actions/route';

// ─── Pillar config ────────────────────────────────────────────────────────────

const PILLARS = [
  { id: 'discover',    label: 'Discover',    subtitle: 'Sourcing & network',          icon: Search,         owners: ['david'] },
  { id: 'engage',      label: 'Engage',      subtitle: 'Outreach & first meetings',   icon: Users,          owners: ['sam'] },
  { id: 'commit',      label: 'Commit',      subtitle: 'Due diligence & close',       icon: ClipboardCheck, owners: ['samuel-l'] },
  { id: 'accelerate',  label: 'Accelerate',  subtitle: 'Portfolio & value creation',  icon: Zap,            owners: ['jd'] },
  { id: 'fundraising', label: 'Fundraising', subtitle: 'Own-fund LP & capital work',  icon: Banknote,       owners: ['sam', 'david'] },
  { id: 'operations',  label: 'Operations',  subtitle: 'Internal ops & admin',        icon: Settings,       owners: ['sam'] },
] as const;

type PillarId = (typeof PILLARS)[number]['id'];

// ─── Pillar section ───────────────────────────────────────────────────────────

function PillarSection({
  pillar,
  items,
  onToggleDone,
  onDelete,
  onAdd,
}: {
  pillar: (typeof PILLARS)[number];
  items: ActionItem[];
  onToggleDone: (id: string, done: boolean) => void;
  onDelete: (id: string) => void;
  onAdd: (pillar: PillarId, text: string, owner: string | null, dueDate: string | null) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const PillarIcon = pillar.icon;

  return (
    <section style={{ marginBottom: spacing[6] }}>
      {/* Section header — full-width bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[3],
          padding: `${spacing[2]} ${spacing[3]}`,
          backgroundColor: colors.white,
          borderRadius: borderRadius.md,
          border: `1px solid ${colors.neutral[200]}`,
          marginBottom: spacing[1],
        }}
      >
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand' : 'Collapse'}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 18, height: 18,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: colors.neutral[400],
            padding: 0,
          }}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </button>

        <div
          style={{
            width: 24, height: 24, borderRadius: borderRadius.sm,
            backgroundColor: colors.neutral[100],
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <PillarIcon size={13} color={colors.primary.brand} />
        </div>

        <span
          style={{
            fontSize: fontSize.headline,
            fontWeight: fontWeight.semibold,
            color: colors.textPrimary,
          }}
        >
          {pillar.label}
        </span>

        <span
          style={{
            fontSize: fontSize.caption,
            color: colors.textSecondary,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          {pillar.subtitle}
        </span>

        {/* Right cluster: counts + owners */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: spacing[3] }}>
          <span
            style={{
              fontSize: '11px',
              color: colors.textSecondary,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            {open.length} open{done.length > 0 ? ` · ${done.length} done` : ''}
          </span>
          <div style={{ display: 'flex', gap: 2 }}>
            {pillar.owners.map((id) => (
              <Avatar key={id} id={id} size={20} />
            ))}
          </div>
        </div>
      </div>

      {/* Rows */}
      {!collapsed && (
        <div>
          {open.map((item) => (
            <TaskRow
              key={item.id}
              task={item}
              showSource
              showPillar={false}
              onToggleDone={() => onToggleDone(item.id, !item.done)}
              onDelete={() => onDelete(item.id)}
            />
          ))}

          {open.length === 0 && !adding && (
            <div
              style={{
                padding: `${spacing[3]} ${spacing[3]}`,
                fontSize: fontSize.caption,
                color: colors.neutral[400],
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                borderBottom: `1px solid ${colors.neutral[100]}`,
              }}
            >
              No open items.
            </div>
          )}

          {/* Add row */}
          {adding ? (
            <AddTaskRow
              pillarLabel={pillar.label}
              onAdd={(text, owner, dueDate) => {
                onAdd(pillar.id, text, owner, dueDate);
                setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <button
              onClick={() => setAdding(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[3]}`,
                fontSize: fontSize.caption,
                color: colors.textSecondary,
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                width: '100%',
                textAlign: 'left',
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              <Plus size={12} /> Add task to {pillar.label}
            </button>
          )}

          {/* Completed disclosure */}
          {done.length > 0 && (
            <>
              <button
                onClick={() => setShowDone((p) => !p)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '11px',
                  color: colors.neutral[400],
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                {showDone ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                {done.length} completed
              </button>
              {showDone && (
                <div>
                  {done.map((item) => (
                    <TaskRow
                      key={item.id}
                      task={item}
                      showSource
                      showPillar={false}
                      onToggleDone={() => onToggleDone(item.id, false)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

// ─── Sync timestamp helper ────────────────────────────────────────────────────

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ActionsPage() {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  // Email-actions: kept exactly as before — background refresh + invalidate on completion.
  const { data: emailStatus } = useQuery({
    queryKey: ['email-actions'],
    queryFn: async () => {
      const res = await fetch('/api/email-actions');
      if (!res.ok) throw new Error('Failed to load email actions');
      return res.json() as Promise<{ _refreshing?: boolean; _firstLoad?: boolean; fetchedAt: string }>;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      const d = query.state.data as { _refreshing?: boolean } | undefined;
      return d?._refreshing ? 5_000 : false;
    },
  });

  useEffect(() => {
    if (emailStatus && !emailStatus._refreshing && !emailStatus._firstLoad) {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
    }
  }, [emailStatus?._refreshing, emailStatus?.fetchedAt, queryClient]);

  const { data, isLoading } = useQuery({
    queryKey: ['actions'],
    queryFn: async () => {
      const res = await fetch('/api/actions');
      if (!res.ok) throw new Error('Failed to load actions');
      return res.json() as Promise<{ items: ActionItem[]; syncedAt: string | null }>;
    },
    staleTime: 60_000,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      fetch(`/api/actions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['priorities-completed'] });
      queryClient.invalidateQueries({ queryKey: ['email-actions'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/actions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['email-actions'] });
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload: { text: string; pillar: string; owner: string | null; dueDate: string | null }) =>
      fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['email-actions'] });
    },
  });

  async function handleSync() {
    setSyncing(true);
    try {
      await fetch('/api/actions/sync', { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['actions'] });
    } finally {
      setSyncing(false);
    }
  }

  const items = data?.items ?? [];
  const syncedAt = data?.syncedAt ?? null;

  return (
    <div style={{ maxWidth: 1080 }} className="animate-page-enter">
      <PageHeader
        title="Actions"
        subtitle="All tasks across pillars — extracted from Notion, Slack, email, and Affinity, plus anything added manually."
        right={
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3] }}>
            {syncedAt && (
              <span style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>
                Synced {formatRelative(syncedAt)}
              </span>
            )}
            <button
              onClick={handleSync}
              disabled={syncing}
              style={{
                display: 'flex', alignItems: 'center', gap: spacing[2],
                padding: `${spacing[2]} ${spacing[4]}`,
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.semibold,
                color: colors.white,
                backgroundColor: colors.primary.brand,
                border: 'none',
                borderRadius: borderRadius.md,
                cursor: syncing ? 'default' : 'pointer',
                opacity: syncing ? 0.7 : 1,
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              {syncing
                ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Syncing…</>
                : <><RefreshCw size={13} /> Sync now</>
              }
            </button>
          </div>
        }
      />

      {isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], color: colors.textSecondary, padding: spacing[8] }}>
          <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
          Loading…
        </div>
      ) : (
        <div>
          {PILLARS.map((pillar) => (
            <PillarSection
              key={pillar.id}
              pillar={pillar}
              items={items.filter((i) => i.pillar === pillar.id)}
              onToggleDone={(id, done) => toggleMutation.mutate({ id, done })}
              onDelete={(id) => deleteMutation.mutate(id)}
              onAdd={(pillarId, text, owner, dueDate) =>
                addMutation.mutate({ text, pillar: pillarId, owner, dueDate })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

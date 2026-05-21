'use client';

import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, ArrowRight, Plus } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import { Avatar } from '@/components/ui/Avatar';
import { TaskRow } from '@/components/ui/TaskRow';
import { findMember } from '@/lib/team';
import { getCurrentUserId } from '@/lib/currentUser';
import type { ActionItem } from '@/app/api/actions/route';
import type { CompletedSnapshot } from '@/app/api/priorities/route';

// ─── Date helpers ─────────────────────────────────────────────────────────────

function startOfToday(): Date { const d = new Date(); d.setHours(0,0,0,0); return d; }
function daysUntil(iso: string): number {
  const today = startOfToday();
  const due = new Date(iso); due.setHours(0,0,0,0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}
function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
}
function greeting(): string {
  const h = new Date().getHours();
  if (h < 5)  return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Buckets ──────────────────────────────────────────────────────────────────

type Bucket = 'overdue' | 'today' | 'thisWeek' | 'later' | 'noDate';
function bucketFor(t: ActionItem): Bucket {
  if (!t.dueDate) return 'noDate';
  const d = daysUntil(t.dueDate);
  if (d < 0)   return 'overdue';
  if (d === 0) return 'today';
  if (d <= 7)  return 'thisWeek';
  return 'later';
}

// ─── Section heading ──────────────────────────────────────────────────────────

function SectionHead({ title, count, accent }: { title: string; count: number; accent?: string }) {
  if (count === 0) return null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing[2],
        padding: `${spacing[1]} ${spacing[3]}`,
        marginBottom: spacing[1],
      }}
    >
      <span
        style={{
          fontSize: '11px',
          fontWeight: fontWeight.bold,
          color: accent ?? colors.textSecondary,
          letterSpacing: '0.6px',
          textTransform: 'uppercase',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        {title}
      </span>
      <span
        style={{
          fontSize: '10px',
          color: colors.neutral[400],
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        {count}
      </span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MyDayPage() {
  const me = getCurrentUserId();
  const meMember = findMember(me);
  const queryClient = useQueryClient();

  const { data: actionsData, isLoading } = useQuery({
    queryKey: ['actions'],
    queryFn: async () => {
      const res = await fetch('/api/actions');
      if (!res.ok) throw new Error('Failed to load actions');
      return res.json() as Promise<{ items: ActionItem[]; syncedAt: string | null }>;
    },
    staleTime: 60_000,
  });

  const { data: completedData } = useQuery({
    queryKey: ['priorities-completed'],
    queryFn: async () => {
      const res = await fetch('/api/priorities?view=completed');
      if (!res.ok) throw new Error('Failed to load completed');
      return res.json() as Promise<{ completed: CompletedSnapshot[] }>;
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
      queryClient.invalidateQueries({ queryKey: ['priorities-completed'] });
    },
  });

  const myOpen = useMemo(
    () => (actionsData?.items ?? []).filter((t) => t.owner === me && !t.done),
    [actionsData, me],
  );

  const buckets = useMemo(() => {
    const out: Record<Bucket, ActionItem[]> = { overdue: [], today: [], thisWeek: [], later: [], noDate: [] };
    for (const t of myOpen) out[bucketFor(t)].push(t);
    const sortByDue = (a: ActionItem, b: ActionItem) =>
      !a.dueDate ? 1 : !b.dueDate ? -1 : a.dueDate.localeCompare(b.dueDate);
    for (const k of Object.keys(out) as Bucket[]) out[k].sort(sortByDue);
    return out;
  }, [myOpen]);

  const activity = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86_400_000;
    return (completedData?.completed ?? [])
      .filter((c) => new Date(c.completedAt).getTime() > sevenDaysAgo)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
      .slice(0, 12);
  }, [completedData]);

  const myDoneThisWeek = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86_400_000;
    return (completedData?.completed ?? []).filter(
      (c) => c.owner === me && new Date(c.completedAt).getTime() > sevenDaysAgo,
    ).length;
  }, [completedData, me]);

  const dateLabel = new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div style={{ maxWidth: 820 }} className="animate-page-enter">
      {/* Compact hero */}
      <div style={{ marginBottom: spacing[8] }}>
        <h1
          style={{
            fontSize: fontSize.title1,
            fontWeight: fontWeight.semibold,
            color: colors.textPrimary,
            margin: 0,
            marginBottom: spacing[1],
            lineHeight: 1.2,
          }}
        >
          {greeting()}, {meMember?.name ?? 'there'}
        </h1>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[4],
            fontSize: fontSize.caption,
            color: colors.textSecondary,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            flexWrap: 'wrap',
          }}
        >
          <span>{dateLabel}</span>
          {!isLoading && (
            <>
              <span>·</span>
              <span>
                <strong style={{ color: buckets.overdue.length > 0 ? colors.error : colors.textPrimary, fontWeight: fontWeight.bold }}>
                  {buckets.overdue.length}
                </strong>{' '}overdue
              </span>
              <span>
                <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>{buckets.today.length}</strong>{' '}today
              </span>
              <span>
                <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>{buckets.thisWeek.length}</strong>{' '}this week
              </span>
              <span>
                <strong style={{ color: colors.success, fontWeight: fontWeight.bold }}>{myDoneThisWeek}</strong>{' '}done
              </span>
            </>
          )}
        </div>
      </div>

      {isLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], color: colors.textSecondary, padding: spacing[6] }}>
          <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
          Loading…
        </div>
      )}

      {!isLoading && (
        <>
          {/* Tasks */}
          <div style={{ marginBottom: spacing[10] }}>
            <SectionHead title="Overdue" count={buckets.overdue.length} accent={colors.error} />
            {buckets.overdue.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showSource
                onToggleDone={() => toggleMutation.mutate({ id: t.id, done: !t.done })}
              />
            ))}

            <SectionHead title="Due today" count={buckets.today.length} accent={colors.warning} />
            {buckets.today.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showSource
                onToggleDone={() => toggleMutation.mutate({ id: t.id, done: !t.done })}
              />
            ))}

            <SectionHead title="This week" count={buckets.thisWeek.length} />
            {buckets.thisWeek.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showSource
                onToggleDone={() => toggleMutation.mutate({ id: t.id, done: !t.done })}
              />
            ))}

            <SectionHead title="Later" count={buckets.later.length} />
            {buckets.later.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showSource
                onToggleDone={() => toggleMutation.mutate({ id: t.id, done: !t.done })}
              />
            ))}

            <SectionHead title="No due date" count={buckets.noDate.length} />
            {buckets.noDate.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showSource
                onToggleDone={() => toggleMutation.mutate({ id: t.id, done: !t.done })}
              />
            ))}

            {myOpen.length === 0 && (
              <div
                style={{
                  padding: spacing[8],
                  textAlign: 'center',
                  color: colors.textSecondary,
                  fontSize: fontSize.footnote,
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                Nothing on your plate.
              </div>
            )}

            {/* Quick add — quieter */}
            <a
              href="/actions"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[3]}`,
                marginTop: spacing[4],
                marginLeft: spacing[3],
                color: colors.textSecondary,
                fontSize: fontSize.caption,
                fontWeight: fontWeight.medium,
                textDecoration: 'none',
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                borderRadius: borderRadius.md,
                border: `1px dashed ${colors.neutral[200]}`,
              }}
            >
              <Plus size={12} /> Add a task in Actions <ArrowRight size={11} />
            </a>
          </div>

          {/* Activity — full width, below tasks, thin rows */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[1]} ${spacing[3]}`,
                marginBottom: spacing[1],
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: fontWeight.bold,
                  color: colors.textSecondary,
                  letterSpacing: '0.6px',
                  textTransform: 'uppercase',
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                Recent activity
              </span>
              <span
                style={{
                  fontSize: '10px',
                  color: colors.neutral[400],
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                last 7 days
              </span>
            </div>

            {activity.length === 0 ? (
              <div
                style={{
                  padding: `${spacing[3]} ${spacing[3]}`,
                  fontSize: fontSize.caption,
                  color: colors.neutral[400],
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                Nothing in the last 7 days.
              </div>
            ) : (
              <div>
                {activity.map((a) => {
                  const actor = findMember(a.owner);
                  return (
                    <div
                      key={a.id + a.completedAt}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: spacing[3],
                        padding: `${spacing[2]} ${spacing[3]}`,
                        borderBottom: `1px solid ${colors.neutral[100]}`,
                        minHeight: 32,
                      }}
                    >
                      <Avatar id={a.owner} size={18} />
                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                          fontSize: '12px',
                          color: colors.textPrimary,
                          lineHeight: 1.3,
                          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={a.text}
                      >
                        <strong style={{ fontWeight: fontWeight.semibold }}>
                          {actor?.name ?? 'Someone'}
                        </strong>
                        <span style={{ color: colors.textSecondary }}> completed </span>
                        {a.text}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          color: colors.neutral[400],
                          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatRelative(a.completedAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <a
              href="/completed"
              style={{
                marginTop: spacing[4],
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: fontSize.caption,
                color: colors.primary.brand,
                textDecoration: 'none',
                fontWeight: fontWeight.semibold,
                padding: `0 ${spacing[3]}`,
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              See full archive <ArrowRight size={11} />
            </a>
          </div>
        </>
      )}
    </div>
  );
}

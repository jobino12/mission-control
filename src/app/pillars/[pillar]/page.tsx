'use client';

import { useMemo, useState, use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import {
  Search, Users, ClipboardCheck, Zap, Banknote, Settings,
  Plus, Calendar, MessageCircle, Loader2,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AddTaskRow } from '@/components/ui/AddTaskRow';
import { TaskDetailPanel } from '@/components/ui/TaskDetailPanel';
import { STATUS_STYLE, STATUS_ORDER } from '@/components/ui/StatusPill';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';
import type { ActionItem, TaskStatus } from '@/app/api/actions/route';
import type { Comment } from '@/app/api/comments/route';

// ─── Pillar config ────────────────────────────────────────────────────────────

const PILLAR_META = {
  discover:    { label: 'Discover',    subtitle: 'Sourcing & network',          icon: Search,         owners: ['david']   },
  engage:      { label: 'Engage',      subtitle: 'Outreach & first meetings',   icon: Users,          owners: ['sam']     },
  commit:      { label: 'Commit',      subtitle: 'Due diligence & close',       icon: ClipboardCheck, owners: ['samuel-l']},
  accelerate:  { label: 'Accelerate',  subtitle: 'Portfolio & value creation',  icon: Zap,            owners: ['jd']      },
  fundraising: { label: 'Fundraising', subtitle: 'Own-fund LP & capital work',  icon: Banknote,       owners: ['sam','david'] },
  operations:  { label: 'Operations',  subtitle: 'Internal ops & admin',        icon: Settings,       owners: ['sam']     },
} as const;

type PillarId = keyof typeof PILLAR_META;

// ─── Date helpers ─────────────────────────────────────────────────────────────

function daysUntil(iso: string): number {
  const today = new Date(); today.setHours(0,0,0,0);
  const due = new Date(iso); due.setHours(0,0,0,0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}
function formatDueShort(iso: string): { label: string; overdue: boolean } {
  const d = daysUntil(iso);
  const dt = new Date(iso);
  if (d < 0)  return { label: `Overdue ${dt.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}`, overdue: true };
  if (d === 0) return { label: 'Today', overdue: false };
  if (d === 1) return { label: 'Tomorrow', overdue: false };
  if (d <= 7)  return { label: dt.toLocaleDateString('en-CA', { weekday: 'short' }), overdue: false };
  return { label: dt.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }), overdue: false };
}

// ─── Comment count fetch (single batch) ───────────────────────────────────────

function useCommentCounts(taskIds: string[]) {
  return useQuery({
    queryKey: ['comments-count', taskIds.sort().join(',')],
    queryFn: async () => {
      const counts: Record<string, number> = {};
      // Batch by parallel fetches — fine for v1 with small task counts
      await Promise.all(
        taskIds.map(async (id) => {
          const r = await fetch(`/api/comments?taskId=${encodeURIComponent(id)}`);
          if (!r.ok) { counts[id] = 0; return; }
          const j = (await r.json()) as { comments: Comment[] };
          counts[id] = j.comments.length;
        }),
      );
      return counts;
    },
    enabled: taskIds.length > 0,
    staleTime: 60_000,
  });
}

// ─── Kanban card ──────────────────────────────────────────────────────────────

function KanbanCard({
  task,
  commentCount,
  onClick,
  onDragStart,
  onDragEnd,
  isDragging,
}: {
  task: ActionItem;
  commentCount: number;
  onClick: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  isDragging: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const due = task.dueDate ? formatDueShort(task.dueDate) : null;

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: spacing[3],
        backgroundColor: colors.white,
        border: `1px solid ${colors.neutral[200]}`,
        borderRadius: borderRadius.md,
        cursor: isDragging ? 'grabbing' : 'grab',
        boxShadow: isDragging ? shadows.lg : hovered ? shadows.card : 'none',
        transition: 'box-shadow 120ms, opacity 120ms, transform 120ms',
        opacity: isDragging ? 0.4 : task.status === 'done' ? 0.6 : 1,
        transform: isDragging ? 'rotate(1deg)' : 'none',
        marginBottom: spacing[2],
        fontFamily: 'inherit',
      }}
    >
      <div
        style={{
          fontSize: fontSize.footnote,
          color: colors.textPrimary,
          marginBottom: spacing[2],
          lineHeight: 1.35,
          textDecoration: task.status === 'done' ? 'line-through' : 'none',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {task.text}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' }}>
        <Avatar id={task.owner} size={18} />
        {due && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '10px',
              color: due.overdue ? colors.error : colors.textSecondary,
              fontWeight: due.overdue ? fontWeight.semibold : fontWeight.regular,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            <Calendar size={9} /> {due.label}
          </span>
        )}
        {commentCount > 0 && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '10px',
              color: colors.textSecondary,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            <MessageCircle size={9} /> {commentCount}
          </span>
        )}
      </div>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PillarPage({ params }: { params: Promise<{ pillar: string }> }) {
  const { pillar: pillarParam } = use(params);
  const pillarId = pillarParam as PillarId;
  const meta = PILLAR_META[pillarId];
  if (!meta) notFound();

  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ActionItem | null>(null);
  const [adding, setAdding] = useState(false);

  // Drag state — which card is being dragged + which column is hovered
  const [draggingId, setDraggingId]   = useState<string | null>(null);
  const [hoverColumn, setHoverColumn] = useState<TaskStatus | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['actions'],
    queryFn: async () => {
      const r = await fetch('/api/actions');
      if (!r.ok) throw new Error('Failed to load actions');
      return r.json() as Promise<{ items: ActionItem[]; syncedAt: string | null }>;
    },
    staleTime: 60_000,
  });

  const tasks = useMemo(
    () => (data?.items ?? []).filter((t) => t.pillar === pillarId),
    [data, pillarId],
  );

  // Re-sync selected when tasks refetch
  const refreshSelected = useMemo(() => {
    if (!selected) return null;
    return tasks.find((t) => t.id === selected.id) ?? null;
  }, [selected, tasks]);

  // Comment counts for cards
  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const { data: counts = {} } = useCommentCounts(taskIds);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      fetch(`/api/actions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      }),
    // Optimistic update — card moves to the new column on drop, no wait for round-trip.
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['actions'] });
      const prev = queryClient.getQueryData<{ items: ActionItem[]; syncedAt: string | null }>(['actions']);
      if (prev) {
        queryClient.setQueryData(['actions'], {
          ...prev,
          items: prev.items.map((t) =>
            t.id === id ? { ...t, status, done: status === 'done' } : t,
          ),
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['actions'], ctx.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
      queryClient.invalidateQueries({ queryKey: ['priorities-completed'] });
    },
  });

  function handleDrop(targetStatus: TaskStatus) {
    const id = draggingId;
    setDraggingId(null);
    setHoverColumn(null);
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === targetStatus) return;
    statusMutation.mutate({ id, status: targetStatus });
  }

  const addMutation = useMutation({
    mutationFn: (payload: { text: string; pillar: string; owner: string | null; dueDate: string | null }) =>
      fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actions'] });
    },
  });

  // Group by status
  const byStatus = useMemo(() => {
    const out: Record<TaskStatus, ActionItem[]> = { open: [], in_progress: [], blocked: [], done: [] };
    for (const t of tasks) out[t.status].push(t);
    return out;
  }, [tasks]);

  const total = tasks.length;
  const doneCount = byStatus.done.length;
  const progress = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  const Icon = meta.icon;

  return (
    <div style={{ maxWidth: 1240 }} className="animate-page-enter">
      {/* Header */}
      <div style={{ marginBottom: spacing[4] }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[2] }}>
          <div
            style={{
              width: 32, height: 32, borderRadius: borderRadius.md,
              backgroundColor: colors.neutral[100],
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon size={16} color={colors.primary.brand} />
          </div>
          <h1
            style={{
              fontSize: fontSize.title1,
              fontWeight: fontWeight.bold,
              color: colors.textPrimary,
              margin: 0,
            }}
          >
            {meta.label}
          </h1>
          <span
            style={{
              fontSize: fontSize.subheadline,
              color: colors.textSecondary,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            · {meta.subtitle}
          </span>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: spacing[2] }}>
            {meta.owners.map((id) => <Avatar key={id} id={id} size={22} />)}
            <button
              onClick={() => setAdding(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: `${spacing[2]} ${spacing[3]}`,
                fontSize: fontSize.caption,
                fontWeight: fontWeight.semibold,
                color: colors.white,
                backgroundColor: colors.primary.brand,
                border: 'none',
                borderRadius: borderRadius.md,
                cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                marginLeft: spacing[2],
              }}
            >
              <Plus size={12} /> New task
            </button>
          </div>
        </div>
      </div>

      {/* Progression toolbar */}
      <div
        style={{
          padding: `${spacing[3]} ${spacing[4]}`,
          backgroundColor: colors.white,
          border: `1px solid ${colors.neutral[200]}`,
          borderRadius: borderRadius.md,
          marginBottom: spacing[5],
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing[2],
            fontSize: fontSize.caption,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <div style={{ display: 'flex', gap: spacing[4], color: colors.textSecondary }}>
            {STATUS_ORDER.map((s) => (
              <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span
                  style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: STATUS_STYLE[s].dot }}
                />
                <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>
                  {byStatus[s].length}
                </strong>{' '}
                {STATUS_STYLE[s].label.toLowerCase()}
              </span>
            ))}
          </div>
          <span style={{ color: colors.textSecondary }}>
            <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>{progress}%</strong>{' '}
            complete · {doneCount} of {total}
          </span>
        </div>

        {/* Stacked-bar progress */}
        <div
          style={{
            display: 'flex',
            height: 8,
            borderRadius: 20,
            overflow: 'hidden',
            backgroundColor: colors.neutral[100],
          }}
        >
          {STATUS_ORDER.map((s) => {
            const count = byStatus[s].length;
            if (count === 0) return null;
            const pct = (count / Math.max(total, 1)) * 100;
            return (
              <div
                key={s}
                title={`${STATUS_STYLE[s].label}: ${count}`}
                style={{ width: `${pct}%`, backgroundColor: STATUS_STYLE[s].dot }}
              />
            );
          })}
        </div>
      </div>

      {/* Inline add row (above kanban) */}
      {adding && (
        <div style={{ marginBottom: spacing[4] }}>
          <AddTaskRow
            pillarLabel={meta.label}
            onAdd={(text, owner, dueDate) => {
              addMutation.mutate({ text, pillar: pillarId, owner, dueDate });
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], color: colors.textSecondary, padding: spacing[6] }}>
          <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
          Loading…
        </div>
      )}

      {/* Kanban */}
      {!isLoading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: spacing[3] }}>
          {STATUS_ORDER.map((status) => {
            const items = byStatus[status];
            const isHover = hoverColumn === status && draggingId !== null;
            const draggedTask = draggingId ? tasks.find((t) => t.id === draggingId) : null;
            const wouldChangeStatus = draggedTask && draggedTask.status !== status;

            return (
              <div
                key={status}
                onDragOver={(e) => {
                  if (!draggingId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (hoverColumn !== status) setHoverColumn(status);
                }}
                onDragLeave={(e) => {
                  // Only clear if we're leaving the column root, not just moving to a child
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setHoverColumn((h) => (h === status ? null : h));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(status);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: borderRadius.md,
                  backgroundColor:
                    isHover && wouldChangeStatus
                      ? `${STATUS_STYLE[status].dot}14`
                      : 'transparent',
                  outline:
                    isHover && wouldChangeStatus
                      ? `2px dashed ${STATUS_STYLE[status].dot}`
                      : '2px dashed transparent',
                  outlineOffset: -2,
                  transition: 'background-color 100ms, outline-color 100ms',
                  minHeight: 120,
                }}
              >
                {/* Column header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: `${spacing[2]} ${spacing[2]}`,
                    marginBottom: spacing[2],
                    borderBottom: `2px solid ${STATUS_STYLE[status].dot}`,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '11px',
                      fontWeight: fontWeight.semibold,
                      color: STATUS_STYLE[status].color,
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: STATUS_STYLE[status].dot }} />
                    {STATUS_STYLE[status].label}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      color: colors.neutral[400],
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    {items.length}
                  </span>
                </div>

                {/* Cards */}
                {items.length === 0 ? (
                  <div
                    style={{
                      padding: spacing[3],
                      textAlign: 'center',
                      fontSize: '11px',
                      color: isHover && wouldChangeStatus ? STATUS_STYLE[status].color : colors.neutral[300],
                      border: `1px dashed ${isHover && wouldChangeStatus ? STATUS_STYLE[status].dot : colors.neutral[200]}`,
                      borderRadius: borderRadius.md,
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    {isHover && wouldChangeStatus ? `Drop here → ${STATUS_STYLE[status].label}` : 'Empty'}
                  </div>
                ) : (
                  items.map((t) => (
                    <KanbanCard
                      key={t.id}
                      task={t}
                      commentCount={counts[t.id] ?? 0}
                      onClick={() => setSelected(t)}
                      onDragStart={() => setDraggingId(t.id)}
                      onDragEnd={() => { setDraggingId(null); setHoverColumn(null); }}
                      isDragging={draggingId === t.id}
                    />
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Task detail panel */}
      <TaskDetailPanel
        task={refreshSelected}
        onClose={() => setSelected(null)}
        onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
      />
    </div>
  );
}

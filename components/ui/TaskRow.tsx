'use client';

import { useState } from 'react';
import { Check, Calendar, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';

// ─── Pillar style (single source) ─────────────────────────────────────────────

const PILLAR_STYLE = {
  discover:    { label: 'Discover',    bg: '#EEF2FF', color: '#4338CA' },
  engage:      { label: 'Engage',      bg: '#FEF3C7', color: '#B45309' },
  commit:      { label: 'Commit',      bg: '#FCE7F3', color: '#BE185D' },
  accelerate:  { label: 'Accelerate',  bg: '#D1FAE5', color: '#047857' },
  fundraising: { label: 'Fundraising', bg: '#FFEDD5', color: '#C2410C' },
  operations:  { label: 'Operations',  bg: '#DDE5E3', color: '#26403D' },
} as const;
type PillarId = keyof typeof PILLAR_STYLE;

const SOURCE_LABEL: Record<string, string> = {
  notion:   'Notion',
  slack:    'Slack',
  email:    'Email',
  affinity: 'Call',
  manual:   'Manual',
};

// ─── Date helpers ─────────────────────────────────────────────────────────────

function startOfToday(): Date { const d = new Date(); d.setHours(0,0,0,0); return d; }
function daysUntil(iso: string): number {
  const today = startOfToday();
  const due = new Date(iso); due.setHours(0,0,0,0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}
function formatDue(iso: string): string {
  const diff = daysUntil(iso);
  const d = new Date(iso);
  if (diff < -1) return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  if (diff === -1) return 'Yesterday';
  if (diff === 0)  return 'Today';
  if (diff === 1)  return 'Tomorrow';
  if (diff <= 7)   return d.toLocaleDateString('en-CA', { weekday: 'short' });
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
}

// ─── Pillar pill ──────────────────────────────────────────────────────────────

function PillarPill({ pillar }: { pillar: string | null }) {
  if (!pillar || !(pillar in PILLAR_STYLE)) return null;
  const s = PILLAR_STYLE[pillar as PillarId];
  return (
    <span
      style={{
        fontSize: '10px',
        fontWeight: fontWeight.semibold,
        color: s.color,
        backgroundColor: s.bg,
        padding: '1px 6px',
        borderRadius: 4,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        whiteSpace: 'nowrap',
      }}
    >
      {s.label}
    </span>
  );
}

// ─── TaskRow ──────────────────────────────────────────────────────────────────

export type TaskRowItem = {
  id: string;
  text: string;
  pillar: string | null;
  owner: string | null;
  source: string;
  dueDate: string | null;
  done: boolean;
};

export function TaskRow({
  task,
  onToggleDone,
  onDelete,
  showPillar = true,
  showSource = false,
}: {
  task: TaskRowItem;
  onToggleDone: () => void;
  onDelete?: () => void;
  showPillar?: boolean;
  showSource?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [checking, setChecking] = useState(false);

  const overdue = task.dueDate ? daysUntil(task.dueDate) < 0 && !task.done : false;

  function handleCheck() {
    if (task.done) { onToggleDone(); return; }
    setChecking(true);
    setTimeout(() => { onToggleDone(); setChecking(false); }, 300);
  }

  const canDelete = !!onDelete && task.source === 'manual';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing[3],
        padding: `${spacing[2]} ${spacing[3]}`,
        backgroundColor: hovered ? colors.neutral[50] : 'transparent',
        borderBottom: `1px solid ${colors.neutral[100]}`,
        opacity: task.done ? 0.45 : 1,
        transition: 'background 120ms',
        minHeight: 36,
      }}
    >
      <button
        onClick={handleCheck}
        aria-label={task.done ? 'Mark not done' : 'Mark done'}
        style={{
          width: 16, height: 16, borderRadius: '50%',
          flexShrink: 0, cursor: 'pointer', padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backgroundColor: task.done || checking ? colors.success : 'transparent',
          border: `1.5px solid ${task.done || checking ? colors.success : (overdue ? colors.error : colors.neutral[300])}`,
          transition: 'all 200ms',
        }}
      >
        {(task.done || checking) && <Check size={9} color={colors.white} strokeWidth={3.5} />}
      </button>

      <span
        style={{
          flex: 1,
          fontSize: fontSize.footnote,
          color: colors.textPrimary,
          textDecoration: task.done ? 'line-through' : 'none',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          minWidth: 0,
          lineHeight: 1.3,
        }}
        title={task.text}
      >
        {task.text}
      </span>

      {showSource && task.source !== 'manual' && (
        <span
          style={{
            fontSize: '10px',
            color: colors.neutral[400],
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            whiteSpace: 'nowrap',
          }}
        >
          {SOURCE_LABEL[task.source] ?? task.source}
        </span>
      )}

      {showPillar && <PillarPill pillar={task.pillar} />}

      {task.dueDate && (
        <span
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 3,
            fontSize: '11px',
            color: overdue ? colors.error : colors.textSecondary,
            fontWeight: overdue ? fontWeight.semibold : fontWeight.regular,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            minWidth: 60,
            justifyContent: 'flex-end',
            whiteSpace: 'nowrap',
          }}
        >
          <Calendar size={10} /> {formatDue(task.dueDate)}
        </span>
      )}

      <Avatar id={task.owner} size={18} />

      {/* Delete button (only for manual items, on hover) */}
      {canDelete && (
        <button
          onClick={onDelete}
          aria-label="Delete task"
          style={{
            width: 18, height: 18,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: hovered ? colors.neutral[400] : 'transparent',
            padding: 0,
            transition: 'color 120ms',
          }}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

// ─── Inline add form (single thin row) ────────────────────────────────────────

export { PillarPill };

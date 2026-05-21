'use client';

import { fontWeight } from '@/lib/tokens';
import type { TaskStatus } from '@/app/api/actions/route';

export const STATUS_STYLE: Record<TaskStatus, { label: string; dot: string; bg: string; color: string }> = {
  open:         { label: 'Open',        dot: '#A3A3A3', bg: '#F0EFEA', color: '#404040' },
  in_progress:  { label: 'In Progress', dot: '#F59E0B', bg: '#FEF3C7', color: '#92400E' },
  blocked:      { label: 'Blocked',     dot: '#EF4444', bg: '#FEE2E2', color: '#991B1B' },
  done:         { label: 'Done',        dot: '#16A34A', bg: '#C7F29C', color: '#1F4D1F' },
};

export const STATUS_ORDER: TaskStatus[] = ['open', 'in_progress', 'blocked', 'done'];

export function StatusPill({ status, size = 'sm' }: { status: TaskStatus; size?: 'sm' | 'md' }) {
  const s = STATUS_STYLE[status];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: size === 'md' ? '11px' : '10px',
        fontWeight: fontWeight.semibold,
        color: s.color,
        backgroundColor: s.bg,
        padding: size === 'md' ? '3px 9px' : '2px 7px',
        borderRadius: 20,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.dot }} />
      {s.label}
    </span>
  );
}

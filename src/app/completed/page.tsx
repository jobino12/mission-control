'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { CheckCircle2, RotateCcw, ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import { findMember } from '@/lib/team';
import type { CompletedSnapshot, PriorityLevel } from '@/app/api/priorities/route';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const LEVEL_COLOR: Record<PriorityLevel, string> = {
  A: colors.error,
  B: colors.warning,
  C: colors.success,
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CompletedPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['completed-priorities'],
    queryFn: async () => {
      const res = await fetch('/api/priorities?view=completed');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Failed to load');
      return body as { completed: CompletedSnapshot[] };
    },
  });

  const uncomplete = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/priorities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'uncomplete' }),
      });
      if (!res.ok) throw new Error('Failed to uncomplete');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['completed-priorities'] });
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
    },
  });

  const items = data?.completed ?? [];

  return (
    <div style={{ maxWidth: '800px' }} className="animate-page-enter">
      <PageHeader
        title="Completed Tasks"
        subtitle={`${items.length} task${items.length !== 1 ? 's' : ''} completed`}
        right={
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: spacing[1],
              color: colors.textSecondary,
              fontSize: fontSize.footnote,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} />
            Back to Home
          </Link>
        }
      />

      {isLoading ? (
        <div style={{ padding: spacing[10], textAlign: 'center' }}>
          <Spinner size={32} />
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: spacing[16],
            color: colors.textSecondary,
          }}
        >
          <CheckCircle2
            size={40}
            style={{
              margin: '0 auto',
              display: 'block',
              marginBottom: spacing[4],
              color: colors.neutral[300],
            }}
          />
          <p style={{ margin: 0, fontSize: fontSize.callout }}>
            No completed tasks yet.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[2] }}>
          {items.map((item) => {
            const member = findMember(item.owner ?? undefined);
            return (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[3],
                  padding: `${spacing[4]} ${spacing[5]}`,
                  backgroundColor: colors.white,
                  borderRadius: borderRadius.lg,
                  border: `1px solid ${colors.neutral[200]}`,
                  opacity: 0.75,
                }}
              >
                {/* Check icon */}
                <CheckCircle2 size={18} color={colors.success} style={{ flexShrink: 0 }} />

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' }}>
                    {item.priorityLevel && (
                      <span
                        style={{
                          fontSize: fontSize.caption,
                          fontWeight: fontWeight.bold,
                          color: LEVEL_COLOR[item.priorityLevel],
                          flexShrink: 0,
                          width: '14px',
                        }}
                      >
                        {item.priorityLevel}
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: fontSize.callout,
                        color: colors.textSecondary,
                        textDecoration: 'line-through',
                      }}
                    >
                      {item.text}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: spacing[3],
                      marginTop: spacing[1],
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    {item.company && (
                      <span style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>
                        {item.company}
                      </span>
                    )}
                    {item.tag && (
                      <Badge variant="default" style={{ fontSize: '11px', padding: '2px 6px' }}>
                        {item.tag}
                      </Badge>
                    )}
                    {member && (
                      <span style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>
                        {member.name}
                      </span>
                    )}
                    <span style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>
                      Completed {formatDate(item.completedAt)}
                    </span>
                  </div>
                </div>

                {/* Undo button */}
                <button
                  onClick={() => uncomplete.mutate(item.id)}
                  disabled={uncomplete.isPending}
                  title="Undo completion"
                  style={{
                    background: 'none',
                    border: `1px solid ${colors.neutral[200]}`,
                    borderRadius: borderRadius.full,
                    padding: `${spacing[1]} ${spacing[3]}`,
                    cursor: uncomplete.isPending ? 'not-allowed' : 'pointer',
                    fontSize: fontSize.caption,
                    color: colors.textSecondary,
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[1],
                    flexShrink: 0,
                    opacity: uncomplete.isPending ? 0.5 : 1,
                  }}
                >
                  <RotateCcw size={12} />
                  Undo
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

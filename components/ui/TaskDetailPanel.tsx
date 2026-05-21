'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Calendar, AtSign, ChevronDown } from 'lucide-react';
import { SidePanel } from '@/components/ui/SidePanel';
import { Avatar } from '@/components/ui/Avatar';
import { MentionInput, renderWithMentions } from '@/components/ui/MentionInput';
import { StatusPill, STATUS_STYLE, STATUS_ORDER } from '@/components/ui/StatusPill';
import { findMember } from '@/lib/team';
import { getCurrentUserId } from '@/lib/currentUser';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import type { ActionItem, TaskStatus } from '@/app/api/actions/route';
import type { Comment } from '@/app/api/comments/route';

const SOURCE_LABEL: Record<string, string> = {
  notion: 'Notion', slack: 'Slack', email: 'Email', affinity: 'Call', manual: 'Manual',
};

function formatDate(iso: string): string {
  const d = new Date(iso); d.setHours(0, 0, 0, 0);
  return d.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Status dropdown ──────────────────────────────────────────────────────────

function StatusDropdown({
  status,
  onChange,
}: { status: TaskStatus; onChange: (s: TaskStatus) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: 0,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        <StatusPill status={status} size="md" />
        <ChevronDown size={12} color={colors.neutral[400]} />
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.md,
              boxShadow: '0 8px 16px rgba(0,0,0,0.08)',
              padding: spacing[1],
              minWidth: 160,
              zIndex: 41,
            }}
          >
            {STATUS_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { onChange(s); setOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                  width: '100%',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  fontSize: fontSize.footnote,
                  color: colors.textPrimary,
                  backgroundColor: s === status ? colors.neutral[100] : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  borderRadius: borderRadius.sm,
                  fontFamily: 'inherit',
                }}
              >
                <span
                  style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: STATUS_STYLE[s].dot }}
                />
                {STATUS_STYLE[s].label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Comments ─────────────────────────────────────────────────────────────────

function CommentsThread({ taskId }: { taskId: string }) {
  const queryClient = useQueryClient();
  const me = getCurrentUserId();

  const { data, isLoading } = useQuery({
    queryKey: ['comments', taskId],
    queryFn: async () => {
      const r = await fetch(`/api/comments?taskId=${encodeURIComponent(taskId)}`);
      if (!r.ok) throw new Error('Failed to load comments');
      return r.json() as Promise<{ comments: Comment[] }>;
    },
    staleTime: 30_000,
  });

  const [body, setBody] = useState('');
  const [mentionedIds, setMentionedIds] = useState<string[]>([]);

  const post = useMutation({
    mutationFn: async () => {
      const r = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, authorId: me, body, mentionedUserIds: mentionedIds }),
      });
      if (!r.ok) throw new Error('Failed to post');
      return r.json();
    },
    onSuccess: () => {
      setBody('');
      setMentionedIds([]);
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] });
    },
  });

  const comments = data?.comments ?? [];

  function submit() {
    if (body.trim() && !post.isPending) post.mutate();
  }

  return (
    <div>
      <div
        style={{
          fontSize: '10px',
          fontWeight: fontWeight.bold,
          color: colors.textSecondary,
          letterSpacing: '0.8px',
          textTransform: 'uppercase',
          marginBottom: spacing[3],
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        Comments {comments.length > 0 && `· ${comments.length}`}
      </div>

      {isLoading ? (
        <div style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>Loading…</div>
      ) : comments.length === 0 ? (
        <div
          style={{
            fontSize: fontSize.caption,
            color: colors.neutral[400],
            fontStyle: 'italic',
            marginBottom: spacing[4],
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          No comments yet. Start the thread.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[4], marginBottom: spacing[4] }}>
          {comments.map((c) => {
            const author = findMember(c.authorId);
            return (
              <div key={c.id} style={{ display: 'flex', gap: spacing[2] }}>
                <Avatar id={c.authorId} size={26} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
                    <strong style={{ fontSize: fontSize.caption, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>
                      {author?.name ?? 'Unknown'}
                    </strong>
                    <span
                      style={{
                        fontSize: '10px',
                        color: colors.neutral[400],
                        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                      }}
                    >
                      {formatRelative(c.createdAt)}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: fontSize.footnote,
                      color: colors.textPrimary,
                      margin: 0,
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {renderWithMentions(c.body)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Composer */}
      <MentionInput
        value={body}
        onChange={setBody}
        onMentionsChange={setMentionedIds}
        onSubmit={submit}
      />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[2] }}>
        <span
          style={{
            fontSize: '10px',
            color: colors.neutral[400],
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <AtSign size={10} />
          Type @ to mention · ⌘+↩ to send
        </span>
        <button
          onClick={submit}
          disabled={!body.trim() || post.isPending}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 12px',
            fontSize: '11px',
            fontWeight: fontWeight.semibold,
            color: colors.white,
            backgroundColor: colors.primary.brand,
            border: 'none',
            borderRadius: 6,
            cursor: body.trim() && !post.isPending ? 'pointer' : 'default',
            opacity: body.trim() && !post.isPending ? 1 : 0.4,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <Send size={11} /> {post.isPending ? 'Sending…' : 'Send'}
        </button>
      </div>
    </div>
  );
}

// ─── Panel ────────────────────────────────────────────────────────────────────

export function TaskDetailPanel({
  task,
  onClose,
  onStatusChange,
}: {
  task: ActionItem | null;
  onClose: () => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
}) {
  if (!task) return null;

  const owner = findMember(task.owner);
  const sourceLabel = SOURCE_LABEL[task.source] ?? task.source;

  return (
    <SidePanel isOpen={!!task} onClose={onClose} title="Task" width="480px">
      {/* Title + status */}
      <div style={{ marginBottom: spacing[5] }}>
        <h3
          style={{
            margin: 0,
            marginBottom: spacing[3],
            fontSize: fontSize.title3,
            fontWeight: fontWeight.semibold,
            color: colors.textPrimary,
            lineHeight: 1.3,
          }}
        >
          {task.text}
        </h3>
        <StatusDropdown
          status={task.status}
          onChange={(s) => onStatusChange(task.id, s)}
        />
      </div>

      {/* Meta grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '90px 1fr',
          gap: `${spacing[3]} ${spacing[3]}`,
          fontSize: fontSize.caption,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          marginBottom: spacing[5],
          paddingBottom: spacing[4],
          borderBottom: `1px solid ${colors.neutral[200]}`,
        }}
      >
        <span style={{ color: colors.textSecondary }}>Assignee</span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: colors.textPrimary,
            fontWeight: fontWeight.medium,
          }}
        >
          <Avatar id={task.owner} size={18} /> {owner?.name ?? 'Unassigned'}
        </span>

        {task.dueDate && (
          <>
            <span style={{ color: colors.textSecondary }}>Due</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: colors.textPrimary }}>
              <Calendar size={11} /> {formatDate(task.dueDate)}
            </span>
          </>
        )}

        <span style={{ color: colors.textSecondary }}>Source</span>
        <span style={{ color: colors.textPrimary }}>
          {sourceLabel}
          {task.sourceTitle && <span style={{ color: colors.textSecondary }}> · {task.sourceTitle}</span>}
        </span>
      </div>

      {/* Comments */}
      <CommentsThread taskId={task.id} />
    </SidePanel>
  );
}

'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Plus, Sparkles, ArrowUpRight, Check, Loader2, CalendarDays, Play, RefreshCw, Flame, Mail } from 'lucide-react';
import type { EmailAction, EmailActionsResponse } from '@/app/api/email-actions/route';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import { BOREAL_TEAM, findMember } from '@/lib/team';
import type { Priority, PriorityLevel, ActionPillar } from '@/app/api/priorities/route';
import { RunTaskPanel } from './RunTaskPanel';

// ─── Constants ────────────────────────────────────────────────────────────────

const LEVEL_STYLE: Record<PriorityLevel, { bg: string; color: string }> = {
  A: { bg: '#FEE2E2', color: '#DC2626' },
  B: { bg: '#FEF3C7', color: '#D97706' },
  C: { bg: '#D1FAE5', color: '#059669' },
};

// ─── Pillar config ────────────────────────────────────────────────────────────
//
// Mirrors PILLARS in src/app/actions/page.tsx — keep in sync. Used to render
// the pillar pill chip on each action item and the dropdown that lets users
// override the auto-assigned pillar.

const PILLAR_META: Record<ActionPillar, { label: string; subtitle: string; bg: string; color: string }> = {
  discover:    { label: 'Discover',    subtitle: 'Sourcing & network',          bg: '#EEF2FF', color: '#4338CA' },
  engage:      { label: 'Engage',      subtitle: 'Outreach & first meetings',   bg: '#FEF3C7', color: '#B45309' },
  commit:      { label: 'Commit',      subtitle: 'Due diligence & close',       bg: '#FCE7F3', color: '#BE185D' },
  accelerate:  { label: 'Accelerate',  subtitle: 'Portfolio & value creation',  bg: '#D1FAE5', color: '#047857' },
  fundraising: { label: 'Fundraising', subtitle: 'Own-fund LP & capital work',  bg: '#FFEDD5', color: '#C2410C' },
  operations:  { label: 'Operations',  subtitle: 'Internal ops & admin',        bg: '#DDE5E3', color: '#26403D' },
};

const PILLAR_ORDER: ActionPillar[] = ['discover', 'engage', 'commit', 'accelerate', 'fundraising', 'operations'];

function formatDueDate(iso: string): { label: string; color: string; bg: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(iso);
  due.setHours(0, 0, 0, 0);
  const diff = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return { label: `Overdue ${due.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}`, color: colors.error, bg: `${colors.error}12` };
  if (diff === 0) return { label: 'Due today', color: colors.warning, bg: `${colors.warning}15` };
  if (diff === 1) return { label: 'Due tomorrow', color: colors.warning, bg: `${colors.warning}10` };
  if (diff <= 7) return { label: `Due ${due.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}`, color: colors.textSecondary, bg: colors.neutral[100] };
  return { label: due.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }), color: colors.neutral[400], bg: colors.neutral[100] };
}

// ─── Hot-potato flame: urgency based on how long an item has been sitting ────

type FlameUrgency = 'yellow' | 'orange' | 'red';

const FLAME_COLOR: Record<FlameUrgency, string> = {
  yellow: '#EAB308',
  orange: '#F97316',
  red:    '#EF4444',
};

const FLAME_LABEL: Record<FlameUrgency, string> = {
  yellow: 'Overdue — 1+ day untouched',
  orange: 'Urgent — 2+ days untouched',
  red:    'Critical — 3+ days untouched',
};

function getFlameUrgency(createdAt: string | null | undefined): FlameUrgency | null {
  if (!createdAt) return null;
  const ageHours = (Date.now() - new Date(createdAt).getTime()) / 3_600_000;
  if (ageHours >= 72) return 'red';
  if (ageHours >= 48) return 'orange';
  if (ageHours >= 24) return 'yellow';
  return null;
}

function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Priorities() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['priorities'],
    queryFn: async () => {
      const res = await fetch('/api/priorities');
      if (!res.ok) throw new Error('Failed to load priorities');
      return res.json() as Promise<{ priorities: Priority[] }>;
    },
    staleTime: 60_000,
  });

  // Email actions (4-day inbox scan, classified by Claude)
  const { data: emailData } = useQuery({
    queryKey: ['email-actions'],
    queryFn: async () => {
      const res = await fetch('/api/email-actions');
      if (!res.ok) throw new Error('Failed to load email actions');
      return res.json() as Promise<EmailActionsResponse>;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      const d = query.state.data as EmailActionsResponse | undefined;
      return d?._refreshing ? 5_000 : false;
    },
  });

  // Run task panel
  const [runningItem, setRunningItem] = useState<Priority | null>(null);

  // Refresh state
  const [refreshing, setRefreshing] = useState(false);
  const { data: cacheInfo, refetch: refetchCacheInfo } = useQuery({
    queryKey: ['priorities-cache-info'],
    queryFn: async () => {
      const res = await fetch('/api/priorities/refresh');
      return res.json() as Promise<{ generatedAt: string | null; count: number }>;
    },
    staleTime: 60_000,
  });

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await fetch('/api/priorities/refresh', { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['priorities'] });
      await refetchCacheInfo();
    } finally {
      setRefreshing(false);
    }
  }

  // Owner filter
  const [filterOwner, setFilterOwner] = useState<string | null>(null);

  // Add form state
  const [addingOpen, setAddingOpen] = useState(false);
  const [addText, setAddText]       = useState('');
  const [addOwner, setAddOwner]     = useState<string | null>(null);
  const [addLevel, setAddLevel]     = useState<PriorityLevel | null>(null);
  const [addDueDate, setAddDueDate] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const completeMutation = useMutation({
    mutationFn: ({ id, snapshot }: { id: string; snapshot: object }) =>
      fetch(`/api/priorities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete', snapshot }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['email-actions'] });
      queryClient.invalidateQueries({ queryKey: ['actions'] });
    },
  });

  const metaMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: object }) =>
      fetch(`/api/priorities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['priorities'] }),
  });

  const addMutation = useMutation({
    mutationFn: (payload: { text: string; owner: string | null; priorityLevel: PriorityLevel | null; dueDate: string | null }) =>
      fetch('/api/priorities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      setAddText('');
      setAddOwner(null);
      setAddLevel(null);
      setAddDueDate('');
      setAddingOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/priorities/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['priorities'] }),
  });

  const allPriorities = data?.priorities ?? [];

  // Convert email actions → Priority shape for unified rendering
  const emailPriorities: Priority[] = (emailData?.items ?? []).map((e: EmailAction): Priority => ({
    id: e.id,
    text: e.subject || '(no subject)',
    company: null,
    companyPage: null,
    source: 'email',
    tag: e.category === 'action_required' ? 'Action required' : 'FYI',
    done: false,
    owner: e.ownerId || null,
    priorityLevel: e.category === 'action_required' ? 'A' : 'C',
    dueDate: null,
    pillar: null,
    createdAt: e.received,
    emailMeta: {
      from: e.from,
      fromName: e.fromName,
      category: e.category,
      reason: e.reason,
      snippet: e.snippet,
    },
  }));

  // Apply owner filter (to both call-note priorities and email priorities)
  const priorities = filterOwner
    ? allPriorities.filter((p) => p.owner === filterOwner)
    : allPriorities;

  const filteredEmails = filterOwner
    ? emailPriorities.filter((p) => p.owner === filterOwner)
    : emailPriorities;

  const manual         = priorities.filter((p) => p.source === 'manual');
  const suggested      = priorities.filter((p) => p.source === 'suggested');
  const emailActionReq = filteredEmails.filter((p) => p.emailMeta?.category === 'action_required');
  const emailFyi       = filteredEmails.filter((p) => p.emailMeta?.category === 'fyi');

  // Only show filter buttons if there are owners set
  const hasOwners = allPriorities.some((p) => p.owner);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (addText.trim()) {
      addMutation.mutate({
        text: addText.trim(),
        owner: addOwner,
        priorityLevel: addLevel,
        dueDate: addDueDate || null,
      });
    }
  }

  return (
    <div
      style={{
        backgroundColor: colors.white,
        borderRadius: borderRadius.xl,
        border: `1px solid ${colors.neutral[200]}`,
        overflow: 'hidden',
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: `${spacing[5]} ${spacing[6]}`,
          borderBottom: `1px solid ${colors.neutral[100]}`,
          flexWrap: 'wrap',
          gap: spacing[2],
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], flexWrap: 'wrap' }}>
          <span style={{ fontSize: fontSize.headline, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>
            Action Items
          </span>
          {allPriorities.length > 0 && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: fontWeight.semibold,
                color: colors.textSecondary,
                backgroundColor: colors.neutral[100],
                borderRadius: '20px',
                padding: `2px ${spacing[2]}`,
              }}
            >
              {allPriorities.length}
            </span>
          )}
          {/* Owner filter chips */}
          {hasOwners && (
            <div style={{ display: 'flex', gap: spacing[1], alignItems: 'center' }}>
              {BOREAL_TEAM.map((m) => {
                const active = filterOwner === m.id;
                const hasItems = allPriorities.some((p) => p.owner === m.id);
                if (!hasItems) return null;
                return (
                  <button
                    key={m.id}
                    onClick={() => setFilterOwner(active ? null : m.id)}
                    title={`Filter: ${m.name}`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      border: active ? 'none' : `1px solid ${colors.neutral[200]}`,
                      cursor: 'pointer',
                      fontSize: '9px',
                      fontWeight: fontWeight.bold,
                      backgroundColor: active ? colors.primary.brand : colors.neutral[100],
                      color: active ? colors.white : colors.textSecondary,
                      transition: '150ms',
                    }}
                  >
                    {m.initials}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3] }}>
          <Link
            href="/completed"
            style={{ fontSize: fontSize.footnote, color: colors.textSecondary, textDecoration: 'none' }}
          >
            View completed
          </Link>
          <button
            onClick={() => { setAddingOpen(true); setTimeout(() => inputRef.current?.focus(), 50); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: spacing[1],
              padding: `${spacing[2]} ${spacing[3]}`,
              fontSize: fontSize.footnote,
              fontWeight: fontWeight.semibold,
              color: colors.primary.brand,
              backgroundColor: 'transparent',
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.md,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            Add
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ padding: `${spacing[2]} 0` }}>
        {isLoading ? (
          <div
            style={{
              padding: `${spacing[6]} ${spacing[6]}`,
              display: 'flex',
              alignItems: 'center',
              gap: spacing[2],
              color: colors.textSecondary,
            }}
          >
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ fontSize: fontSize.callout }}>Loading…</span>
          </div>
        ) : priorities.length === 0 && !addingOpen ? (
          <div
            style={{
              padding: `${spacing[6]} ${spacing[6]}`,
              color: colors.textSecondary,
              fontSize: fontSize.callout,
            }}
          >
            {filterOwner
              ? `No open action items for ${findMember(filterOwner)?.name ?? filterOwner}.`
              : 'No open action items — all clear.'}
          </div>
        ) : (
          <>
            {manual.map((p) => (
              <PriorityRow
                key={p.id}
                priority={p}
                onComplete={(snap) => completeMutation.mutate({ id: p.id, snapshot: snap })}
                onDelete={() => deleteMutation.mutate(p.id)}
                onUpdateMeta={(patch) => metaMutation.mutate({ id: p.id, patch })}
                onRun={() => setRunningItem(p)}
              />
            ))}

            {suggested.length > 0 && (
              <>
                <div
                  style={{
                    margin: `${spacing[1]} ${spacing[6]}`,
                    borderTop: manual.length > 0 ? `1px solid ${colors.neutral[100]}` : 'none',
                    paddingTop: spacing[2],
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[2],
                  }}
                >
                  <Sparkles size={11} color={colors.textSecondary} />
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: fontWeight.semibold,
                      color: colors.textSecondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                    }}
                  >
                    From call notes
                  </span>
                  {cacheInfo?.generatedAt && (
                    <span style={{ fontSize: '10px', color: colors.neutral[400] }}>
                      · updated {formatRelativeTime(cacheInfo.generatedAt)}
                    </span>
                  )}
                  <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    title="Re-analyse call notes"
                    style={{
                      marginLeft: spacing[1],
                      background: 'none',
                      border: 'none',
                      cursor: refreshing ? 'default' : 'pointer',
                      padding: 0,
                      color: colors.neutral[400],
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <RefreshCw size={10} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
                  </button>
                </div>
                {suggested.map((p) => (
                  <PriorityRow
                    key={p.id}
                    priority={p}
                    onComplete={(snap) => completeMutation.mutate({ id: p.id, snapshot: snap })}
                    onUpdateMeta={(patch) => metaMutation.mutate({ id: p.id, patch })}
                    onRun={() => setRunningItem(p)}
                  />
                ))}
              </>
            )}

            {(emailActionReq.length > 0 || emailFyi.length > 0) && (
              <EmailSection
                actionReq={emailActionReq}
                fyi={emailFyi}
                refreshing={!!emailData?._refreshing}
                fetchedAt={emailData?.fetchedAt ?? null}
                onComplete={(p, snap) => completeMutation.mutate({ id: p.id, snapshot: snap })}
                onUpdateMeta={(p, patch) => metaMutation.mutate({ id: p.id, patch })}
                onRun={(p) => setRunningItem(p)}
              />
            )}

            {emailData?._firstLoad && emailActionReq.length === 0 && emailFyi.length === 0 && (
              <div
                style={{
                  margin: `${spacing[2]} ${spacing[6]}`,
                  padding: `${spacing[3]} ${spacing[4]}`,
                  fontSize: '11px',
                  color: colors.textSecondary,
                  backgroundColor: colors.neutral[50],
                  borderRadius: borderRadius.md,
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                }}
              >
                <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                Scanning 4 inboxes for new email actions… (30–90 seconds)
              </div>
            )}
          </>
        )}

        {/* Run task panel */}
        <RunTaskPanel
          priority={runningItem}
          onClose={() => setRunningItem(null)}
          onComplete={(snap) => {
            if (runningItem) completeMutation.mutate({ id: runningItem.id, snapshot: snap });
          }}
        />

        {/* Add form */}
        {addingOpen && (
          <form
            onSubmit={handleAdd}
            style={{
              borderTop: allPriorities.length > 0 ? `1px solid ${colors.neutral[100]}` : 'none',
              padding: `${spacing[3]} ${spacing[6]}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[3] }}>
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  border: `2px solid ${colors.neutral[300]}`,
                  flexShrink: 0,
                }}
              />
              <input
                ref={inputRef}
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                placeholder="Add an action item…"
                onKeyDown={(e) => e.key === 'Escape' && setAddingOpen(false)}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: fontSize.callout,
                  color: colors.textPrimary,
                  backgroundColor: 'transparent',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {/* Meta row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                paddingLeft: '30px',
                marginBottom: spacing[2],
                flexWrap: 'wrap',
              }}
            >
              {/* Priority */}
              <span style={{ fontSize: fontSize.caption, color: colors.textSecondary, marginRight: spacing[1] }}>
                Priority:
              </span>
              {(['A', 'B', 'C'] as PriorityLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setAddLevel(addLevel === lvl ? null : lvl)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '5px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: fontWeight.bold,
                    backgroundColor: addLevel === lvl ? LEVEL_STYLE[lvl].bg : colors.neutral[100],
                    color: addLevel === lvl ? LEVEL_STYLE[lvl].color : colors.textSecondary,
                  }}
                >
                  {lvl}
                </button>
              ))}

              {/* Owner */}
              <span
                style={{
                  fontSize: fontSize.caption,
                  color: colors.textSecondary,
                  marginLeft: spacing[2],
                  marginRight: spacing[1],
                }}
              >
                Owner:
              </span>
              {BOREAL_TEAM.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAddOwner(addOwner === m.id ? null : m.id)}
                  title={m.fullName}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '10px',
                    fontWeight: fontWeight.bold,
                    backgroundColor: addOwner === m.id ? colors.primary.brand : colors.neutral[200],
                    color: addOwner === m.id ? colors.white : colors.textSecondary,
                  }}
                >
                  {m.initials}
                </button>
              ))}

              {/* Due date */}
              <span
                style={{
                  fontSize: fontSize.caption,
                  color: colors.textSecondary,
                  marginLeft: spacing[2],
                  marginRight: spacing[1],
                }}
              >
                Due:
              </span>
              <input
                type="date"
                value={addDueDate}
                onChange={(e) => setAddDueDate(e.target.value)}
                style={{
                  fontSize: fontSize.caption,
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: '6px',
                  padding: `2px ${spacing[2]}`,
                  backgroundColor: colors.neutral[50],
                  color: addDueDate ? colors.textPrimary : colors.textSecondary,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: spacing[2], paddingLeft: '30px' }}>
              <button
                type="submit"
                disabled={!addText.trim() || addMutation.isPending}
                style={{
                  padding: `${spacing[2]} ${spacing[4]}`,
                  fontSize: fontSize.footnote,
                  fontWeight: fontWeight.semibold,
                  color: colors.white,
                  backgroundColor: colors.primary.brand,
                  border: 'none',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  opacity: !addText.trim() ? 0.4 : 1,
                }}
              >
                {addMutation.isPending ? '…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setAddingOpen(false)}
                style={{
                  fontSize: fontSize.footnote,
                  color: colors.textSecondary,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Priority Row ─────────────────────────────────────────────────────────────

function PriorityRow({
  priority,
  onComplete,
  onDelete,
  onUpdateMeta,
  onRun,
}: {
  priority: Priority;
  onComplete: (snapshot: object) => void;
  onDelete?: () => void;
  onUpdateMeta: (patch: object) => void;
  onRun: () => void;
}) {
  const [hovered, setHovered]       = useState(false);
  const [checking, setChecking]     = useState(false);
  const [picker, setPicker]         = useState<'owner' | 'priority' | 'pillar' | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close picker on outside click
  useEffect(() => {
    if (!picker) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPicker(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [picker]);

  function handleCheck() {
    setChecking(true);
    setTimeout(() => {
      const snapshot = {
        id: priority.id,
        text: priority.text,
        company: priority.company,
        companyPage: priority.companyPage,
        source: priority.source,
        tag: priority.tag,
        owner: priority.owner,
        priorityLevel: priority.priorityLevel,
        completedAt: new Date().toISOString(),
      };
      onComplete(snapshot);
    }, 500);
  }

  const member = findMember(priority.owner);
  const level  = priority.priorityLevel;
  const due    = priority.dueDate ? formatDueDate(priority.dueDate) : null;
  const flame  = getFlameUrgency(priority.createdAt);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); }}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: spacing[3],
        padding: `${spacing[3]} ${spacing[6]}`,
        backgroundColor: hovered ? colors.neutral[50] : 'transparent',
        transition: 'all 0.15s',
        opacity: checking ? 0 : 1,
        transform: checking ? 'translateX(8px)' : 'none',
      }}
    >
      {/* Checkmark circle */}
      <button
        onClick={handleCheck}
        disabled={checking}
        style={{
          marginTop: '2px',
          width: 18,
          height: 18,
          borderRadius: '50%',
          cursor: 'pointer',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          border: 'none',
          backgroundColor: checking ? colors.success : hovered ? colors.neutral[200] : 'transparent',
          outline: `2px solid ${checking ? colors.success : colors.neutral[300]}`,
          transition: 'all 0.2s',
        }}
      >
        {(hovered || checking) && (
          <Check size={11} color={checking ? colors.white : colors.neutral[400]} strokeWidth={3} />
        )}
      </button>

      {/* Text + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.4', display: 'inline-flex', alignItems: 'center', gap: spacing[2] }}>
          {flame && (
            <span
              title={FLAME_LABEL[flame]}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                width: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: `${FLAME_COLOR[flame]}22`,
                color: FLAME_COLOR[flame],
              }}
            >
              <Flame size={12} color={FLAME_COLOR[flame]} fill={FLAME_COLOR[flame]} strokeWidth={2} />
            </span>
          )}
          {priority.text}
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[2],
            marginTop: spacing[1],
            flexWrap: 'wrap',
          }}
        >
          {priority.company && priority.companyPage && (
            <Link
              href={`/${priority.companyPage}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '11px',
                fontWeight: fontWeight.medium,
                color: colors.primary.brand,
                textDecoration: 'none',
                backgroundColor: `${colors.primary.brand}12`,
                padding: `1px ${spacing[2]}`,
                borderRadius: '4px',
              }}
            >
              {priority.company}
              <ArrowUpRight size={10} />
            </Link>
          )}
          {/* Pillar chip — assigned automatically, click to override.
              (Tag was removed — pillar is the single categorization now.) */}
          {priority.pillar ? (
            <button
              onClick={() => setPicker(picker === 'pillar' ? null : 'pillar')}
              title={`${PILLAR_META[priority.pillar].label} — ${PILLAR_META[priority.pillar].subtitle}. Click to change.`}
              style={{
                fontSize: '11px',
                fontWeight: fontWeight.medium,
                color: PILLAR_META[priority.pillar].color,
                backgroundColor: PILLAR_META[priority.pillar].bg,
                padding: `1px ${spacing[2]}`,
                borderRadius: '4px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {PILLAR_META[priority.pillar].label}
            </button>
          ) : hovered && (
            <button
              onClick={() => setPicker(picker === 'pillar' ? null : 'pillar')}
              title="Assign a pillar"
              style={{
                fontSize: '11px',
                color: colors.neutral[400],
                backgroundColor: 'transparent',
                padding: `1px ${spacing[2]}`,
                borderRadius: '4px',
                border: `1px dashed ${colors.neutral[300]}`,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              pillar
            </button>
          )}

          {/* Due date chip */}
          {due && !editingDate && (
            <button
              onClick={() => setEditingDate(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '11px',
                color: due.color,
                backgroundColor: due.bg,
                padding: `1px ${spacing[2]}`,
                borderRadius: '4px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <CalendarDays size={10} />
              {due.label}
            </button>
          )}

          {/* Inline date picker */}
          {editingDate && (
            <input
              type="date"
              autoFocus
              defaultValue={priority.dueDate ?? ''}
              onBlur={(e) => {
                onUpdateMeta({ dueDate: e.target.value || null });
                setEditingDate(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingDate(false);
                if (e.key === 'Enter') {
                  onUpdateMeta({ dueDate: (e.target as HTMLInputElement).value || null });
                  setEditingDate(false);
                }
              }}
              style={{
                fontSize: '11px',
                border: `1px solid ${colors.primary.brand}`,
                borderRadius: '4px',
                padding: `1px ${spacing[2]}`,
                outline: 'none',
                color: colors.textPrimary,
                backgroundColor: colors.white,
                cursor: 'pointer',
              }}
            />
          )}

          {/* Add date button (shown on hover when no date) */}
          {!due && !editingDate && hovered && !picker && (
            <button
              onClick={() => setEditingDate(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '11px',
                color: colors.neutral[400],
                backgroundColor: 'transparent',
                padding: `1px ${spacing[2]}`,
                borderRadius: '4px',
                border: `1px dashed ${colors.neutral[300]}`,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <CalendarDays size={10} />
              date
            </button>
          )}
        </div>
      </div>

      {/* Priority badge + Owner — right side */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
          flexShrink: 0,
          position: 'relative',
        }}
        ref={pickerRef}
      >
        {/* Priority badge */}
        <button
          onClick={() => setPicker(picker === 'priority' ? null : 'priority')}
          title="Set priority"
          style={{
            width: 22,
            height: 22,
            borderRadius: '5px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: fontWeight.bold,
            backgroundColor: level ? LEVEL_STYLE[level].bg : hovered ? colors.neutral[100] : 'transparent',
            color: level ? LEVEL_STYLE[level].color : colors.neutral[400],
            transition: 'all 0.15s',
          }}
        >
          {level ?? '·'}
        </button>

        {/* Owner avatar */}
        <button
          onClick={() => setPicker(picker === 'owner' ? null : 'owner')}
          title={member?.fullName ?? 'Assign owner'}
          style={{
            width: 26,
            height: 26,
            borderRadius: '50%',
            border: 'none',
            cursor: 'pointer',
            fontSize: '10px',
            fontWeight: fontWeight.bold,
            backgroundColor: member ? colors.primary.brand : hovered ? colors.neutral[200] : 'transparent',
            color: member ? colors.white : colors.neutral[400],
            transition: 'all 0.15s',
          }}
        >
          {member ? member.initials : '+'}
        </button>

        {/* Priority picker dropdown */}
        {picker === 'priority' && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 30,
              zIndex: 50,
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: '10px',
              padding: spacing[2],
              display: 'flex',
              gap: spacing[2],
              boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            }}
          >
            {(['A', 'B', 'C'] as PriorityLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => { onUpdateMeta({ priorityLevel: level === lvl ? null : lvl }); setPicker(null); }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: fontWeight.bold,
                  backgroundColor: level === lvl ? LEVEL_STYLE[lvl].bg : colors.neutral[100],
                  color: level === lvl ? LEVEL_STYLE[lvl].color : colors.textSecondary,
                }}
              >
                {lvl}
              </button>
            ))}
            {level && (
              <button
                onClick={() => { onUpdateMeta({ priorityLevel: null }); setPicker(null); }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '11px',
                  backgroundColor: colors.neutral[100],
                  color: colors.textSecondary,
                }}
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Owner picker dropdown */}
        {picker === 'owner' && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 30,
              zIndex: 50,
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: '10px',
              padding: spacing[2],
              minWidth: '150px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            }}
          >
            {BOREAL_TEAM.map((m) => (
              <button
                key={m.id}
                onClick={() => { onUpdateMeta({ owner: priority.owner === m.id ? null : m.id }); setPicker(null); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                  width: '100%',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: '7px',
                  backgroundColor: priority.owner === m.id ? `${colors.primary.brand}15` : 'transparent',
                  color: colors.textPrimary,
                  fontSize: fontSize.footnote,
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: priority.owner === m.id ? colors.primary.brand : colors.neutral[200],
                    color: priority.owner === m.id ? colors.white : colors.textSecondary,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: fontWeight.bold,
                    flexShrink: 0,
                  }}
                >
                  {m.initials}
                </span>
                {m.name}
              </button>
            ))}
            {priority.owner && (
              <button
                onClick={() => { onUpdateMeta({ owner: null }); setPicker(null); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                  width: '100%',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: '7px',
                  backgroundColor: 'transparent',
                  color: colors.textSecondary,
                  fontSize: fontSize.footnote,
                }}
              >
                Unassign
              </button>
            )}
          </div>
        )}

        {/* Pillar picker dropdown */}
        {picker === 'pillar' && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 30,
              zIndex: 50,
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: '10px',
              padding: spacing[2],
              minWidth: '230px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            {PILLAR_ORDER.map((p) => {
              const meta = PILLAR_META[p];
              const active = priority.pillar === p;
              return (
                <button
                  key={p}
                  onClick={() => { onUpdateMeta({ pillar: active ? null : p }); setPicker(null); }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    width: '100%',
                    padding: `${spacing[2]} ${spacing[3]}`,
                    border: 'none',
                    cursor: 'pointer',
                    borderRadius: '7px',
                    backgroundColor: active ? meta.bg : 'transparent',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: fontSize.footnote, fontWeight: fontWeight.semibold, color: active ? meta.color : colors.textPrimary }}>
                    {meta.label}
                  </span>
                  <span style={{ fontSize: '10px', color: colors.textSecondary, marginTop: '1px' }}>
                    {meta.subtitle}
                  </span>
                </button>
              );
            })}
            {priority.pillar && (
              <button
                onClick={() => { onUpdateMeta({ pillar: null }); setPicker(null); }}
                style={{
                  marginTop: '2px',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: '7px',
                  backgroundColor: 'transparent',
                  color: colors.textSecondary,
                  fontSize: fontSize.footnote,
                  textAlign: 'left',
                }}
              >
                Clear pillar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Run button (shown on hover) */}
      {hovered && !picker && !editingDate && (
        <button
          onClick={onRun}
          title="Run task — generate next action with AI"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: `${spacing[1]} ${spacing[2]}`,
            fontSize: '11px',
            fontWeight: fontWeight.semibold,
            color: colors.primary.brand,
            backgroundColor: `${colors.primary.brand}12`,
            border: `1px solid ${colors.primary.brand}30`,
            borderRadius: '6px',
            cursor: 'pointer',
            flexShrink: 0,
            transition: '120ms',
          }}
        >
          <Play size={10} fill={colors.primary.brand} />
          Run
        </button>
      )}

      {/* Delete (manual items only, shown on hover) */}
      {priority.source === 'manual' && onDelete && hovered && !picker && !editingDate && (
        <button
          onClick={onDelete}
          style={{
            fontSize: '11px',
            color: colors.textSecondary,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}

// ─── EmailSection — emails grouped by category ────────────────────────────────

function EmailSection({
  actionReq,
  fyi,
  refreshing,
  fetchedAt,
  onComplete,
  onUpdateMeta,
  onRun,
}: {
  actionReq: Priority[];
  fyi: Priority[];
  refreshing: boolean;
  fetchedAt: string | null;
  onComplete: (p: Priority, snap: object) => void;
  onUpdateMeta: (p: Priority, patch: object) => void;
  onRun: (p: Priority) => void;
}) {
  return (
    <>
      {/* Section header */}
      <div
        style={{
          margin: `${spacing[1]} ${spacing[6]}`,
          borderTop: `1px solid ${colors.neutral[100]}`,
          paddingTop: spacing[2],
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
        }}
      >
        <Mail size={11} color={colors.textSecondary} />
        <span
          style={{
            fontSize: '10px',
            fontWeight: fontWeight.semibold,
            color: colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
          }}
        >
          From emails
        </span>
        {fetchedAt && (
          <span style={{ fontSize: '10px', color: colors.neutral[400] }}>
            · updated {formatRelativeTime(fetchedAt)}
          </span>
        )}
        {refreshing && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: colors.neutral[400] }}>
            <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} />
            updating
          </span>
        )}
      </div>

      {/* Action required */}
      {actionReq.length > 0 && (
        <>
          <SubSectionLabel color="#EF4444" label={`Action required · ${actionReq.length}`} />
          {actionReq.map((p) => (
            <EmailRow
              key={p.id}
              priority={p}
              onComplete={(snap) => onComplete(p, snap)}
              onUpdateMeta={(patch) => onUpdateMeta(p, patch)}
              onRun={() => onRun(p)}
            />
          ))}
        </>
      )}

      {/* FYI */}
      {fyi.length > 0 && (
        <>
          <SubSectionLabel color="#3B82F6" label={`FYI · ${fyi.length}`} />
          {fyi.map((p) => (
            <EmailRow
              key={p.id}
              priority={p}
              onComplete={(snap) => onComplete(p, snap)}
              onUpdateMeta={(patch) => onUpdateMeta(p, patch)}
              onRun={() => onRun(p)}
            />
          ))}
        </>
      )}
    </>
  );
}

function SubSectionLabel({ color, label }: { color: string; label: string }) {
  return (
    <div
      style={{
        padding: `${spacing[2]} ${spacing[6]} 0`,
        display: 'flex',
        alignItems: 'center',
        gap: spacing[2],
      }}
    >
      <span
        style={{
          display: 'inline-block',
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: color,
        }}
      />
      <span
        style={{
          fontSize: '10px',
          fontWeight: fontWeight.semibold,
          color,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        {label}
      </span>
    </div>
  );
}

function EmailRow({
  priority,
  onComplete,
  onUpdateMeta,
  onRun,
}: {
  priority: Priority;
  onComplete: (snap: object) => void;
  onUpdateMeta: (patch: object) => void;
  onRun: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [checking, setChecking] = useState(false);
  const member = findMember(priority.owner);
  const flame  = getFlameUrgency(priority.createdAt);
  const meta   = priority.emailMeta!;
  const isActionReq = meta.category === 'action_required';

  function handleCheck() {
    if (checking) return;
    setChecking(true);
    setTimeout(() => {
      onComplete({
        id: priority.id,
        text: priority.text,
        company: meta.fromName || meta.from,
        companyPage: null,
        source: 'email',
        tag: priority.tag,
        owner: priority.owner,
        priorityLevel: priority.priorityLevel,
        completedAt: new Date().toISOString(),
      });
    }, 500);
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: spacing[3],
        padding: `${spacing[3]} ${spacing[6]}`,
        backgroundColor: hovered ? colors.neutral[50] : 'transparent',
        opacity: checking ? 0 : 1,
        transform: checking ? 'translateX(8px)' : 'none',
        transition: 'all 0.15s',
        borderLeft: isActionReq
          ? `3px solid ${colors.error}`
          : '3px solid transparent',
      }}
    >
      {/* Checkmark */}
      <button
        onClick={handleCheck}
        disabled={checking}
        style={{
          marginTop: '2px',
          width: 18,
          height: 18,
          borderRadius: '50%',
          cursor: 'pointer',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          border: 'none',
          backgroundColor: checking ? colors.success : hovered ? colors.neutral[200] : 'transparent',
          outline: `2px solid ${checking ? colors.success : colors.neutral[300]}`,
          transition: 'all 0.2s',
        }}
      >
        {(hovered || checking) && (
          <Check size={11} color={checking ? colors.white : colors.neutral[400]} strokeWidth={3} />
        )}
      </button>

      {/* Body */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], marginBottom: '2px' }}>
          {flame && (
            <span
              title={FLAME_LABEL[flame]}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                width: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: `${FLAME_COLOR[flame]}22`,
                color: FLAME_COLOR[flame],
              }}
            >
              <Flame size={12} color={FLAME_COLOR[flame]} fill={FLAME_COLOR[flame]} strokeWidth={2} />
            </span>
          )}
          <Mail size={12} color={colors.textSecondary} style={{ flexShrink: 0 }} />
          <span
            style={{
              fontSize: fontSize.callout,
              fontWeight: fontWeight.medium,
              color: colors.textPrimary,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {priority.text}
          </span>
        </div>

        {/* Reason / context */}
        {meta.reason && (
          <p
            style={{
              margin: `${spacing[1]} 0 0`,
              fontSize: fontSize.footnote,
              color: colors.textSecondary,
              lineHeight: '1.4',
            }}
          >
            {meta.reason}
          </p>
        )}

        {/* Meta row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], marginTop: spacing[2], flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: colors.textSecondary }}>
            from <strong style={{ fontWeight: fontWeight.medium, color: colors.textPrimary }}>{meta.fromName || meta.from}</strong>
          </span>
          <span
            style={{
              fontSize: '11px',
              color: isActionReq ? colors.error : '#3B82F6',
              backgroundColor: isActionReq ? `${colors.error}12` : '#3B82F612',
              padding: `1px ${spacing[2]}`,
              borderRadius: '4px',
              fontWeight: fontWeight.medium,
            }}
          >
            {isActionReq ? 'Action required' : 'FYI'}
          </span>
          {priority.createdAt && (
            <span style={{ fontSize: '11px', color: colors.neutral[400] }}>
              {formatRelativeTime(priority.createdAt)}
            </span>
          )}
        </div>
      </div>

      {/* Owner avatar */}
      {member && (
        <div
          title={member.fullName}
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: colors.primary.brand,
            color: colors.white,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            fontWeight: fontWeight.bold,
            flexShrink: 0,
          }}
        >
          {member.initials}
        </div>
      )}
    </div>
  );
}

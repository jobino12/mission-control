'use client';

import {
  Settings, ChevronDown, Filter, Plus,
  Calendar, MessageCircle, Target,
  X, AtSign, Paperclip, Send, Activity,
} from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';
import { Avatar, AvatarStack } from '../_Avatar';
import { MockupBanner } from '../_MockupBanner';
import { STATUS_STYLE, PRIORITY_STYLE, PILLAR_STYLE, type StatusId, type PriorityId } from '../_mock';

// ─── Mock data ────────────────────────────────────────────────────────────────

type Task = {
  id: string;
  title: string;
  assigneeId: string;
  status: StatusId;
  priority: PriorityId | null;
  due: string | null;
  comments?: number;
  objective?: string;
};

const TASKS: Task[] = [
  { id: 't1', title: 'Renew SOC2 vendor contract',                  assigneeId: 'sam',      status: 'open',        priority: 'P1', due: 'May 28', comments: 0, objective: 'Compliance' },
  { id: 't2', title: 'Onboard new analyst — IT setup + access',     assigneeId: 'david',    status: 'open',        priority: 'P2', due: 'Jun 02', comments: 1 },
  { id: 't3', title: 'Audit Notion access permissions',             assigneeId: 'samuel-l', status: 'open',        priority: 'P2', due: null,     comments: 0 },
  { id: 't4', title: 'Q3 office insurance renewal',                 assigneeId: 'sam',      status: 'open',        priority: 'P1', due: 'Jun 15', comments: 2, objective: 'Compliance' },

  { id: 't5', title: 'Sign new lease — Mile End office',            assigneeId: 'sam',      status: 'in_progress', priority: 'P0', due: 'May 24', comments: 7 },
  { id: 't6', title: 'Set up Carta cap table for Fund II',          assigneeId: 'samuel-l', status: 'in_progress', priority: 'P1', due: 'Jun 01', comments: 4, objective: 'Fund admin' },
  { id: 't7', title: 'Migrate email to MS 365',                     assigneeId: 'david',    status: 'in_progress', priority: 'P2', due: 'Jun 10', comments: 2 },

  { id: 't8', title: 'Hire bookkeeping firm (3 quotes)',            assigneeId: 'sam',      status: 'blocked',     priority: 'P1', due: 'May 20', comments: 5, objective: 'Fund admin' },

  { id: 't9',  title: 'Boreal SOC2 Type I audit kicked off',        assigneeId: 'samuel-l', status: 'done',        priority: 'P1', due: null, comments: 3, objective: 'Compliance' },
  { id: 't10', title: 'New laptops ordered (4)',                    assigneeId: 'david',    status: 'done',        priority: null, due: null, comments: 0 },
  { id: 't11', title: 'Update website team bios',                   assigneeId: 'jd',       status: 'done',        priority: 'P2', due: null, comments: 1 },
];

const OBJECTIVES = [
  { id: 'o1', title: 'Operational compliance · Q3 2026', total: 8,  done: 3, ownerId: 'samuel-l', status: 'on_track' as const },
  { id: 'o2', title: 'Fund II admin setup · Q3 2026',    total: 12, done: 4, ownerId: 'sam',      status: 'at_risk' as const },
  { id: 'o3', title: 'Team scaling — to 6 ppl · Q3',     total: 5,  done: 0, ownerId: 'david',    status: 'on_track' as const },
];

const STATUSES: StatusId[] = ['open', 'in_progress', 'blocked', 'done'];

// ─── Components ───────────────────────────────────────────────────────────────

function StatusPill({ status, size = 'sm' }: { status: StatusId; size?: 'sm' | 'md' }) {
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
        borderRadius: '20px',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.dot }} />
      {s.label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: PriorityId }) {
  const s = PRIORITY_STYLE[priority];
  return (
    <span
      style={{
        fontSize: '9px',
        fontWeight: fontWeight.bold,
        color: s.color,
        backgroundColor: s.bg,
        padding: '1px 5px',
        borderRadius: '4px',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {s.label}
    </span>
  );
}

function FilterChip({ label, active }: { label: string; active?: boolean }) {
  return (
    <button
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '5px 10px',
        fontSize: '11px',
        fontWeight: fontWeight.medium,
        color: active ? colors.primary.brand : colors.textSecondary,
        backgroundColor: active ? colors.accent : colors.white,
        border: `1px solid ${active ? colors.accent : colors.neutral[200]}`,
        borderRadius: '20px',
        cursor: 'pointer',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {label} <ChevronDown size={11} />
    </button>
  );
}

function TaskCard({ task, selected, onSelect }: {
  task: Task; selected?: boolean; onSelect?: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      style={{
        padding: spacing[3],
        backgroundColor: colors.white,
        border: `1px solid ${selected ? colors.primary.brand : colors.neutral[200]}`,
        borderRadius: borderRadius.md,
        boxShadow: selected ? shadows.card : 'none',
        cursor: 'pointer',
        opacity: task.status === 'done' ? 0.75 : 1,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: spacing[2], marginBottom: spacing[2] }}>
        <div
          style={{
            fontSize: fontSize.footnote,
            color: colors.textPrimary,
            lineHeight: 1.4,
            flex: 1,
            textDecoration: task.status === 'done' ? 'line-through' : 'none',
          }}
        >
          {task.title}
        </div>
        {task.priority && <PriorityBadge priority={task.priority} />}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
          flexWrap: 'wrap',
        }}
      >
        <Avatar id={task.assigneeId} size={20} />
        {task.due && (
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
            <Calendar size={9} /> {task.due}
          </span>
        )}
        {task.comments && task.comments > 0 ? (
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
            <MessageCircle size={9} /> {task.comments}
          </span>
        ) : null}
        {task.objective && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '10px',
              color: colors.primary.brand,
              backgroundColor: `${colors.primary.brand}10`,
              padding: '1px 6px',
              borderRadius: '4px',
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              fontWeight: fontWeight.medium,
            }}
          >
            <Target size={9} /> {task.objective}
          </span>
        )}
      </div>
    </div>
  );
}

function ObjectiveCard({ obj }: { obj: typeof OBJECTIVES[number] }) {
  const pct = Math.round((obj.done / obj.total) * 100);
  const statusColor = obj.status === 'on_track' ? colors.success : colors.warning;
  return (
    <div
      style={{
        padding: spacing[3],
        backgroundColor: colors.white,
        border: `1px solid ${colors.neutral[200]}`,
        borderRadius: borderRadius.md,
      }}
    >
      <div
        style={{
          fontSize: fontSize.footnote,
          fontWeight: fontWeight.semibold,
          color: colors.textPrimary,
          marginBottom: spacing[2],
          lineHeight: 1.35,
        }}
      >
        {obj.title}
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 6,
          backgroundColor: colors.neutral[100],
          borderRadius: '20px',
          overflow: 'hidden',
          marginBottom: spacing[2],
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            backgroundColor: statusColor,
            borderRadius: '20px',
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '10px',
          color: colors.textSecondary,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        <span>{obj.done}/{obj.total} tasks</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Avatar id={obj.ownerId} size={16} />
          {obj.status === 'on_track' ? 'On track' : 'At risk'}
        </span>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PillarMockup() {
  // The "selected" task whose detail panel is shown
  const selectedTask = TASKS.find((t) => t.id === 't5')!;

  return (
    <div style={{ maxWidth: 1380 }} className="animate-page-enter">
      <MockupBanner />

      {/* Page header */}
      <div style={{ marginBottom: spacing[5] }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[1] }}>
          <div
            style={{
              width: 36, height: 36, borderRadius: borderRadius.md,
              backgroundColor: PILLAR_STYLE.operations.bg,
              color: PILLAR_STYLE.operations.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Settings size={18} />
          </div>
          <h1 style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold, margin: 0, color: colors.textPrimary }}>
            Operations
          </h1>
          <span style={{ fontSize: fontSize.body, color: colors.textSecondary, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
            · 11 tasks · 3 objectives
          </span>
        </div>
        <p style={{ fontSize: fontSize.subheadline, color: colors.textSecondary, margin: 0, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
          Internal ops & admin — hiring, legal, finance, vendors, IT.
        </p>
      </div>

      {/* Tabs + view controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: spacing[4],
          borderBottom: `1px solid ${colors.neutral[200]}`,
          paddingBottom: spacing[3],
        }}
      >
        <div style={{ display: 'flex', gap: spacing[5] }}>
          {['Board', 'List', 'Timeline'].map((t) => (
            <button
              key={t}
              style={{
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.semibold,
                color: t === 'Board' ? colors.primary.brand : colors.textSecondary,
                borderBottom: t === 'Board' ? `2px solid ${colors.primary.brand}` : '2px solid transparent',
                padding: `0 0 ${spacing[3]} 0`,
                marginBottom: `-${spacing[3]}`,
                background: 'none', border: 'none', cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
          <Filter size={13} color={colors.textSecondary} />
          <FilterChip label="Anyone" />
          <FilterChip label="All status" />
          <FilterChip label="All priority" />
          <FilterChip label="Any due" active />
        </div>
      </div>

      {/* Main: kanban + detail panel + objectives rail */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: spacing[5], alignItems: 'flex-start' }}>
        {/* Kanban + Detail panel */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: spacing[4] }}>
          {/* Kanban */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: spacing[3] }}>
            {STATUSES.map((status) => {
              const items = TASKS.filter((t) => t.status === status);
              return (
                <div key={status} style={{ display: 'flex', flexDirection: 'column', gap: spacing[2] }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: `${spacing[2]} ${spacing[2]}`,
                      borderBottom: `2px solid ${STATUS_STYLE[status].dot}`,
                      marginBottom: spacing[1],
                    }}
                  >
                    <StatusPill status={status} />
                    <span style={{ fontSize: '11px', color: colors.textSecondary, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
                      {items.length}
                    </span>
                  </div>
                  {items.map((task) => (
                    <TaskCard key={task.id} task={task} selected={task.id === selectedTask.id} />
                  ))}
                  <button
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center',
                      padding: spacing[2], fontSize: '11px', color: colors.textSecondary,
                      backgroundColor: 'transparent',
                      border: `1px dashed ${colors.neutral[200]}`,
                      borderRadius: borderRadius.md,
                      cursor: 'pointer',
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    <Plus size={11} /> Add
                  </button>
                </div>
              );
            })}
          </div>

          {/* Task detail panel */}
          <div
            style={{
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.lg,
              boxShadow: shadows.card,
              padding: spacing[5],
              alignSelf: 'flex-start',
              position: 'sticky',
              top: spacing[6],
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing[3] }}>
              <StatusPill status="in_progress" size="md" />
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: colors.neutral[400] }}>
                <X size={16} />
              </button>
            </div>

            <h2
              style={{
                fontSize: fontSize.title2,
                fontWeight: fontWeight.semibold,
                color: colors.textPrimary,
                margin: 0,
                marginBottom: spacing[4],
                lineHeight: 1.3,
              }}
            >
              {selectedTask.title}
            </h2>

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
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: colors.textPrimary, fontWeight: fontWeight.medium }}>
                <Avatar id={selectedTask.assigneeId} size={18} /> Sam
              </span>

              <span style={{ color: colors.textSecondary }}>Due</span>
              <span style={{ color: colors.warning, fontWeight: fontWeight.semibold, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Calendar size={11} /> May 24 (Sat)
              </span>

              <span style={{ color: colors.textSecondary }}>Priority</span>
              <span><PriorityBadge priority="P0" /></span>

              <span style={{ color: colors.textSecondary }}>Objective</span>
              <span style={{ color: colors.primary.brand, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Target size={11} /> Fund II admin setup
              </span>

              <span style={{ color: colors.textSecondary }}>Watchers</span>
              <AvatarStack ids={['david', 'samuel-l']} size={18} />
            </div>

            {/* Description */}
            <div style={{ marginBottom: spacing[5] }}>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: fontWeight.bold,
                  color: colors.textSecondary,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: spacing[2],
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                Description
              </div>
              <p
                style={{
                  fontSize: fontSize.footnote,
                  color: colors.textPrimary,
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                Landlord has lease ready — counsel reviewing the assignment clause and personal-guarantee terms. Need David&apos;s sign-off on the deposit structure before we counter-sign.
              </p>
            </div>

            {/* Comments */}
            <div style={{ marginBottom: spacing[4] }}>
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
                Comments · 7
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[3] }}>
                <div style={{ display: 'flex', gap: spacing[2] }}>
                  <Avatar id="david" size={26} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
                      <strong style={{ fontSize: fontSize.caption, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>David</strong>
                      <span style={{ fontSize: '10px', color: colors.neutral[400], fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>2h ago</span>
                    </div>
                    <p style={{ fontSize: fontSize.footnote, color: colors.textPrimary, margin: 0, lineHeight: 1.5 }}>
                      Deposit structure looks fine to me. <span style={{ color: colors.primary.brand, fontWeight: fontWeight.semibold, backgroundColor: `${colors.primary.brand}12`, padding: '0 4px', borderRadius: 3 }}>@sam</span> ready to counter-sign on your end?
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: spacing[2] }}>
                  <Avatar id="sam" size={26} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
                      <strong style={{ fontSize: fontSize.caption, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>Sam</strong>
                      <span style={{ fontSize: '10px', color: colors.neutral[400], fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>1h ago</span>
                    </div>
                    <p style={{ fontSize: fontSize.footnote, color: colors.textPrimary, margin: 0, lineHeight: 1.5 }}>
                      Waiting on the redlined assignment clause from counsel. Should be back this afternoon — will counter-sign today.
                    </p>
                  </div>
                </div>
              </div>

              {/* Composer */}
              <div
                style={{
                  marginTop: spacing[4],
                  padding: spacing[3],
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: borderRadius.md,
                  backgroundColor: colors.neutral[50],
                }}
              >
                <div
                  style={{
                    fontSize: fontSize.footnote,
                    color: colors.neutral[400],
                    fontStyle: 'italic',
                    marginBottom: spacing[3],
                    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                  }}
                >
                  Write a comment… (type @ to mention someone)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: spacing[2], color: colors.neutral[400] }}>
                    <AtSign size={14} />
                    <Paperclip size={14} />
                  </div>
                  <button
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '5px 10px', fontSize: '11px', fontWeight: fontWeight.semibold,
                      color: colors.white, backgroundColor: colors.primary.brand,
                      border: 'none', borderRadius: '6px', cursor: 'pointer',
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    <Send size={11} /> Send
                  </button>
                </div>
              </div>
            </div>

            {/* Activity */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '10px',
                  fontWeight: fontWeight.bold,
                  color: colors.textSecondary,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: spacing[2],
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                <Activity size={11} /> Activity
              </div>
              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: 'none',
                  fontSize: '11px',
                  color: colors.textSecondary,
                  lineHeight: 1.7,
                  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                }}
              >
                <li><strong style={{ color: colors.textPrimary, fontWeight: fontWeight.semibold }}>JD</strong> changed status to In Progress · 4h ago</li>
                <li><strong style={{ color: colors.textPrimary, fontWeight: fontWeight.semibold }}>David</strong> assigned to Sam · 1d ago</li>
                <li><strong style={{ color: colors.textPrimary, fontWeight: fontWeight.semibold }}>Sam</strong> created this task · 2d ago</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Right rail: Objectives */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[3] }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '11px',
              fontWeight: fontWeight.bold,
              color: colors.textSecondary,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            <Target size={12} /> Objectives in this pillar
          </div>
          {OBJECTIVES.map((o) => <ObjectiveCard key={o.id} obj={o} />)}

          {/* Quick stats */}
          <div
            style={{
              marginTop: spacing[4],
              padding: spacing[4],
              backgroundColor: colors.primary.brand,
              color: colors.white,
              borderRadius: borderRadius.lg,
            }}
          >
            <div style={{ fontSize: '10px', letterSpacing: '0.8px', textTransform: 'uppercase', opacity: 0.7, marginBottom: spacing[3], fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontWeight: fontWeight.bold }}>
              This week in Operations
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[3] }}>
              <div>
                <div style={{ fontSize: fontSize.title2, fontWeight: fontWeight.bold }}>3</div>
                <div style={{ fontSize: '10px', opacity: 0.8, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>completed</div>
              </div>
              <div>
                <div style={{ fontSize: fontSize.title2, fontWeight: fontWeight.bold, color: colors.accent }}>1</div>
                <div style={{ fontSize: '10px', opacity: 0.8, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>blocked</div>
              </div>
              <div>
                <div style={{ fontSize: fontSize.title2, fontWeight: fontWeight.bold }}>7</div>
                <div style={{ fontSize: '10px', opacity: 0.8, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>added</div>
              </div>
              <div>
                <div style={{ fontSize: fontSize.title2, fontWeight: fontWeight.bold }}>2</div>
                <div style={{ fontSize: '10px', opacity: 0.8, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>overdue</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

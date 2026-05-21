'use client';

import {
  Sun, AtSign, Flame, MessageCircle, Calendar,
  ArrowRight, Plus, Command, CheckCircle2, Circle,
} from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';
import { Avatar } from '../_Avatar';
import { MockupBanner } from '../_MockupBanner';
import { PILLAR_STYLE } from '../_mock';

// ─── Mock data ────────────────────────────────────────────────────────────────

const ME = 'sam';
const TODAY = 'Wed, May 20';

const OVERDUE = [
  { id: 't1', title: 'Send Q1 LP update — Fund II',                pillar: 'fundraising', due: 'Yesterday', comments: 4 },
];

const TODAY_TASKS = [
  { id: 't2', title: 'Review Affinity note on Polymath Robotics',   pillar: 'engage',     due: 'Today',    comments: 1 },
  { id: 't3', title: 'CompanyX term sheet redline — return by EOD', pillar: 'commit',     due: 'Today',    comments: 7 },
  { id: 't4', title: 'Renew SOC2 vendor contract',                  pillar: 'operations', due: 'Today',    comments: 0 },
];

const THIS_WEEK = [
  { id: 't5', title: 'Coffee with Pareto founder (intro from David)', pillar: 'engage',     due: 'Thu May 22',  comments: 0 },
  { id: 't6', title: 'Board prep — Halen M&A discussion',             pillar: 'accelerate', due: 'Fri May 23',  comments: 3 },
  { id: 't7', title: 'Sign incorporation docs (legal)',               pillar: 'operations', due: 'Fri May 23',  comments: 1 },
  { id: 't8', title: 'Approve June marketing budget',                 pillar: 'operations', due: 'Sun May 25',  comments: 0 },
  { id: 't9', title: 'Sourcing review with David',                    pillar: 'discover',   due: 'Sun May 25',  comments: 2 },
];

const ACTIVITY = [
  { actor: 'david',    text: 'completed', target: 'Q2 KPI dashboard for LPs',              when: '2h ago',  pillar: 'fundraising' },
  { actor: 'jd',       text: '@mentioned you on', target: 'CompanyX term sheet redline',   when: '4h ago',  pillar: 'commit', mention: true },
  { actor: 'samuel-l', text: 'added 3 tasks to', target: 'Operations',                     when: '6h ago',  pillar: 'operations' },
  { actor: 'david',    text: 'assigned you',     target: 'Coffee with Pareto founder',     when: 'Yesterday', pillar: 'engage' },
  { actor: 'jd',       text: 'changed status to In Progress on', target: 'Polymath DD memo', when: 'Yesterday', pillar: 'commit' },
  { actor: 'sam',      text: 'completed',        target: 'Pareto intro to Mark Roberge',   when: '2d ago',   pillar: 'engage' },
];

// ─── Components ───────────────────────────────────────────────────────────────

function PillarPill({ pillar }: { pillar: string }) {
  const s = PILLAR_STYLE[pillar as keyof typeof PILLAR_STYLE];
  return (
    <span
      style={{
        fontSize: '10px',
        fontWeight: fontWeight.semibold,
        color: s.color,
        backgroundColor: s.bg,
        padding: '2px 7px',
        borderRadius: borderRadius.sm,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        letterSpacing: '0.2px',
      }}
    >
      {s.label}
    </span>
  );
}

function TaskRow({ task, overdue = false }: { task: typeof TODAY_TASKS[number]; overdue?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing[3],
        padding: `${spacing[3]} ${spacing[4]}`,
        backgroundColor: colors.white,
        border: `1px solid ${colors.neutral[200]}`,
        borderLeft: overdue ? `3px solid ${colors.error}` : `1px solid ${colors.neutral[200]}`,
        borderRadius: borderRadius.md,
      }}
    >
      <Circle size={16} color={colors.neutral[300]} strokeWidth={2} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: fontSize.footnote,
            color: colors.textPrimary,
            marginBottom: 2,
          }}
        >
          {task.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
          <PillarPill pillar={task.pillar} />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: '10px',
              color: overdue ? colors.error : colors.textSecondary,
              fontWeight: overdue ? fontWeight.semibold : fontWeight.regular,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            <Calendar size={10} /> {task.due}
          </span>
          {task.comments > 0 && (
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
              <MessageCircle size={10} /> {task.comments}
            </span>
          )}
        </div>
      </div>
      <Avatar id={ME} size={22} />
    </div>
  );
}

function Section({ title, count, children, accent }: {
  title: string; count: number; children: React.ReactNode; accent?: string;
}) {
  return (
    <div style={{ marginBottom: spacing[6] }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
          marginBottom: spacing[3],
        }}
      >
        <span
          style={{
            fontSize: fontSize.caption,
            fontWeight: fontWeight.bold,
            color: accent ?? colors.textSecondary,
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          {title}
        </span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: fontWeight.bold,
            color: colors.textSecondary,
            backgroundColor: colors.neutral[100],
            borderRadius: '20px',
            padding: '1px 7px',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          {count}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[2] }}>
        {children}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MyDayMockup() {
  return (
    <div style={{ maxWidth: 1240 }} className="animate-page-enter">
      <MockupBanner />

      {/* Hero */}
      <div style={{ marginBottom: spacing[10] }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[3],
            marginBottom: spacing[2],
          }}
        >
          <Sun size={22} color={colors.primary.brand} />
          <h1
            style={{
              fontSize: fontSize.largeTitle,
              fontWeight: fontWeight.bold,
              color: colors.textPrimary,
              margin: 0,
            }}
          >
            Good morning, Sam
          </h1>
          <span
            style={{
              fontSize: fontSize.body,
              color: colors.textSecondary,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            · {TODAY}
          </span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[5],
            fontSize: fontSize.subheadline,
            color: colors.textSecondary,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Flame size={14} color={colors.error} />
            <strong style={{ color: colors.error, fontWeight: fontWeight.bold }}>{OVERDUE.length}</strong> overdue
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} color={colors.warning} />
            <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>{TODAY_TASKS.length}</strong> due today
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <AtSign size={14} color={colors.primary.brand} />
            <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>2</strong> mentions
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} color={colors.success} />
            <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.bold }}>4</strong> done this week
          </span>
        </div>
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: spacing[8] }}>
        {/* LEFT: Today */}
        <div>
          <Section title="Overdue" count={OVERDUE.length} accent={colors.error}>
            {OVERDUE.map((t) => <TaskRow key={t.id} task={t} overdue />)}
          </Section>

          <Section title="Due today" count={TODAY_TASKS.length} accent={colors.warning}>
            {TODAY_TASKS.map((t) => <TaskRow key={t.id} task={t} />)}
          </Section>

          <Section title="This week" count={THIS_WEEK.length}>
            {THIS_WEEK.map((t) => <TaskRow key={t.id} task={t} />)}
          </Section>

          {/* Quick add */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: spacing[2],
              padding: `${spacing[3]} ${spacing[4]}`,
              backgroundColor: colors.primary.brand,
              borderRadius: borderRadius.md,
              color: colors.white,
              cursor: 'pointer',
              boxShadow: shadows.brandGlow,
            }}
          >
            <Plus size={16} />
            <span style={{ fontSize: fontSize.footnote, fontWeight: fontWeight.semibold }}>
              Quick add a task…
            </span>
            <span
              style={{
                marginLeft: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '11px',
                opacity: 0.7,
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              <Command size={11} /> K
            </span>
          </div>
        </div>

        {/* RIGHT: Activity feed */}
        <div>
          <div
            style={{
              fontSize: fontSize.caption,
              fontWeight: fontWeight.bold,
              color: colors.textSecondary,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              marginBottom: spacing[4],
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            Activity
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[4] }}>
            {ACTIVITY.map((a, i) => (
              <div key={i} style={{ display: 'flex', gap: spacing[3] }}>
                <Avatar id={a.actor} size={28} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: fontSize.footnote,
                      color: colors.textPrimary,
                      lineHeight: 1.5,
                    }}
                  >
                    <strong style={{ fontWeight: fontWeight.semibold }}>
                      {a.actor === 'samuel-l' ? 'Samuel L.' : a.actor[0].toUpperCase() + a.actor.slice(1)}
                    </strong>{' '}
                    <span style={{ color: a.mention ? colors.primary.brand : colors.textSecondary }}>
                      {a.text}
                    </span>{' '}
                    <span style={{ fontWeight: fontWeight.medium }}>{a.target}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: spacing[2],
                      marginTop: 4,
                      fontSize: '10px',
                      color: colors.neutral[400],
                      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
                    }}
                  >
                    <PillarPill pillar={a.pillar} />
                    <span>· {a.when}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* "See all" */}
          <button
            style={{
              marginTop: spacing[6],
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: fontSize.caption,
              color: colors.primary.brand,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              fontWeight: fontWeight.semibold,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            See all activity <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import {
  Target, ChevronDown, Plus, Calendar,
  TrendingUp, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';
import { Avatar } from '../_Avatar';
import { MockupBanner } from '../_MockupBanner';
import { PILLAR_STYLE, type PillarId } from '../_mock';

// ─── Mock data ────────────────────────────────────────────────────────────────

type ObjectiveStatus = 'on_track' | 'at_risk' | 'off_track' | 'done';

type Objective = {
  id: string;
  title: string;
  description: string;
  pillar: PillarId;
  ownerId: string;
  contributorIds: string[];
  total: number;
  done: number;
  status: ObjectiveStatus;
  targetDate: string;
};

const OBJECTIVES: Objective[] = [
  {
    id: 'o1',
    title: 'Build proprietary deal flow in industrial AI',
    description: 'Source 50 industrial-AI startups, get into 10 actively-fundraising rounds.',
    pillar: 'discover',
    ownerId: 'david',
    contributorIds: ['sam'],
    total: 14, done: 9,
    status: 'on_track',
    targetDate: 'Sep 30',
  },
  {
    id: 'o2',
    title: 'Close two new Fund II investments',
    description: '$2-5M checks. At least one industrial / digital-health.',
    pillar: 'commit',
    ownerId: 'samuel-l',
    contributorIds: ['sam', 'david'],
    total: 22, done: 12,
    status: 'on_track',
    targetDate: 'Sep 30',
  },
  {
    id: 'o3',
    title: 'Operational compliance — SOC2 + insurance',
    description: 'SOC2 Type I, D&O renewal, employment law updates.',
    pillar: 'operations',
    ownerId: 'samuel-l',
    contributorIds: ['sam'],
    total: 8, done: 3,
    status: 'on_track',
    targetDate: 'Aug 15',
  },
  {
    id: 'o4',
    title: 'Fund II admin setup',
    description: 'Carta cap table, bookkeeping firm, office lease, MS 365 migration.',
    pillar: 'operations',
    ownerId: 'sam',
    contributorIds: ['samuel-l', 'david'],
    total: 12, done: 4,
    status: 'at_risk',
    targetDate: 'Jul 31',
  },
  {
    id: 'o5',
    title: '5 portfolio cos to Series A',
    description: 'Active GTM support, hiring intros, board prep for 5 named companies.',
    pillar: 'accelerate',
    ownerId: 'jd',
    contributorIds: ['sam'],
    total: 28, done: 11,
    status: 'at_risk',
    targetDate: 'Dec 31',
  },
  {
    id: 'o6',
    title: 'Fund II first close — $50M',
    description: '15 LP commits signed. LPAC formed.',
    pillar: 'fundraising',
    ownerId: 'sam',
    contributorIds: ['david'],
    total: 18, done: 14,
    status: 'on_track',
    targetDate: 'Jul 15',
  },
];

const STATUS_META: Record<ObjectiveStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  on_track:  { label: 'On track',  color: colors.success, bg: '#D1FAE5', icon: TrendingUp    },
  at_risk:   { label: 'At risk',   color: colors.warning, bg: '#FEF3C7', icon: AlertTriangle },
  off_track: { label: 'Off track', color: colors.error,   bg: '#FEE2E2', icon: AlertTriangle },
  done:      { label: 'Done',      color: '#1F4D1F',      bg: colors.accent, icon: CheckCircle2 },
};

// ─── Components ───────────────────────────────────────────────────────────────

function PillarPill({ pillar }: { pillar: PillarId }) {
  const s = PILLAR_STYLE[pillar];
  return (
    <span
      style={{
        fontSize: '10px',
        fontWeight: fontWeight.semibold,
        color: s.color,
        backgroundColor: s.bg,
        padding: '2px 8px',
        borderRadius: borderRadius.sm,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {s.label}
    </span>
  );
}

function StatusBadge({ status }: { status: ObjectiveStatus }) {
  const s = STATUS_META[status];
  const Icon = s.icon;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: '11px',
        fontWeight: fontWeight.semibold,
        color: s.color,
        backgroundColor: s.bg,
        padding: '3px 9px',
        borderRadius: '20px',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      <Icon size={11} /> {s.label}
    </span>
  );
}

function ObjectiveCard({ o }: { o: Objective }) {
  const pct = Math.round((o.done / o.total) * 100);
  const barColor = STATUS_META[o.status].color;

  return (
    <div
      style={{
        padding: spacing[5],
        backgroundColor: colors.white,
        border: `1px solid ${colors.neutral[200]}`,
        borderRadius: borderRadius.lg,
        boxShadow: shadows.subtle,
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'all 150ms',
      }}
    >
      {/* Top row: pillar + status */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing[3] }}>
        <PillarPill pillar={o.pillar} />
        <StatusBadge status={o.status} />
      </div>

      {/* Title */}
      <h3
        style={{
          fontSize: fontSize.title3,
          fontWeight: fontWeight.semibold,
          color: colors.textPrimary,
          margin: 0,
          marginBottom: spacing[2],
          lineHeight: 1.3,
        }}
      >
        {o.title}
      </h3>

      {/* Description */}
      <p
        style={{
          fontSize: fontSize.footnote,
          color: colors.textSecondary,
          lineHeight: 1.5,
          margin: 0,
          marginBottom: spacing[4],
          flex: 1,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        {o.description}
      </p>

      {/* Progress */}
      <div style={{ marginBottom: spacing[3] }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: spacing[2],
          }}
        >
          <span style={{ fontSize: fontSize.caption, color: colors.textSecondary, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
            {o.done} / {o.total} tasks
          </span>
          <span
            style={{
              fontSize: fontSize.title3,
              fontWeight: fontWeight.bold,
              color: colors.textPrimary,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            {pct}%
          </span>
        </div>
        <div
          style={{
            height: 8,
            backgroundColor: colors.neutral[100],
            borderRadius: '20px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              backgroundColor: barColor,
              borderRadius: '20px',
            }}
          />
        </div>
      </div>

      {/* Footer: owner + target date */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: spacing[3],
          borderTop: `1px solid ${colors.neutral[100]}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Avatar id={o.ownerId} size={22} />
          {o.contributorIds.map((id) => (
            <div key={id} style={{ marginLeft: -8 }}>
              <Avatar id={id} size={20} />
            </div>
          ))}
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: fontSize.caption,
            color: colors.textSecondary,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <Calendar size={11} /> {o.targetDate}
        </span>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ObjectivesMockup() {
  const onTrack = OBJECTIVES.filter((o) => o.status === 'on_track').length;
  const atRisk  = OBJECTIVES.filter((o) => o.status === 'at_risk').length;
  const totalDone  = OBJECTIVES.reduce((s, o) => s + o.done, 0);
  const totalTotal = OBJECTIVES.reduce((s, o) => s + o.total, 0);

  return (
    <div style={{ maxWidth: 1240 }} className="animate-page-enter">
      <MockupBanner />

      {/* Header row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: spacing[8],
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[2] }}>
            <Target size={22} color={colors.primary.brand} />
            <h1 style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold, color: colors.textPrimary, margin: 0 }}>
              Objectives
            </h1>
            <button
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginLeft: spacing[4],
                padding: `${spacing[2]} ${spacing[3]}`,
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.semibold,
                color: colors.textPrimary,
                backgroundColor: colors.white,
                border: `1px solid ${colors.neutral[200]}`,
                borderRadius: borderRadius.md,
                cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              Q3 2026 <ChevronDown size={13} />
            </button>
          </div>
          <p style={{ fontSize: fontSize.subheadline, color: colors.textSecondary, margin: 0, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
            Quarterly goals — tasks roll up here. Every task in the app can link to an objective.
          </p>
        </div>

        <button
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: `${spacing[2]} ${spacing[4]}`,
            fontSize: fontSize.footnote,
            fontWeight: fontWeight.semibold,
            color: colors.white,
            backgroundColor: colors.primary.brand,
            border: 'none',
            borderRadius: borderRadius.md,
            cursor: 'pointer',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <Plus size={14} /> New objective
        </button>
      </div>

      {/* Summary strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: spacing[3],
          marginBottom: spacing[6],
        }}
      >
        {[
          { label: 'Active', value: OBJECTIVES.length, color: colors.textPrimary },
          { label: 'On track', value: onTrack, color: colors.success },
          { label: 'At risk',  value: atRisk,  color: colors.warning },
          { label: 'Overall progress', value: `${Math.round((totalDone / totalTotal) * 100)}%`, color: colors.primary.brand },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              padding: spacing[4],
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.md,
            }}
          >
            <div
              style={{
                fontSize: '10px',
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                color: colors.textSecondary,
                fontWeight: fontWeight.bold,
                marginBottom: 4,
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              {s.label}
            </div>
            <div style={{ fontSize: fontSize.title1, fontWeight: fontWeight.bold, color: s.color }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Objectives grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[4] }}>
        {OBJECTIVES.map((o) => <ObjectiveCard key={o.id} o={o} />)}
      </div>
    </div>
  );
}

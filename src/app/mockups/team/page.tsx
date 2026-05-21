'use client';

import { Users, TrendingUp, AlertTriangle, CheckCircle2, Activity } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';
import { Avatar } from '../_Avatar';
import { MockupBanner } from '../_MockupBanner';
import { PILLAR_STYLE, type PillarId } from '../_mock';

// ─── Mock data ────────────────────────────────────────────────────────────────

type PersonStats = {
  id: string;
  open: number;
  overdue: number;
  doneThisWeek: number;
  inProgress: number;
  // Distribution of OPEN+IN_PROGRESS work across pillars (counts)
  distribution: Partial<Record<PillarId, number>>;
};

const STATS: PersonStats[] = [
  {
    id: 'sam',
    open: 14, overdue: 2, doneThisWeek: 7, inProgress: 5,
    distribution: { fundraising: 6, operations: 5, commit: 4, engage: 4 },
  },
  {
    id: 'david',
    open: 9, overdue: 0, doneThisWeek: 6, inProgress: 3,
    distribution: { discover: 7, operations: 2, accelerate: 3 },
  },
  {
    id: 'jd',
    open: 18, overdue: 4, doneThisWeek: 5, inProgress: 7,
    distribution: { accelerate: 12, engage: 6, commit: 4, discover: 3 },
  },
  {
    id: 'samuel-l',
    open: 11, overdue: 1, doneThisWeek: 4, inProgress: 4,
    distribution: { commit: 7, operations: 4, fundraising: 2, accelerate: 2 },
  },
];

const NAMES: Record<string, string> = {
  sam: 'Sam Jobin',
  david: 'David Charbonneau',
  jd: 'JD St-Martin',
  'samuel-l': 'Samuel Lariviere',
};

const ROLES: Record<string, string> = {
  sam: 'GP · Fund II Lead',
  david: 'GP · Sourcing Lead',
  jd: 'Investor · Portfolio',
  'samuel-l': 'Investor · DD & Ops',
};

// ─── Components ───────────────────────────────────────────────────────────────

function StatTile({ value, label, color, icon: Icon }: {
  value: number; label: string; color: string; icon: React.ElementType;
}) {
  return (
    <div
      style={{
        padding: `${spacing[3]} ${spacing[3]}`,
        backgroundColor: colors.neutral[50],
        borderRadius: borderRadius.md,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          fontSize: '10px',
          letterSpacing: '0.5px',
          textTransform: 'uppercase',
          color: colors.textSecondary,
          fontWeight: fontWeight.semibold,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          marginBottom: 2,
        }}
      >
        <Icon size={10} /> {label}
      </div>
      <div
        style={{
          fontSize: fontSize.title2,
          fontWeight: fontWeight.bold,
          color: value === 0 ? colors.neutral[400] : color,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function DistributionBar({ dist }: { dist: PersonStats['distribution'] }) {
  const total = Object.values(dist).reduce((sum, v) => sum + (v ?? 0), 0);
  const entries = Object.entries(dist).sort(([, a], [, b]) => (b ?? 0) - (a ?? 0));

  return (
    <div>
      <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', marginBottom: spacing[2] }}>
        {entries.map(([pillar, count]) => {
          const s = PILLAR_STYLE[pillar as PillarId];
          const pct = ((count ?? 0) / total) * 100;
          return (
            <div
              key={pillar}
              title={`${s.label}: ${count}`}
              style={{
                width: `${pct}%`,
                backgroundColor: s.color,
              }}
            />
          );
        })}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: `${spacing[1]} ${spacing[3]}` }}>
        {entries.map(([pillar, count]) => {
          const s = PILLAR_STYLE[pillar as PillarId];
          return (
            <span
              key={pillar}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontSize: '10px',
                color: colors.textSecondary,
                fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: s.color }} />
              {s.label} · <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.semibold }}>{count}</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function PersonCard({ p }: { p: PersonStats }) {
  const total = Object.values(p.distribution).reduce((s, v) => s + (v ?? 0), 0);
  const overloaded = p.open > 15 || p.overdue >= 3;
  const completion = p.doneThisWeek / (p.doneThisWeek + p.open);

  return (
    <div
      style={{
        padding: spacing[5],
        backgroundColor: colors.white,
        border: `1px solid ${overloaded ? `${colors.error}50` : colors.neutral[200]}`,
        borderRadius: borderRadius.lg,
        boxShadow: shadows.subtle,
      }}
    >
      {/* Person header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[4] }}>
        <Avatar id={p.id} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: fontSize.title3, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>
            {NAMES[p.id]}
          </div>
          <div style={{ fontSize: fontSize.caption, color: colors.textSecondary, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
            {ROLES[p.id]}
          </div>
        </div>
        {overloaded && (
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: '10px', fontWeight: fontWeight.bold,
              color: colors.error,
              backgroundColor: `${colors.error}15`,
              padding: '3px 8px',
              borderRadius: '20px',
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            }}
          >
            <AlertTriangle size={10} /> Heavy load
          </span>
        )}
      </div>

      {/* Stat tiles */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: spacing[2],
          marginBottom: spacing[4],
        }}
      >
        <StatTile value={p.open}         label="Open"         color={colors.textPrimary}   icon={TrendingUp} />
        <StatTile value={p.inProgress}   label="In Progress"  color={colors.warning}       icon={Activity}    />
        <StatTile value={p.overdue}      label="Overdue"      color={colors.error}         icon={AlertTriangle}/>
        <StatTile value={p.doneThisWeek} label="Done 7d"      color={colors.success}       icon={CheckCircle2}/>
      </div>

      {/* Throughput */}
      <div
        style={{
          fontSize: '11px',
          color: colors.textSecondary,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          marginBottom: spacing[3],
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>Throughput last 7d</span>
        <strong style={{ color: colors.textPrimary, fontWeight: fontWeight.semibold }}>
          {Math.round(completion * 100)}% completion rate
        </strong>
      </div>

      {/* Pillar distribution */}
      <div
        style={{
          paddingTop: spacing[4],
          borderTop: `1px solid ${colors.neutral[100]}`,
        }}
      >
        <div
          style={{
            fontSize: '10px',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
            color: colors.textSecondary,
            fontWeight: fontWeight.bold,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            marginBottom: spacing[3],
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>Where their work lives</span>
          <span>{total} active</span>
        </div>
        <DistributionBar dist={p.distribution} />
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TeamMockup() {
  const totalOpen     = STATS.reduce((s, p) => s + p.open, 0);
  const totalOverdue  = STATS.reduce((s, p) => s + p.overdue, 0);
  const totalDoneWeek = STATS.reduce((s, p) => s + p.doneThisWeek, 0);

  return (
    <div style={{ maxWidth: 1240 }} className="animate-page-enter">
      <MockupBanner />

      {/* Header */}
      <div style={{ marginBottom: spacing[8] }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[2] }}>
          <Users size={22} color={colors.primary.brand} />
          <h1 style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold, color: colors.textPrimary, margin: 0 }}>
            Team
          </h1>
        </div>
        <p style={{ fontSize: fontSize.subheadline, color: colors.textSecondary, margin: 0, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
          Who&apos;s carrying what. Click a person to filter the rest of the app to their work.
        </p>
      </div>

      {/* Team-level summary strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: spacing[3],
          marginBottom: spacing[6],
          padding: spacing[5],
          backgroundColor: colors.primary.brand,
          color: colors.white,
          borderRadius: borderRadius.lg,
        }}
      >
        <div>
          <div style={{ fontSize: '10px', letterSpacing: '0.8px', textTransform: 'uppercase', opacity: 0.7, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontWeight: fontWeight.bold, marginBottom: 4 }}>
            Open across team
          </div>
          <div style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold }}>{totalOpen}</div>
        </div>
        <div>
          <div style={{ fontSize: '10px', letterSpacing: '0.8px', textTransform: 'uppercase', opacity: 0.7, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontWeight: fontWeight.bold, marginBottom: 4 }}>
            Overdue
          </div>
          <div style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold, color: '#FCA5A5' }}>{totalOverdue}</div>
        </div>
        <div>
          <div style={{ fontSize: '10px', letterSpacing: '0.8px', textTransform: 'uppercase', opacity: 0.7, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontWeight: fontWeight.bold, marginBottom: 4 }}>
            Done this week
          </div>
          <div style={{ fontSize: fontSize.largeTitle, fontWeight: fontWeight.bold, color: colors.accent }}>{totalDoneWeek}</div>
        </div>
        <div>
          <div style={{ fontSize: '10px', letterSpacing: '0.8px', textTransform: 'uppercase', opacity: 0.7, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontWeight: fontWeight.bold, marginBottom: 4 }}>
            Capacity flag
          </div>
          <div style={{ fontSize: fontSize.body, fontWeight: fontWeight.semibold, marginTop: 12, fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}>
            JD overloaded · 4 overdue
          </div>
        </div>
      </div>

      {/* Person cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[5] }}>
        {STATS.map((p) => <PersonCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}

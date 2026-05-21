'use client';

import Link from 'next/link';
import { Sparkles, Sun, Layers, Target, Users } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';

const MOCKUPS = [
  {
    href: '/mockups/my-day',
    icon: Sun,
    title: 'My Day',
    summary: 'Personal home — your week at a glance, with activity feed and quick-add.',
    note: 'Replaces the current card-grid home page.',
  },
  {
    href: '/mockups/pillar',
    icon: Layers,
    title: 'Pillar page · Operations',
    summary: 'Kanban with 4 status columns + filter chips + linked objectives. Task detail panel open.',
    note: 'One page per pillar. This view is where most daily work happens.',
  },
  {
    href: '/mockups/objectives',
    icon: Target,
    title: 'Objectives',
    summary: 'Quarterly objectives with progress bars and linked-task counts. Period selector at top.',
    note: 'Lightweight OKRs — gives tasks something to roll up to.',
  },
  {
    href: '/mockups/team',
    icon: Users,
    title: 'Team',
    summary: 'Accountability rollup — open, overdue, done last 7d, and distribution across pillars per person.',
    note: 'Single page, scannable in 10 seconds. Click a person to filter the rest of the app.',
  },
];

export default function MockupsIndex() {
  return (
    <div style={{ maxWidth: 920 }} className="animate-page-enter">
      {/* Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
          padding: `${spacing[2]} ${spacing[3]}`,
          marginBottom: spacing[6],
          backgroundColor: colors.accent,
          color: colors.primary.brand,
          borderRadius: borderRadius.md,
          fontSize: fontSize.footnote,
          fontWeight: fontWeight.semibold,
          width: 'fit-content',
        }}
      >
        <Sparkles size={14} /> Proposed designs — not wired to real data
      </div>

      <h1
        style={{
          fontSize: fontSize.largeTitle,
          fontWeight: fontWeight.bold,
          color: colors.textPrimary,
          marginBottom: spacing[2],
        }}
      >
        UX evolution mockups
      </h1>
      <p
        style={{
          fontSize: fontSize.body,
          color: colors.textSecondary,
          marginBottom: spacing[8],
          maxWidth: 640,
          lineHeight: 1.55,
        }}
      >
        Four screens that show what Mission Control looks like after the
        CRM → team accountability shift. Brand tokens, layouts, and content
        are realistic — interactions are static.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[4] }}>
        {MOCKUPS.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            style={{
              display: 'block',
              padding: spacing[6],
              backgroundColor: colors.white,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.lg,
              textDecoration: 'none',
              transition: 'all 150ms',
              boxShadow: shadows.subtle,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = shadows.card;
              e.currentTarget.style.borderColor = colors.primary.brand;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = shadows.subtle;
              e.currentTarget.style.borderColor = colors.neutral[200];
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: borderRadius.md,
                backgroundColor: colors.primary.brand,
                color: colors.accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing[3],
              }}
            >
              <m.icon size={18} />
            </div>
            <div
              style={{
                fontSize: fontSize.title3,
                fontWeight: fontWeight.semibold,
                color: colors.textPrimary,
                marginBottom: spacing[1],
              }}
            >
              {m.title}
            </div>
            <div
              style={{
                fontSize: fontSize.footnote,
                color: colors.textSecondary,
                lineHeight: 1.5,
                marginBottom: spacing[3],
              }}
            >
              {m.summary}
            </div>
            <div
              style={{
                fontSize: fontSize.caption,
                color: colors.neutral[400],
                fontStyle: 'italic',
              }}
            >
              {m.note}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

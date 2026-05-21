import Link from 'next/link';
import { ArrowRight, Sun, Layers, Target, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Priorities } from '@/components/Priorities';
import { colors, spacing, fontSize, fontWeight } from '@/lib/tokens';

const pages = [
  {
    href: '/my-day',
    icon: Sun,
    title: 'My Day',
    description: 'Your overdue, due-today, and this-week tasks — plus an activity feed from the team.',
    cta: 'Open My Day',
  },
  {
    href: '/mockups/pillar',
    icon: Layers,
    title: 'Pillars',
    description: 'A kanban board per pillar — Discover, Engage, Commit, Accelerate, Fundraising, Operations.',
    cta: 'Open Pillars',
  },
  {
    href: '/mockups/objectives',
    icon: Target,
    title: 'Objectives',
    description: 'Quarterly objectives with progress bars. Tasks roll up here.',
    cta: 'Open Objectives',
  },
  {
    href: '/mockups/team',
    icon: Users,
    title: 'Team',
    description: 'Who is carrying what — open, overdue, completed, and where their work lives by pillar.',
    cta: 'Open Team',
  },
];

export default function HomePage() {
  return (
    <div style={{ maxWidth: '960px' }} className="animate-page-enter">
      <PageHeader
        title="Mission Control"
        subtitle="Boreal Ventures — team accountability tracker."
      />

      {/* Section nav cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[5], marginBottom: spacing[8] }}>
        {pages.map(({ href, icon: Icon, title, description, cta }) => (
          <Card key={href} hoverable>
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginBottom: spacing[3] }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  backgroundColor: colors.neutral[100],
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} color={colors.primary.brand} />
              </div>
              <h2 style={{ fontSize: fontSize.headline, fontWeight: fontWeight.semibold, margin: 0, color: colors.textPrimary }}>
                {title}
              </h2>
            </div>
            <p style={{ color: colors.textSecondary, margin: 0, fontSize: fontSize.callout, lineHeight: '1.5' }}>
              {description}
            </p>
            <Link
              href={href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: spacing[2],
                marginTop: spacing[4],
                color: colors.primary.brand,
                fontWeight: fontWeight.semibold,
                textDecoration: 'none',
                fontSize: fontSize.callout,
              }}
            >
              {cta} <ArrowRight size={15} />
            </Link>
          </Card>
        ))}
      </div>

      {/* Priorities — real data, kept while My Day is still a mockup */}
      <Priorities />
    </div>
  );
}

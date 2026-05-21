'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { SidePanel } from '@/components/ui/SidePanel';
import { Card } from '@/components/ui/Card';
import { DealNotesPanel } from '@/components/DealNotesPanel';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import { BOREAL_TEAM, findMember } from '@/lib/team';
import type { Deal } from '@/lib/affinity';
import type { DealOverride } from '@/app/api/deal-overrides/route';

// ─── Helpers ──────────────────────────────────────────────────────────────────

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  'Intro Call':    'info',
  'Under Review':  'warning',
  'Due Diligence': 'warning',
};

function statusVariant(s: string | null): BadgeVariant {
  return (s && STATUS_VARIANT[s]) || 'default';
}

function getIndustry(deal: Deal): string | null {
  if (deal.sector) return deal.sector;
  if (deal.industry && deal.industry.length > 0) return deal.industry[0];
  if (deal.vertical) return deal.vertical;
  return null;
}

function formatMoney(n: number | null): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString('en-US')}`;
}

function formatPct(n: number | null): string {
  if (n == null) return '—';
  return `${n > 0 ? '+' : ''}${n.toFixed(0)}%`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PipelinePage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['pipeline'],
    queryFn: async () => {
      const res = await fetch('/api/pipeline');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Failed to load pipeline');
      return body as { deals: Deal[] };
    },
  });

  const { data: overridesData } = useQuery({
    queryKey: ['deal-overrides'],
    queryFn: async () => {
      const res = await fetch('/api/deal-overrides');
      return res.json() as Promise<{ overrides: DealOverride[] }>;
    },
    staleTime: 30_000,
  });

  const overrideMap: Record<string, string | null> = {};
  for (const o of overridesData?.overrides ?? []) overrideMap[o.dealId] = o.ownerTeamId;

  const [selected, setSelected] = useState<Deal | null>(null);

  if (isLoading) {
    return <div style={{ padding: spacing[10], textAlign: 'center' }}><Spinner size={32} /></div>;
  }

  if (error) {
    return (
      <Card>
        <p style={{ color: colors.error, fontWeight: fontWeight.medium }}>{(error as Error).message}</p>
        <p style={{ color: colors.textSecondary, fontSize: fontSize.footnote, marginTop: spacing[2] }}>
          Add your Affinity API key to <code>.env.local</code> and restart the dev server.
        </p>
      </Card>
    );
  }

  const deals = data?.deals ?? [];

  return (
    <div style={{ maxWidth: '1200px' }} className="animate-page-enter">
      <PageHeader
        title="Pipeline"
        subtitle={`${deals.length} active deal${deals.length !== 1 ? 's' : ''} — intro call through due diligence`}
      />

      <Table<Deal>
        data={deals}
        onRowClick={(row) => setSelected(row)}
        columns={[
          {
            key: 'company',
            header: 'Company',
            sortable: true,
            render: (row) => (
              <span style={{ fontWeight: fontWeight.semibold, color: colors.textPrimary }}>{row.company}</span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (row) =>
              row.status ? (
                <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
              ) : (
                <span style={{ color: colors.textSecondary }}>—</span>
              ),
          },
          {
            key: 'sector',
            header: 'Industry',
            render: (row) => (
              <span style={{ color: colors.textSecondary, fontSize: fontSize.footnote }}>
                {getIndustry(row) ?? '—'}
              </span>
            ),
          },
          {
            key: 'arr',
            header: 'ARR',
            sortable: true,
            sortValue: (row) => row.arr ?? -1,
            render: (row) => (
              <span style={{ color: row.arr != null ? colors.textPrimary : colors.textSecondary }}>
                {formatMoney(row.arr)}
              </span>
            ),
          },
          {
            key: 'yoyGrowth',
            header: 'YoY',
            sortable: true,
            sortValue: (row) => row.yoyGrowth ?? -Infinity,
            render: (row) => {
              const pct = row.yoyGrowth;
              return (
                <span style={{ color: pct == null ? colors.textSecondary : pct >= 0 ? colors.success : colors.error, fontWeight: pct != null ? fontWeight.medium : fontWeight.regular }}>
                  {formatPct(pct)}
                </span>
              );
            },
          },
          {
            key: 'capitalRaised',
            header: 'Capital Raised',
            sortable: true,
            sortValue: (row) => row.capitalRaised ?? -1,
            render: (row) => (
              <span style={{ color: row.capitalRaised != null ? colors.textPrimary : colors.textSecondary }}>
                {formatMoney(row.capitalRaised)}
              </span>
            ),
          },
          {
            key: 'owners',
            header: 'Owner',
            render: (row) => <OwnerCell dealId={row.id as string} affinityOwners={row.owners as string[]} overrideMap={overrideMap} />,
          },
        ]}
      />

      <SidePanel
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.company}
        width="520px"
      >
        {selected && (
          <DealPanel
            deal={selected}
            overrideMap={overrideMap}
            onOverrideChanged={() => queryClient.invalidateQueries({ queryKey: ['deal-overrides'] })}
          />
        )}
      </SidePanel>
    </div>
  );
}

// ─── Owner cell (table) ───────────────────────────────────────────────────────

function OwnerCell({
  dealId,
  affinityOwners,
  overrideMap,
}: {
  dealId: string;
  affinityOwners: string[];
  overrideMap: Record<string, string | null>;
}) {
  if (dealId in overrideMap) {
    const teamId = overrideMap[dealId];
    if (!teamId) return <span style={{ color: colors.textSecondary, fontSize: fontSize.footnote }}>—</span>;
    const m = findMember(teamId);
    return m ? (
      <span style={{ display: 'flex', alignItems: 'center', gap: spacing[1] }}>
        <span style={{ width: 20, height: 20, borderRadius: '50%', backgroundColor: colors.primary.brand, color: colors.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: fontWeight.bold, flexShrink: 0 }}>
          {m.initials}
        </span>
        <span style={{ fontSize: fontSize.footnote, color: colors.textPrimary }}>{m.name}</span>
      </span>
    ) : null;
  }
  if (!affinityOwners || affinityOwners.length === 0) return <span style={{ color: colors.textSecondary, fontSize: fontSize.footnote }}>—</span>;
  return <span style={{ fontSize: fontSize.footnote, color: colors.textSecondary }}>{affinityOwners[0].split(' ')[0]}</span>;
}

// ─── Side panel ───────────────────────────────────────────────────────────────

function DealPanel({
  deal,
  overrideMap,
  onOverrideChanged,
}: {
  deal: Deal;
  overrideMap: Record<string, string | null>;
  onOverrideChanged: () => void;
}) {
  const industry = getIndustry(deal);
  const currentOverrideId = deal.id in overrideMap ? overrideMap[deal.id] : undefined;

  async function setOwner(teamId: string | null) {
    await fetch(`/api/deal-overrides?dealId=${encodeURIComponent(deal.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerTeamId: teamId }),
    });
    onOverrideChanged();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[6] }}>
      {/* Badges */}
      <div style={{ display: 'flex', gap: spacing[2], flexWrap: 'wrap' }}>
        {deal.status && <Badge variant={statusVariant(deal.status)}>{deal.status}</Badge>}
        {industry && <Badge variant="default">{industry}</Badge>}
        {deal.investmentRound && <Badge variant="default">{deal.investmentRound}</Badge>}
      </div>

      {/* Description */}
      {deal.description && (
        <div>
          <FieldLabel>Overview</FieldLabel>
          <p style={{ margin: 0, fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.6' }}>{deal.description}</p>
        </div>
      )}

      {/* KPI grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[5] }}>
        <Field label="ARR">{formatMoney(deal.arr)}</Field>
        <Field label="YoY Growth">
          <span style={{ color: deal.yoyGrowth == null ? colors.textPrimary : deal.yoyGrowth >= 0 ? colors.success : colors.error }}>
            {formatPct(deal.yoyGrowth)}
          </span>
        </Field>
        <Field label="Capital Raised">{formatMoney(deal.capitalRaised)}</Field>
        <Field label="Round Size">{formatMoney(deal.roundSize)}</Field>
        <Field label="Added">{formatDate(deal.dateAdded)}</Field>
        {deal.location && <Field label="Location">{deal.location}</Field>}
        {deal.domain && (
          <Field label="Website">
            <a href={`https://${deal.domain}`} target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: spacing[1], color: colors.primary.brand, textDecoration: 'none' }}>
              {deal.domain}<ExternalLink size={12} />
            </a>
          </Field>
        )}
      </div>

      {/* Owner picker */}
      <OwnerPicker
        currentOverrideId={currentOverrideId ?? null}
        affinityOwners={deal.owners}
        onSet={setOwner}
      />

      {/* Next steps */}
      {deal.nextSteps && (
        <div style={{ padding: spacing[4], backgroundColor: colors.neutral[50], borderRadius: '10px', border: `1px solid ${colors.neutral[200]}` }}>
          <FieldLabel>Next Steps</FieldLabel>
          <p style={{ margin: 0, fontSize: fontSize.callout, color: colors.textPrimary }}>{deal.nextSteps}</p>
        </div>
      )}

      {/* Divider */}
      <div style={{ borderTop: `1px solid ${colors.neutral[200]}` }} />

      {/* Notes */}
      <DealNotesPanel dealId={deal.id} />
    </div>
  );
}

// ─── Owner picker (side panel) ────────────────────────────────────────────────

function OwnerPicker({
  currentOverrideId,
  affinityOwners,
  onSet,
}: {
  currentOverrideId: string | null;
  affinityOwners: string[];
  onSet: (teamId: string | null) => void;
}) {
  return (
    <div>
      <FieldLabel>Owner</FieldLabel>
      <div style={{ display: 'flex', gap: spacing[2], flexWrap: 'wrap', marginTop: spacing[2] }}>
        {BOREAL_TEAM.map((m) => {
          const active = currentOverrideId === m.id;
          return (
            <button
              key={m.id}
              onClick={() => onSet(active ? null : m.id)}
              title={m.fullName}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[3]}`,
                borderRadius: borderRadius.full,
                border: `1px solid ${active ? colors.primary.brand : colors.neutral[200]}`,
                cursor: 'pointer',
                fontSize: fontSize.caption,
                fontWeight: active ? fontWeight.semibold : fontWeight.regular,
                backgroundColor: active ? `${colors.primary.brand}12` : 'transparent',
                color: active ? colors.primary.brand : colors.textSecondary,
                transition: '150ms',
              }}
            >
              <span style={{ width: 20, height: 20, borderRadius: '50%', backgroundColor: active ? colors.primary.brand : colors.neutral[200], color: active ? colors.white : colors.textSecondary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: fontWeight.bold, flexShrink: 0 }}>
                {m.initials}
              </span>
              {m.name}
            </button>
          );
        })}
      </div>
      {!currentOverrideId && affinityOwners.length > 0 && (
        <p style={{ margin: `${spacing[2]} 0 0`, fontSize: '11px', color: colors.neutral[400] }}>
          From Affinity: {affinityOwners.join(', ')}
        </p>
      )}
    </div>
  );
}

// ─── Field helpers ────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: fontSize.caption, fontWeight: fontWeight.semibold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: spacing[1] }}>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div style={{ fontSize: fontSize.callout, color: colors.textPrimary }}>{children}</div>
    </div>
  );
}

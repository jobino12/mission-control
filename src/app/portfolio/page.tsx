'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Mail, Phone, Calendar, FileText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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
import type { NoteItem } from '@/app/api/affinity-comms/route';

// ─── Fund helpers ─────────────────────────────────────────────────────────────

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
type FundInfo = { label: string; variant: BadgeVariant };

const FUND_MAP: Record<string, FundInfo> = {
  'Portfolio Company (BVII)': { label: 'Fund II', variant: 'success' },
  'Portfolio Company (BVI)':  { label: 'Fund I',  variant: 'info' },
  'Portfolio Company (BVE)':  { label: 'Express', variant: 'warning' },
};

function getFund(status: string | null): FundInfo {
  return (status && FUND_MAP[status]) || { label: '—', variant: 'default' };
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

export default function PortfolioPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['portfolio'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio');
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Failed to load portfolio');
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
        title="Portfolio"
        subtitle={`${deals.length} portfolio compan${deals.length !== 1 ? 'ies' : 'y'}`}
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
            header: 'Fund',
            render: (row) => {
              const fund = getFund(row.status);
              return <Badge variant={fund.variant}>{fund.label}</Badge>;
            },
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

// ─── Owner cell ───────────────────────────────────────────────────────────────

function OwnerCell({ dealId, affinityOwners, overrideMap }: { dealId: string; affinityOwners: string[]; overrideMap: Record<string, string | null> }) {
  if (dealId in overrideMap) {
    const teamId = overrideMap[dealId];
    if (!teamId) return <span style={{ color: colors.textSecondary, fontSize: fontSize.footnote }}>—</span>;
    const m = findMember(teamId);
    return m ? (
      <span style={{ display: 'flex', alignItems: 'center', gap: spacing[1] }}>
        <span style={{ width: 20, height: 20, borderRadius: '50%', backgroundColor: colors.primary.brand, color: colors.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: fontWeight.bold }}>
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

function DealPanel({ deal, overrideMap, onOverrideChanged }: { deal: Deal; overrideMap: Record<string, string | null>; onOverrideChanged: () => void }) {
  const fund = getFund(deal.status);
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
        <Badge variant={fund.variant}>{fund.label}</Badge>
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

      {/* Next Steps */}
      {deal.nextSteps && (
        <div
          style={{
            backgroundColor: `${colors.accent}18`,
            border: `1px solid ${colors.accent}60`,
            borderRadius: borderRadius.lg,
            padding: spacing[4],
          }}
        >
          <FieldLabel>Next Steps</FieldLabel>
          <p style={{ margin: 0, fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.6' }}>
            {deal.nextSteps}
          </p>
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
        {deal.borealInvestment != null && <Field label="Boreal Investment">{formatMoney(deal.borealInvestment)}</Field>}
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

      {/* Enriched industry tags */}
      {deal.industry && deal.industry.length > 0 && (
        <div>
          <FieldLabel>Industry Tags</FieldLabel>
          <div style={{ display: 'flex', gap: spacing[2], flexWrap: 'wrap', marginTop: spacing[1] }}>
            {deal.industry.map((tag) => <Badge key={tag} variant="default">{tag}</Badge>)}
          </div>
        </div>
      )}

      {/* Owner picker */}
      <OwnerPicker currentOverrideId={currentOverrideId ?? null} affinityOwners={deal.owners} onSet={setOwner} />

      {/* Divider */}
      <div style={{ borderTop: `1px solid ${colors.neutral[200]}` }} />

      {/* Notes */}
      <DealNotesPanel dealId={deal.id} />

      {/* Divider */}
      <div style={{ borderTop: `1px solid ${colors.neutral[200]}` }} />

      {/* Recent Affinity activity */}
      <RecentComms affinityId={deal.affinityId} />
    </div>
  );
}

// ─── Owner picker ─────────────────────────────────────────────────────────────

function OwnerPicker({ currentOverrideId, affinityOwners, onSet }: { currentOverrideId: string | null; affinityOwners: string[]; onSet: (id: string | null) => void }) {
  return (
    <div>
      <FieldLabel>Owner</FieldLabel>
      <div style={{ display: 'flex', gap: spacing[2], flexWrap: 'wrap', marginTop: spacing[2] }}>
        {BOREAL_TEAM.map((m) => {
          const active = currentOverrideId === m.id;
          return (
            <button key={m.id} onClick={() => onSet(active ? null : m.id)} title={m.fullName}
              style={{ display: 'flex', alignItems: 'center', gap: spacing[2], padding: `${spacing[2]} ${spacing[3]}`, borderRadius: borderRadius.full, border: `1px solid ${active ? colors.primary.brand : colors.neutral[200]}`, cursor: 'pointer', fontSize: fontSize.caption, fontWeight: active ? fontWeight.semibold : fontWeight.regular, backgroundColor: active ? `${colors.primary.brand}12` : 'transparent', color: active ? colors.primary.brand : colors.textSecondary, transition: '150ms' }}>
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

// ─── Recent Comms ─────────────────────────────────────────────────────────────

const COMM_ICON: Record<string, LucideIcon> = {
  Email: Mail, Call: Phone, Meeting: Calendar,
  Note: FileText, Interaction: FileText, 'AI Meeting Note': FileText,
};

function RecentComms({ affinityId }: { affinityId: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ['affinity-comms', affinityId],
    queryFn: async () => {
      const res = await fetch(`/api/affinity-comms?orgId=${affinityId}`);
      return res.json() as Promise<{ notes: NoteItem[] }>;
    },
    staleTime: 5 * 60 * 1000,
  });

  const notes = data?.notes ?? [];

  return (
    <div>
      <FieldLabel>Recent Activity</FieldLabel>
      {isLoading ? (
        <div style={{ paddingTop: spacing[2] }}>
          <Spinner size={16} />
        </div>
      ) : notes.length === 0 ? (
        <p style={{ margin: 0, fontSize: fontSize.footnote, color: colors.neutral[400] }}>
          No Affinity activity found.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[2], marginTop: spacing[2] }}>
          {notes.map((note) => {
            const Icon = COMM_ICON[note.typeLabel] ?? FileText;
            return (
              <div
                key={note.id}
                style={{
                  padding: spacing[3],
                  borderRadius: borderRadius.md,
                  border: `1px solid ${colors.neutral[200]}`,
                  backgroundColor: colors.white,
                  display: 'flex',
                  gap: spacing[3],
                }}
              >
                <div
                  style={{
                    width: 28, height: 28, flexShrink: 0,
                    borderRadius: borderRadius.md,
                    backgroundColor: colors.neutral[100],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Icon size={14} color={colors.textSecondary} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
                    <span style={{ fontSize: fontSize.caption, fontWeight: fontWeight.semibold, color: colors.textPrimary }}>
                      {note.typeLabel}
                    </span>
                  </div>
                  {note.snippet && (
                    <p style={{ margin: `${spacing[1]} 0 0`, fontSize: fontSize.caption, color: colors.textSecondary, lineHeight: '1.5', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {note.snippet}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: spacing[3], marginTop: spacing[1] }}>
                    {note.author && (
                      <span style={{ fontSize: '11px', color: colors.neutral[400] }}>{note.author}</span>
                    )}
                    <span style={{ fontSize: '11px', color: colors.neutral[400] }}>{formatDate(note.date)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

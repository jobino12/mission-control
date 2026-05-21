'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Mail,
  Plus,
  Phone,
  Calendar,
  FileText,
  ExternalLink,
  Trash2,
  Edit3,
  Send,
  FolderOpen,
  Sparkles,
  ChevronRight,
  Circle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SidePanel } from '@/components/ui/SidePanel';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import type { LP } from '@/app/api/lps/route';
import type { Communication, CommType } from '@/app/api/lp-communications/route';
import type { FundTaskData, FundTaskStatus } from '@/app/api/fund-tasks/route';

// ─── Helpers ──────────────────────────────────────────────────────────────────

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';

const FUND_BADGE: Record<string, { label: string; variant: BadgeVariant }> = {
  BVII:     { label: 'Fund II',  variant: 'success' },
  BVI:      { label: 'Fund I',   variant: 'info'    },
  BVE:      { label: 'Express',  variant: 'warning' },
  Multiple: { label: 'Multiple', variant: 'default' },
};

function formatMoney(n: number | null): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString('en-US')}`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const COMM_ICONS: Record<CommType, LucideIcon> = {
  email:   Mail,
  call:    Phone,
  meeting: Calendar,
  note:    FileText,
};

const COMM_LABEL: Record<CommType, string> = {
  email:   'Email',
  call:    'Call',
  meeting: 'Meeting',
  note:    'Note',
};

// ─── Fund task static config ───────────────────────────────────────────────────

type FundTaskConfig = {
  id: string;
  fund: 'BVI' | 'BVII';
  label: string;
  description: string;
};

const FUND_TASK_CONFIG: FundTaskConfig[] = [
  { id: 'bvi-lpac',       fund: 'BVI',  label: 'LPAC',               description: 'Limited Partner Advisory Committee meeting' },
  { id: 'bvi-quarterly',  fund: 'BVI',  label: 'Quarterly Reporting', description: 'Quarterly investor update package'           },
  { id: 'bvii-lpac',      fund: 'BVII', label: 'LPAC',               description: 'Limited Partner Advisory Committee meeting' },
  { id: 'bvii-quarterly', fund: 'BVII', label: 'Quarterly Reporting', description: 'Quarterly investor update package'           },
];

const STATUS_DOT: Record<FundTaskStatus, string> = {
  not_started: colors.neutral[300],
  in_progress: colors.warning,
  completed:   colors.success,
};

const STATUS_LABEL: Record<FundTaskStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed:   'Completed',
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InvestorRelationsPage() {
  const queryClient = useQueryClient();

  const { data: lpData, isLoading: lpsLoading } = useQuery({
    queryKey: ['lps'],
    queryFn: async () => {
      const res = await fetch('/api/lps');
      return res.json() as Promise<{ lps: LP[] }>;
    },
  });

  // All comms for last-contact column
  const { data: allCommsData } = useQuery({
    queryKey: ['all-communications'],
    queryFn: async () => {
      const res = await fetch('/api/lp-communications');
      return res.json() as Promise<{ communications: Communication[] }>;
    },
  });

  const { data: fundTasksData, refetch: refetchFundTasks } = useQuery({
    queryKey: ['fund-tasks'],
    queryFn: async () => {
      const res = await fetch('/api/fund-tasks');
      return res.json() as Promise<{ tasks: FundTaskData[] }>;
    },
  });

  const [selectedLP, setSelectedLP] = useState<LP | null>(null);
  const [addLPOpen, setAddLPOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<FundTaskConfig | null>(null);

  const lps = lpData?.lps ?? [];
  const allComms = allCommsData?.communications ?? [];
  const fundTasksById: Record<string, FundTaskData> = {};
  for (const t of fundTasksData?.tasks ?? []) fundTasksById[t.id] = t;

  // Last contact date per LP
  const lastContact: Record<string, string | undefined> = {};
  for (const c of allComms) {
    if (!lastContact[c.lpId] || c.sentAt > lastContact[c.lpId]!) {
      lastContact[c.lpId] = c.sentAt;
    }
  }

  if (lpsLoading) {
    return (
      <div style={{ padding: spacing[10], textAlign: 'center' }}>
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1100px' }} className="animate-page-enter">
      <PageHeader
        title="LP Management"
        subtitle="Fund reporting, LPAC, and LP directory"
      />

      {/* ── Fund tasks ── */}
      <FundTasksSection
        taskData={fundTasksById}
        onSelectTask={setSelectedTask}
      />

      {/* ── Section label ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          margin: `${spacing[8]} 0 ${spacing[4]}`,
        }}
      >
        <span
          style={{
            fontSize: '10px',
            fontWeight: fontWeight.semibold,
            color: colors.neutral[500],
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          LP Directory
        </span>
        <Button size="sm" onClick={() => setAddLPOpen(true)}>
          <Plus size={14} />
          Add LP
        </Button>
      </div>

      {lps.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: spacing[12],
            color: colors.textSecondary,
            backgroundColor: colors.white,
            borderRadius: borderRadius.lg,
            border: `1px solid ${colors.neutral[200]}`,
          }}
        >
          <p style={{ margin: 0, fontSize: fontSize.callout }}>
            No LPs added yet. Click &ldquo;+ Add LP&rdquo; to start building your directory.
          </p>
        </div>
      ) : (
        <Table<LP>
          data={lps}
          onRowClick={(row) => setSelectedLP(row)}
          columns={[
            {
              key: 'name',
              header: 'Entity',
              sortable: true,
              render: (row) => (
                <span style={{ fontWeight: fontWeight.semibold, color: colors.textPrimary }}>
                  {row.name}
                </span>
              ),
            },
            {
              key: 'contactName',
              header: 'Contact',
              render: (row) => (
                <span style={{ color: colors.textSecondary }}>
                  {row.contactName || '—'}
                </span>
              ),
            },
            {
              key: 'fund',
              header: 'Fund',
              render: (row) => {
                const fd = FUND_BADGE[row.fund];
                return fd ? (
                  <Badge variant={fd.variant}>{fd.label}</Badge>
                ) : (
                  <span style={{ color: colors.textSecondary }}>{row.fund || '—'}</span>
                );
              },
            },
            {
              key: 'commitment',
              header: 'Commitment',
              sortable: true,
              sortValue: (row) => (row.commitment as number | null) ?? -1,
              render: (row) => (
                <span
                  style={{
                    color: (row.commitment as number | null) != null ? colors.textPrimary : colors.textSecondary,
                  }}
                >
                  {formatMoney(row.commitment as number | null)}
                </span>
              ),
            },
            {
              key: 'email',
              header: 'Email',
              render: (row) => (
                <a
                  href={`mailto:${row.email}`}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    color: colors.primary.brand,
                    textDecoration: 'none',
                    fontSize: fontSize.footnote,
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[1],
                  }}
                >
                  {row.email as string}
                  <ExternalLink size={11} />
                </a>
              ),
            },
            {
              key: 'id',
              header: 'Last Contact',
              render: (row) => (
                <span style={{ color: colors.textSecondary, fontSize: fontSize.footnote }}>
                  {formatDate(lastContact[row.id as string])}
                </span>
              ),
            },
          ]}
        />
      )}

      {/* Fund task modal */}
      <FundTaskModal
        task={selectedTask}
        data={selectedTask ? fundTasksById[selectedTask.id] ?? null : null}
        onClose={() => setSelectedTask(null)}
        onSaved={() => {
          refetchFundTasks();
          setSelectedTask(null);
        }}
      />

      {/* LP Detail Panel */}
      <SidePanel
        isOpen={selectedLP !== null}
        onClose={() => setSelectedLP(null)}
        title={selectedLP?.name}
        width="520px"
      >
        {selectedLP && (
          <LPPanel
            lp={selectedLP}
            onUpdate={(updated) => {
              setSelectedLP(updated);
              queryClient.invalidateQueries({ queryKey: ['lps'] });
            }}
            onDelete={() => {
              setSelectedLP(null);
              queryClient.invalidateQueries({ queryKey: ['lps'] });
            }}
          />
        )}
      </SidePanel>

      {/* Add LP Modal */}
      <AddEditLPModal
        isOpen={addLPOpen}
        lp={null}
        onClose={() => setAddLPOpen(false)}
        onSaved={() => {
          setAddLPOpen(false);
          queryClient.invalidateQueries({ queryKey: ['lps'] });
        }}
      />
    </div>
  );
}

// ─── LP side panel ────────────────────────────────────────────────────────────

function LPPanel({
  lp,
  onUpdate,
  onDelete,
}: {
  lp: LP;
  onUpdate: (updated: LP) => void;
  onDelete: () => void;
}) {
  const queryClient = useQueryClient();

  const { data: commData, refetch: refetchComms } = useQuery({
    queryKey: ['lp-communications', lp.id],
    queryFn: async () => {
      const res = await fetch(`/api/lp-communications?lpId=${lp.id}`);
      return res.json() as Promise<{ communications: Communication[] }>;
    },
  });

  const [composeOpen, setComposeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const deleteLP = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/lps/${lp.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete LP');
    },
    onSuccess: onDelete,
  });

  const comms = commData?.communications ?? [];
  const fd = FUND_BADGE[lp.fund];

  function onCommChange() {
    refetchComms();
    queryClient.invalidateQueries({ queryKey: ['all-communications'] });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[6] }}>
      {/* Fund badge + actions row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: spacing[2], flexWrap: 'wrap' }}>
          {fd ? (
            <Badge variant={fd.variant}>{fd.label}</Badge>
          ) : lp.fund ? (
            <Badge variant="default">{lp.fund}</Badge>
          ) : null}
        </div>
        <div style={{ display: 'flex', gap: spacing[2] }}>
          <ActionButton icon={<Edit3 size={12} />} onClick={() => setEditOpen(true)}>
            Edit
          </ActionButton>
          <ActionButton
            icon={<Trash2 size={12} />}
            danger
            onClick={() => {
              if (confirm(`Delete ${lp.name}?`)) deleteLP.mutate();
            }}
          >
            Delete
          </ActionButton>
        </div>
      </div>

      {/* Contact details grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[4] }}>
        <Field label="Contact">{lp.contactName || '—'}</Field>
        <Field label="Email">
          <a
            href={`mailto:${lp.email}`}
            style={{ color: colors.primary.brand, textDecoration: 'none' }}
          >
            {lp.email}
          </a>
        </Field>
        <Field label="Commitment">{formatMoney(lp.commitment)}</Field>
        {lp.notes && <Field label="Notes">{lp.notes}</Field>}
      </div>

      {/* Communication log */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing[3],
          }}
        >
          <FieldLabel>Communication Log</FieldLabel>
          <button
            onClick={() => setComposeOpen((v) => !v)}
            style={{
              background: 'none',
              border: `1px solid ${colors.primary.brand}`,
              borderRadius: borderRadius.full,
              padding: `${spacing[1]} ${spacing[3]}`,
              cursor: 'pointer',
              fontSize: fontSize.caption,
              color: colors.primary.brand,
              display: 'flex',
              alignItems: 'center',
              gap: spacing[1],
            }}
          >
            <Plus size={12} />
            {composeOpen ? 'Cancel' : 'Log / Send'}
          </button>
        </div>

        {composeOpen && (
          <ComposeForm
            lpId={lp.id}
            lpEmail={lp.email}
            onSaved={() => {
              setComposeOpen(false);
              onCommChange();
            }}
          />
        )}

        {comms.length === 0 ? (
          <p
            style={{
              color: colors.textSecondary,
              fontSize: fontSize.footnote,
              textAlign: 'center',
              padding: `${spacing[6]} 0`,
              margin: 0,
            }}
          >
            No communications logged yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[2] }}>
            {comms.map((comm) => (
              <CommEntry key={comm.id} comm={comm} onDeleted={onCommChange} />
            ))}
          </div>
        )}
      </div>

      {/* Edit modal */}
      <AddEditLPModal
        isOpen={editOpen}
        lp={lp}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setEditOpen(false);
          onUpdate(updated);
        }}
      />
    </div>
  );
}

// ─── Compose form ─────────────────────────────────────────────────────────────

function ComposeForm({
  lpId,
  lpEmail,
  onSaved,
}: {
  lpId: string;
  lpEmail: string;
  onSaved: () => void;
}) {
  const [type, setType] = useState<CommType>('email');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  async function logComm() {
    if (!body.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/lp-communications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lpId,
          type,
          subject: subject.trim() || null,
          message: body.trim(),
          sentBy: 'Sam',
          sentAt: new Date().toISOString(),
        }),
      });
      if (res.ok) onSaved();
    } finally {
      setSaving(false);
    }
  }

  function openMailto() {
    const params: string[] = [];
    if (subject.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
    if (body.trim()) params.push(`body=${encodeURIComponent(body.trim())}`);
    const qs = params.length > 0 ? `?${params.join('&')}` : '';
    window.open(`mailto:${lpEmail}${qs}`);
  }

  const placeholder: Record<CommType, string> = {
    email:   'Email body…',
    call:    'Call notes…',
    meeting: 'Meeting notes…',
    note:    'Notes…',
  };

  return (
    <div
      style={{
        backgroundColor: colors.neutral[50],
        borderRadius: borderRadius.lg,
        padding: spacing[4],
        marginBottom: spacing[4],
        border: `1px solid ${colors.neutral[200]}`,
      }}
    >
      {/* Type pills */}
      <div style={{ display: 'flex', gap: spacing[1], marginBottom: spacing[3] }}>
        {(['email', 'call', 'meeting', 'note'] as CommType[]).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            style={{
              padding: `${spacing[1]} ${spacing[3]}`,
              borderRadius: borderRadius.full,
              fontSize: fontSize.caption,
              cursor: 'pointer',
              fontWeight: type === t ? fontWeight.semibold : fontWeight.regular,
              backgroundColor: type === t ? colors.primary.brand : 'transparent',
              color: type === t ? colors.white : colors.textSecondary,
              border: type === t ? 'none' : `1px solid ${colors.neutral[200]}`,
              transition: '150ms',
            }}
          >
            {COMM_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Subject */}
      {(type === 'email' || type === 'meeting') && (
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          style={{
            width: '100%',
            marginBottom: spacing[2],
            padding: `${spacing[2]} ${spacing[3]}`,
            fontSize: fontSize.footnote,
            border: `1px solid ${colors.neutral[200]}`,
            borderRadius: borderRadius.md,
            backgroundColor: colors.white,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      )}

      {/* Body */}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder[type]}
        rows={3}
        style={{
          width: '100%',
          padding: `${spacing[2]} ${spacing[3]}`,
          fontSize: fontSize.footnote,
          border: `1px solid ${colors.neutral[200]}`,
          borderRadius: borderRadius.md,
          backgroundColor: colors.white,
          outline: 'none',
          resize: 'vertical',
          boxSizing: 'border-box',
          fontFamily: 'inherit',
        }}
      />

      {/* Actions */}
      <div
        style={{
          display: 'flex',
          gap: spacing[2],
          marginTop: spacing[3],
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
        }}
      >
        {type === 'email' && (
          <button
            onClick={openMailto}
            style={{
              background: 'none',
              border: `1px solid ${colors.primary.brand}`,
              borderRadius: borderRadius.full,
              padding: `${spacing[1]} ${spacing[3]}`,
              cursor: 'pointer',
              fontSize: fontSize.caption,
              color: colors.primary.brand,
              display: 'flex',
              alignItems: 'center',
              gap: spacing[1],
            }}
          >
            <ExternalLink size={12} />
            Open in Mail
          </button>
        )}
        <button
          onClick={logComm}
          disabled={!body.trim() || saving}
          style={{
            backgroundColor: colors.primary.brand,
            color: colors.white,
            border: 'none',
            borderRadius: borderRadius.full,
            padding: `${spacing[1]} ${spacing[4]}`,
            cursor: body.trim() && !saving ? 'pointer' : 'not-allowed',
            fontSize: fontSize.caption,
            fontWeight: fontWeight.semibold,
            opacity: body.trim() && !saving ? 1 : 0.5,
            display: 'flex',
            alignItems: 'center',
            gap: spacing[1],
          }}
        >
          <Send size={12} />
          {type === 'email' ? 'Log as Sent' : 'Save Log'}
        </button>
      </div>
    </div>
  );
}

// ─── Communication entry ──────────────────────────────────────────────────────

function CommEntry({ comm, onDeleted }: { comm: Communication; onDeleted: () => void }) {
  const Icon = COMM_ICONS[comm.type] ?? FileText;

  async function handleDelete() {
    if (!confirm('Delete this log entry?')) return;
    await fetch(`/api/lp-communications?id=${comm.id}`, { method: 'DELETE' });
    onDeleted();
  }

  return (
    <div
      style={{
        padding: spacing[3],
        borderRadius: borderRadius.md,
        border: `1px solid ${colors.neutral[200]}`,
        backgroundColor: colors.white,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: spacing[2],
        }}
      >
        <div style={{ display: 'flex', gap: spacing[2], flex: 1, minWidth: 0 }}>
          {/* Type icon */}
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: borderRadius.md,
              backgroundColor: colors.neutral[100],
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={14} color={colors.textSecondary} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
              <span
                style={{
                  fontSize: fontSize.caption,
                  fontWeight: fontWeight.semibold,
                  color: colors.textPrimary,
                }}
              >
                {COMM_LABEL[comm.type]}
              </span>
              {comm.subject && (
                <span style={{ fontSize: fontSize.caption, color: colors.textSecondary }}>
                  · {comm.subject}
                </span>
              )}
            </div>
            <p
              style={{
                margin: `${spacing[1]} 0 0`,
                fontSize: fontSize.caption,
                color: colors.textSecondary,
                lineHeight: '1.5',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {comm.body}
            </p>
            <div style={{ display: 'flex', gap: spacing[3], marginTop: spacing[1] }}>
              <span style={{ fontSize: '11px', color: colors.neutral[400] }}>{comm.sentBy}</span>
              <span style={{ fontSize: '11px', color: colors.neutral[400] }}>
                {formatDate(comm.sentAt)}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleDelete}
          title="Delete log entry"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: colors.neutral[400],
            padding: spacing[1],
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

// ─── Add / Edit LP Modal ──────────────────────────────────────────────────────

type LPFormData = {
  name: string;
  contactName: string;
  email: string;
  fund: string;
  commitment: string;
  notes: string;
};

function lpToForm(lp: LP | null): LPFormData {
  if (!lp) {
    return { name: '', contactName: '', email: '', fund: '', commitment: '', notes: '' };
  }
  return {
    name: lp.name,
    contactName: lp.contactName,
    email: lp.email,
    fund: lp.fund,
    commitment: lp.commitment != null ? String(lp.commitment) : '',
    notes: lp.notes ?? '',
  };
}

function AddEditLPModal({
  isOpen,
  lp,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  lp: LP | null;
  onClose: () => void;
  onSaved: (saved: LP) => void;
}) {
  const isEdit = lp !== null;
  const [form, setForm] = useState<LPFormData>(() => lpToForm(lp));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when the modal opens for a different LP
  useEffect(() => {
    if (isOpen) {
      setForm(lpToForm(lp));
      setError(null);
    }
  }, [isOpen, lp?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function update(field: keyof LPFormData, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError('Entity name and email are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        fund: form.fund,
        commitment: form.commitment
          ? parseFloat(form.commitment.replace(/[^0-9.]/g, '')) || null
          : null,
        notes: form.notes.trim() || null,
      };

      const url = isEdit ? `/api/lps/${lp!.id}` : '/api/lps';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? 'Failed to save');
        return;
      }
      onSaved((isEdit ? body.lp : body.lp) as LP);
    } finally {
      setSaving(false);
    }
  }

  const textareaStyle: React.CSSProperties = {
    width: '100%',
    padding: spacing[3],
    fontSize: fontSize.body,
    backgroundColor: colors.neutral[50],
    border: `1px solid ${colors.neutral[200]}`,
    borderRadius: borderRadius.lg,
    outline: 'none',
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  };

  const selectStyle: React.CSSProperties = {
    width: '100%',
    padding: spacing[3],
    fontSize: fontSize.body,
    backgroundColor: colors.neutral[50],
    border: `1px solid ${colors.neutral[200]}`,
    borderRadius: borderRadius.lg,
    outline: 'none',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: spacing[2],
    fontSize: fontSize.footnote,
    fontWeight: fontWeight.medium,
    color: colors.neutral[700],
  };

  const footerBtn = (primary: boolean): React.CSSProperties => ({
    border: primary ? 'none' : `1px solid ${colors.neutral[200]}`,
    borderRadius: borderRadius.full,
    padding: `${spacing[2]} ${primary ? spacing[5] : spacing[4]}`,
    cursor: saving ? 'not-allowed' : 'pointer',
    fontSize: fontSize.callout,
    fontWeight: primary ? fontWeight.semibold : fontWeight.regular,
    backgroundColor: primary ? colors.primary.brand : 'transparent',
    color: primary ? colors.white : colors.textSecondary,
    opacity: primary && saving ? 0.5 : 1,
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit LP' : 'Add LP'}
      footer={
        <>
          <button onClick={onClose} style={footerBtn(false)}>
            Cancel
          </button>
          <button
            onClick={submit as React.MouseEventHandler}
            disabled={saving}
            style={footerBtn(true)}
          >
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add LP'}
          </button>
        </>
      }
    >
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: spacing[4] }}>
        {error && (
          <p style={{ margin: 0, color: colors.error, fontSize: fontSize.footnote }}>{error}</p>
        )}

        <Input
          label="Entity Name *"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="e.g. ABC Family Office"
        />
        <Input
          label="Contact Name"
          value={form.contactName}
          onChange={(e) => update('contactName', e.target.value)}
          placeholder="Primary contact person"
        />
        <Input
          label="Email *"
          type="email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          placeholder="contact@example.com"
        />

        <div>
          <label style={labelStyle}>Fund</label>
          <select
            value={form.fund}
            onChange={(e) => update('fund', e.target.value)}
            style={selectStyle}
          >
            <option value="">— Select fund —</option>
            <option value="BVII">Fund II (BVII)</option>
            <option value="BVI">Fund I (BVI)</option>
            <option value="BVE">Express (BVE)</option>
            <option value="Multiple">Multiple</option>
          </select>
        </div>

        <Input
          label="Commitment (USD)"
          value={form.commitment}
          onChange={(e) => update('commitment', e.target.value)}
          placeholder="e.g. 500000"
        />

        <div>
          <label style={labelStyle}>Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            rows={3}
            style={textareaStyle}
            placeholder="Any relevant context…"
          />
        </div>
      </form>
    </Modal>
  );
}

// ─── Fund tasks section ───────────────────────────────────────────────────────

function FundTasksSection({
  taskData,
  onSelectTask,
}: {
  taskData: Record<string, FundTaskData>;
  onSelectTask: (task: FundTaskConfig) => void;
}) {
  const bvi  = FUND_TASK_CONFIG.filter((t) => t.fund === 'BVI');
  const bvii = FUND_TASK_CONFIG.filter((t) => t.fund === 'BVII');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing[4] }}>
      <FundColumn fund="BVI" tasks={bvi} taskData={taskData} onSelectTask={onSelectTask} />
      <FundColumn fund="BVII" tasks={bvii} taskData={taskData} onSelectTask={onSelectTask} />
    </div>
  );
}

function FundColumn({
  fund,
  tasks,
  taskData,
  onSelectTask,
}: {
  fund: string;
  tasks: FundTaskConfig[];
  taskData: Record<string, FundTaskData>;
  onSelectTask: (task: FundTaskConfig) => void;
}) {
  const badge = FUND_BADGE[fund];
  return (
    <div
      style={{
        backgroundColor: colors.white,
        border: `1px solid ${colors.neutral[200]}`,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
      }}
    >
      {/* Column header */}
      <div
        style={{
          padding: `${spacing[3]} ${spacing[4]}`,
          borderBottom: `1px solid ${colors.neutral[200]}`,
          backgroundColor: colors.neutral[50],
          display: 'flex',
          alignItems: 'center',
          gap: spacing[2],
        }}
      >
        {badge ? (
          <Badge variant={badge.variant}>{badge.label}</Badge>
        ) : (
          <span style={{ fontWeight: fontWeight.semibold, fontSize: fontSize.footnote }}>{fund}</span>
        )}
      </div>

      {/* Task rows */}
      <div>
        {tasks.map((task, i) => {
          const data = taskData[task.id];
          const status: FundTaskStatus = data?.status ?? 'not_started';
          const dotColor = STATUS_DOT[status];

          return (
            <button
              key={task.id}
              onClick={() => onSelectTask(task)}
              style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                padding: `${spacing[4]} ${spacing[4]}`,
                backgroundColor: 'transparent',
                border: 'none',
                borderBottom: i < tasks.length - 1 ? `1px solid ${colors.neutral[100]}` : 'none',
                cursor: 'pointer',
                textAlign: 'left',
                gap: spacing[3],
                transition: 'background-color 150ms',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor = colors.neutral[50];
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
              }}
            >
              {/* Status dot */}
              <Circle
                size={8}
                fill={dotColor}
                color={dotColor}
                style={{ flexShrink: 0 }}
              />

              {/* Text */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: fontSize.callout,
                    fontWeight: fontWeight.medium,
                    color: colors.textPrimary,
                  }}
                >
                  {task.label}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3], marginTop: '2px' }}>
                  <span style={{ fontSize: fontSize.caption, color: colors.textSecondary }}>
                    {STATUS_LABEL[status]}
                  </span>
                  {data?.period && (
                    <span style={{ fontSize: fontSize.caption, color: colors.neutral[400] }}>
                      · {data.period}
                    </span>
                  )}
                  {data?.folderUrl && (
                    <FolderOpen size={12} color={colors.neutral[400]} style={{ flexShrink: 0 }} />
                  )}
                </div>
              </div>

              <ChevronRight size={16} color={colors.neutral[400]} style={{ flexShrink: 0 }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Fund task modal ──────────────────────────────────────────────────────────

type FundTaskForm = {
  status: FundTaskStatus;
  period: string;
  folderUrl: string;
  notes: string;
};

function FundTaskModal({
  task,
  data,
  onClose,
  onSaved,
}: {
  task: FundTaskConfig | null;
  data: FundTaskData | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const badge = task ? FUND_BADGE[task.fund] : null;

  const [form, setForm] = useState<FundTaskForm>({
    status:    'not_started',
    period:    '',
    folderUrl: '',
    notes:     '',
  });
  const [saving, setSaving] = useState(false);

  // Sync form when modal opens for a task
  useEffect(() => {
    if (task) {
      setForm({
        status:    data?.status    ?? 'not_started',
        period:    data?.period    ?? '',
        folderUrl: data?.folderUrl ?? '',
        notes:     data?.notes     ?? '',
      });
    }
  }, [task?.id, data]); // eslint-disable-line react-hooks/exhaustive-deps

  function update<K extends keyof FundTaskForm>(field: K, value: FundTaskForm[K]) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function save() {
    if (!task) return;
    setSaving(true);
    try {
      await fetch(`/api/fund-tasks?id=${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status:    form.status,
          period:    form.period.trim()    || null,
          folderUrl: form.folderUrl.trim() || null,
          notes:     form.notes.trim()     || null,
        }),
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: spacing[3],
    fontSize: fontSize.body,
    backgroundColor: colors.neutral[50],
    border: `1px solid ${colors.neutral[200]}`,
    borderRadius: borderRadius.lg,
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: spacing[2],
    fontSize: fontSize.footnote,
    fontWeight: fontWeight.medium,
    color: colors.neutral[700],
  };

  return (
    <Modal
      isOpen={task !== null}
      onClose={onClose}
      title={task ? `${task.fund} — ${task.label}` : ''}
      footer={
        <>
          <button
            onClick={onClose}
            style={{
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.full,
              padding: `${spacing[2]} ${spacing[4]}`,
              cursor: 'pointer',
              fontSize: fontSize.callout,
              background: 'none',
              color: colors.textSecondary,
            }}
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            style={{
              backgroundColor: colors.primary.brand,
              color: colors.white,
              border: 'none',
              borderRadius: borderRadius.full,
              padding: `${spacing[2]} ${spacing[5]}`,
              cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: fontSize.callout,
              fontWeight: fontWeight.semibold,
              opacity: saving ? 0.5 : 1,
            }}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      {task && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[5] }}>
          {/* Fund badge + description */}
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
            {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
            <span style={{ fontSize: fontSize.footnote, color: colors.textSecondary }}>
              {task.description}
            </span>
          </div>

          {/* Status */}
          <div>
            <label style={labelStyle}>Status</label>
            <div style={{ display: 'flex', gap: spacing[2] }}>
              {(['not_started', 'in_progress', 'completed'] as FundTaskStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => update('status', s)}
                  style={{
                    padding: `${spacing[2]} ${spacing[3]}`,
                    borderRadius: borderRadius.full,
                    fontSize: fontSize.caption,
                    cursor: 'pointer',
                    fontWeight: form.status === s ? fontWeight.semibold : fontWeight.regular,
                    backgroundColor:
                      form.status === s
                        ? s === 'completed'
                          ? `${colors.success}18`
                          : s === 'in_progress'
                          ? `${colors.warning}18`
                          : colors.neutral[100]
                        : 'transparent',
                    color:
                      form.status === s
                        ? s === 'completed'
                          ? colors.success
                          : s === 'in_progress'
                          ? colors.warning
                          : colors.textPrimary
                        : colors.textSecondary,
                    border: `1px solid ${
                      form.status === s
                        ? s === 'completed'
                          ? `${colors.success}40`
                          : s === 'in_progress'
                          ? `${colors.warning}40`
                          : colors.neutral[300]
                        : colors.neutral[200]
                    }`,
                    transition: '150ms',
                  }}
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Period */}
          <div>
            <label style={labelStyle}>Period</label>
            <input
              value={form.period}
              onChange={(e) => update('period', e.target.value)}
              placeholder="e.g. Q2 2026"
              style={inputStyle}
            />
          </div>

          {/* Folder link */}
          <div>
            <label style={labelStyle}>Folder Link</label>
            <div style={{ display: 'flex', gap: spacing[2] }}>
              <input
                value={form.folderUrl}
                onChange={(e) => update('folderUrl', e.target.value)}
                placeholder="https://drive.google.com/…"
                style={{ ...inputStyle, flex: 1 }}
              />
              {form.folderUrl.trim() && (
                <a
                  href={form.folderUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[1],
                    padding: `0 ${spacing[3]}`,
                    backgroundColor: colors.neutral[100],
                    border: `1px solid ${colors.neutral[200]}`,
                    borderRadius: borderRadius.lg,
                    color: colors.textSecondary,
                    textDecoration: 'none',
                    fontSize: fontSize.footnote,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <FolderOpen size={14} />
                  Open
                </a>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => update('notes', e.target.value)}
              rows={3}
              placeholder="Key dates, attendees, action items…"
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* Generate report — placeholder */}
          <div
            style={{
              borderTop: `1px solid ${colors.neutral[200]}`,
              paddingTop: spacing[4],
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div
                  style={{
                    fontSize: fontSize.callout,
                    fontWeight: fontWeight.medium,
                    color: colors.textPrimary,
                  }}
                >
                  Generate Report
                </div>
                <div style={{ fontSize: fontSize.caption, color: colors.textSecondary, marginTop: '2px' }}>
                  AI-generated report from portfolio data — prompts coming soon
                </div>
                {data?.lastRun && (
                  <div style={{ fontSize: fontSize.caption, color: colors.neutral[400], marginTop: spacing[1] }}>
                    Last run: {formatDate(data.lastRun)}
                  </div>
                )}
              </div>
              <button
                disabled
                title="Prompt configuration coming soon"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: spacing[2],
                  padding: `${spacing[2]} ${spacing[4]}`,
                  backgroundColor: colors.neutral[100],
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: borderRadius.full,
                  cursor: 'not-allowed',
                  fontSize: fontSize.footnote,
                  fontWeight: fontWeight.medium,
                  color: colors.neutral[400],
                  flexShrink: 0,
                }}
              >
                <Sparkles size={14} />
                Run
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── Small helpers ────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: fontSize.caption,
        fontWeight: fontWeight.semibold,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        marginBottom: spacing[1],
      }}
    >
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

function ActionButton({
  icon,
  children,
  danger,
  onClick,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'none',
        border: `1px solid ${danger ? `${colors.error}30` : colors.neutral[200]}`,
        borderRadius: borderRadius.md,
        padding: `${spacing[1]} ${spacing[3]}`,
        cursor: 'pointer',
        fontSize: fontSize.caption,
        color: danger ? colors.error : colors.textSecondary,
        display: 'flex',
        alignItems: 'center',
        gap: spacing[1],
      }}
    >
      {icon}
      {children}
    </button>
  );
}

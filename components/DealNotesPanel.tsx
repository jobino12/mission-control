'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, ExternalLink, Plus, Trash2, Loader2 } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import { BOREAL_TEAM } from '@/lib/team';
import type { DealNotesRecord, NoteEntry } from '@/app/api/deal-notes/route';

// ─── Date helpers ─────────────────────────────────────────────────────────────

function relativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DealNotesPanel({ dealId }: { dealId: string }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['deal-notes', dealId],
    queryFn: async () => {
      const res = await fetch(`/api/deal-notes?dealId=${encodeURIComponent(dealId)}`);
      return res.json() as Promise<{ notes: DealNotesRecord | null }>;
    },
  });

  const notes = data?.notes;
  const docUrl = notes?.docUrl ?? null;
  const entries = notes?.entries ?? [];

  // Doc URL editing
  const [editingDoc, setEditingDoc] = useState(false);
  const [docInput, setDocInput] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  async function saveDocUrl() {
    setSavingDoc(true);
    try {
      await fetch(`/api/deal-notes?dealId=${encodeURIComponent(dealId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docUrl: docInput.trim() || null }),
      });
      queryClient.invalidateQueries({ queryKey: ['deal-notes', dealId] });
      setEditingDoc(false);
    } finally {
      setSavingDoc(false);
    }
  }

  // Note adding
  const [addingNote, setAddingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('Sam');
  const [savingNote, setSavingNote] = useState(false);

  async function submitNote() {
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await fetch(`/api/deal-notes?dealId=${encodeURIComponent(dealId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: noteText.trim(), author: noteAuthor }),
      });
      queryClient.invalidateQueries({ queryKey: ['deal-notes', dealId] });
      setNoteText('');
      setAddingNote(false);
    } finally {
      setSavingNote(false);
    }
  }

  async function deleteEntry(entryId: string) {
    await fetch(
      `/api/deal-notes?dealId=${encodeURIComponent(dealId)}&entryId=${entryId}`,
      { method: 'DELETE' }
    );
    queryClient.invalidateQueries({ queryKey: ['deal-notes', dealId] });
  }

  const sectionLabel: React.CSSProperties = {
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  };

  return (
    <div>
      {/* Section header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: spacing[3],
        }}
      >
        <span style={sectionLabel}>Notes</span>
        {!addingNote && (
          <button
            onClick={() => setAddingNote(true)}
            style={{
              background: 'none',
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.full,
              padding: `${spacing[1]} ${spacing[3]}`,
              cursor: 'pointer',
              fontSize: fontSize.caption,
              color: colors.textSecondary,
              display: 'flex',
              alignItems: 'center',
              gap: spacing[1],
            }}
          >
            <Plus size={11} />
            Add note
          </button>
        )}
      </div>

      {/* Doc link row */}
      <div style={{ marginBottom: spacing[4] }}>
        {editingDoc || !docUrl ? (
          <div style={{ display: 'flex', gap: spacing[2] }}>
            <input
              value={docInput}
              onChange={(e) => setDocInput(e.target.value)}
              placeholder="Paste Google Doc or Notion link…"
              onFocus={() => {
                if (!editingDoc) {
                  setEditingDoc(true);
                  setDocInput(docUrl ?? '');
                }
              }}
              autoFocus={editingDoc}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveDocUrl();
                if (e.key === 'Escape') { setEditingDoc(false); setDocInput(''); }
              }}
              style={{
                flex: 1,
                padding: `${spacing[2]} ${spacing[3]}`,
                fontSize: fontSize.footnote,
                border: `1px solid ${colors.neutral[200]}`,
                borderRadius: borderRadius.md,
                backgroundColor: colors.neutral[50],
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {editingDoc && (
              <>
                <button
                  onClick={saveDocUrl}
                  disabled={savingDoc}
                  style={{
                    backgroundColor: colors.primary.brand,
                    color: colors.white,
                    border: 'none',
                    borderRadius: borderRadius.md,
                    padding: `0 ${spacing[3]}`,
                    cursor: 'pointer',
                    fontSize: fontSize.caption,
                    fontWeight: fontWeight.semibold,
                    opacity: savingDoc ? 0.5 : 1,
                  }}
                >
                  {savingDoc ? '…' : 'Save'}
                </button>
                <button
                  onClick={() => { setEditingDoc(false); setDocInput(''); }}
                  style={{
                    background: 'none',
                    border: `1px solid ${colors.neutral[200]}`,
                    borderRadius: borderRadius.md,
                    padding: `0 ${spacing[2]}`,
                    cursor: 'pointer',
                    fontSize: fontSize.caption,
                    color: colors.textSecondary,
                  }}
                >
                  ✕
                </button>
              </>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2] }}>
            <a
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[1],
                fontSize: fontSize.footnote,
                color: colors.primary.brand,
                textDecoration: 'none',
                flex: 1,
                minWidth: 0,
              }}
            >
              <Link2 size={12} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {docUrl.replace(/^https?:\/\/(www\.)?/, '')}
              </span>
              <ExternalLink size={11} style={{ flexShrink: 0 }} />
            </a>
            <button
              onClick={() => { setEditingDoc(true); setDocInput(docUrl); }}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: fontSize.caption,
                color: colors.neutral[400],
                padding: 0,
              }}
            >
              Edit
            </button>
          </div>
        )}
      </div>

      {/* Note entries */}
      {isLoading ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: spacing[1],
            color: colors.textSecondary,
            fontSize: fontSize.caption,
          }}
        >
          <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
          Loading…
        </div>
      ) : entries.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[1] }}>
          {entries.map((entry) => (
            <NoteEntryRow key={entry.id} entry={entry} onDelete={() => deleteEntry(entry.id)} />
          ))}
        </div>
      ) : !addingNote ? (
        <p
          style={{
            margin: 0,
            fontSize: fontSize.caption,
            color: colors.neutral[400],
            fontStyle: 'italic',
          }}
        >
          No notes yet — add context, key takeaways, or action items.
        </p>
      ) : null}

      {/* Add note form */}
      {addingNote && (
        <div
          style={{
            marginTop: entries.length > 0 ? spacing[3] : 0,
            padding: spacing[3],
            backgroundColor: colors.neutral[50],
            borderRadius: borderRadius.md,
            border: `1px solid ${colors.neutral[200]}`,
          }}
        >
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Key takeaway, action item, context…"
            rows={3}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Escape') { setAddingNote(false); setNoteText(''); }
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitNote();
            }}
            style={{
              width: '100%',
              padding: `${spacing[2]} ${spacing[3]}`,
              fontSize: fontSize.footnote,
              border: `1px solid ${colors.neutral[200]}`,
              borderRadius: borderRadius.md,
              backgroundColor: colors.white,
              outline: 'none',
              resize: 'none',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: spacing[2],
            }}
          >
            {/* Author picker (initials) */}
            <div style={{ display: 'flex', gap: spacing[1], alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: colors.neutral[400], marginRight: '2px' }}>By:</span>
              {BOREAL_TEAM.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setNoteAuthor(m.name)}
                  title={m.fullName}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '9px',
                    fontWeight: fontWeight.bold,
                    backgroundColor: noteAuthor === m.name ? colors.primary.brand : colors.neutral[200],
                    color: noteAuthor === m.name ? colors.white : colors.textSecondary,
                  }}
                >
                  {m.initials}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: spacing[2] }}>
              <button
                onClick={() => { setAddingNote(false); setNoteText(''); }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: fontSize.caption,
                  color: colors.textSecondary,
                }}
              >
                Cancel
              </button>
              <button
                onClick={submitNote}
                disabled={!noteText.trim() || savingNote}
                style={{
                  backgroundColor: colors.primary.brand,
                  color: colors.white,
                  border: 'none',
                  borderRadius: borderRadius.md,
                  padding: `${spacing[1]} ${spacing[3]}`,
                  cursor: noteText.trim() && !savingNote ? 'pointer' : 'not-allowed',
                  fontSize: fontSize.caption,
                  fontWeight: fontWeight.semibold,
                  opacity: noteText.trim() && !savingNote ? 1 : 0.5,
                }}
              >
                {savingNote ? '…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Note entry row ───────────────────────────────────────────────────────────

function NoteEntryRow({ entry, onDelete }: { entry: NoteEntry; onDelete: () => void }) {
  const [hovered, setHovered] = useState(false);

  // Try to get initials from author name
  const initials = entry.author
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        gap: spacing[2],
        padding: `${spacing[2]} ${spacing[2]}`,
        borderRadius: borderRadius.md,
        backgroundColor: hovered ? colors.neutral[50] : 'transparent',
        transition: 'background-color 120ms',
      }}
    >
      {/* Author circle */}
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          backgroundColor: colors.neutral[200],
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '9px',
          fontWeight: fontWeight.bold,
          color: colors.textSecondary,
          flexShrink: 0,
          marginTop: '1px',
        }}
      >
        {initials}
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
            {entry.author}
          </span>
          <span style={{ fontSize: '11px', color: colors.neutral[400] }}>
            {relativeDate(entry.createdAt)}
          </span>
        </div>
        <p
          style={{
            margin: `${spacing[1]} 0 0`,
            fontSize: fontSize.caption,
            color: colors.textSecondary,
            lineHeight: '1.55',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {entry.text}
        </p>
      </div>

      {hovered && (
        <button
          onClick={onDelete}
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
          <Trash2 size={12} />
        </button>
      )}
    </div>
  );
}

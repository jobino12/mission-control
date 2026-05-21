'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Sparkles, Loader2, Pencil, Send, RotateCcw, Mail } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';
import type { Priority } from '@/app/api/priorities/route';
import type { ActionType } from '@/app/api/priorities/run/route';

// ─── Action type metadata ─────────────────────────────────────────────────────

const ACTION_META: Record<ActionType, { label: string; bg: string; color: string }> = {
  email_draft:      { label: 'Email Draft',       bg: '#EFF6FF', color: '#2563EB' },
  call_prep:        { label: 'Call Prep',          bg: `${colors.primary.brand}12`, color: colors.primary.brand },
  dd_checklist:     { label: 'DD Checklist',       bg: '#FEF3C7', color: '#D97706' },
  research_brief:   { label: 'Research Brief',     bg: '#F3E8FF', color: '#7C3AED' },
  memo:             { label: 'Investment Memo',    bg: '#D1FAE5', color: '#059669' },
  internal_review:  { label: 'Internal Review',    bg: '#FEE2E2', color: '#DC2626' },
  general:          { label: 'Action Plan',        bg: colors.neutral[100], color: colors.textSecondary },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseOutput(raw: string): {
  actionType: ActionType;
  title: string;
  body: string;
  draftId: string | null;
  draftIsReply: boolean;
  foundMarker: boolean;
  preMarker: string;
} {
  // Find where ACTION_TYPE appears. Anything before it is Claude's planning
  // narration (only present when MCP tools are involved) — we keep it
  // separately so the UI can show "Working..." status instead of garbage.
  const lines = raw.split('\n');
  const startIdx = lines.findIndex((l) => l.trim().startsWith('ACTION_TYPE:'));
  const foundMarker = startIdx >= 0;
  const headerLines = foundMarker ? lines.slice(startIdx) : lines;
  const preMarker = foundMarker ? lines.slice(0, startIdx).join('\n').trim() : raw.trim();

  let actionType: ActionType = 'general';
  let title = '';
  let draftId: string | null = null;
  let draftIsReply = false;
  let bodyStart = 0;

  // Headers occupy the first ~8 lines after we anchor at ACTION_TYPE
  for (let i = 0; i < Math.min(headerLines.length, 8); i++) {
    const line = headerLines[i].trim();
    if (line.startsWith('ACTION_TYPE:')) {
      const val = line.replace('ACTION_TYPE:', '').trim().toLowerCase() as ActionType;
      if (val in ACTION_META) actionType = val;
      bodyStart = i + 1;
    } else if (line.startsWith('TITLE:')) {
      title = line.replace('TITLE:', '').trim();
      bodyStart = i + 1;
    } else if (line.startsWith('DRAFT_ID:')) {
      const val = line.replace('DRAFT_ID:', '').trim();
      draftId = val.length > 0 ? val : null;
      bodyStart = i + 1;
    } else if (line.startsWith('DRAFT_IS_REPLY:')) {
      draftIsReply = /^true$/i.test(line.replace('DRAFT_IS_REPLY:', '').trim());
      bodyStart = i + 1;
    } else if (line === '') {
      // tolerate blank lines between headers
      continue;
    } else {
      // First non-header line — stop scanning
      break;
    }
  }

  while (bodyStart < headerLines.length && headerLines[bodyStart].trim() === '') bodyStart++;

  return {
    actionType,
    title,
    body: headerLines.slice(bodyStart).join('\n'),
    draftId,
    draftIsReply,
    foundMarker,
    preMarker,
  };
}

// Lightweight markdown → HTML: bold, headers, bullets, checkboxes
function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let key = 0;

  for (const line of lines) {
    // Section headers
    if (/^#{1,3} /.test(line)) {
      const content = line.replace(/^#+\s/, '');
      nodes.push(
        <div key={key++} style={{ fontWeight: fontWeight.semibold, color: colors.textPrimary, fontSize: fontSize.callout, marginTop: spacing[4], marginBottom: spacing[1] }}>
          {inlineMarkdown(content)}
        </div>
      );
      continue;
    }

    // Checkbox bullets
    if (/^\[ \]/.test(line) || /^\[x\]/i.test(line)) {
      const done = /^\[x\]/i.test(line);
      const content = line.replace(/^\[.\]\s?/, '');
      nodes.push(
        <div key={key++} style={{ display: 'flex', alignItems: 'flex-start', gap: spacing[2], marginBottom: '3px' }}>
          <span style={{ width: 16, height: 16, borderRadius: '4px', border: `1.5px solid ${done ? colors.success : colors.neutral[300]}`, backgroundColor: done ? colors.success : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
            {done && <Check size={10} color="white" strokeWidth={3} />}
          </span>
          <span style={{ fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.5' }}>{inlineMarkdown(content)}</span>
        </div>
      );
      continue;
    }

    // Regular bullets
    if (/^[-*] /.test(line)) {
      nodes.push(
        <div key={key++} style={{ display: 'flex', alignItems: 'flex-start', gap: spacing[2], marginBottom: '3px' }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: colors.neutral[400], flexShrink: 0, marginTop: '8px' }} />
          <span style={{ fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.5' }}>{inlineMarkdown(line.replace(/^[-*] /, ''))}</span>
        </div>
      );
      continue;
    }

    // Numbered bullets
    if (/^\d+\. /.test(line)) {
      const num = line.match(/^(\d+)\. /)?.[1];
      nodes.push(
        <div key={key++} style={{ display: 'flex', alignItems: 'flex-start', gap: spacing[2], marginBottom: '3px' }}>
          <span style={{ fontSize: '11px', fontWeight: fontWeight.semibold, color: colors.textSecondary, width: 18, flexShrink: 0, marginTop: '3px', textAlign: 'right' }}>{num}.</span>
          <span style={{ fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.5' }}>{inlineMarkdown(line.replace(/^\d+\.\s/, ''))}</span>
        </div>
      );
      continue;
    }

    // "Subject:" / "From:" / key-value lines
    if (/^(Subject|From|To|Cc|Date):/.test(line)) {
      const [key2, ...rest] = line.split(':');
      nodes.push(
        <div key={key++} style={{ fontSize: fontSize.callout, marginBottom: '2px' }}>
          <span style={{ fontWeight: fontWeight.semibold, color: colors.textSecondary }}>{key2}: </span>
          <span style={{ color: colors.textPrimary }}>{rest.join(':').trim()}</span>
        </div>
      );
      continue;
    }

    // Dividers
    if (/^---+$/.test(line.trim())) {
      nodes.push(<div key={key++} style={{ borderTop: `1px solid ${colors.neutral[200]}`, margin: `${spacing[3]} 0` }} />);
      continue;
    }

    // Empty line → spacing
    if (line.trim() === '') {
      nodes.push(<div key={key++} style={{ height: spacing[2] }} />);
      continue;
    }

    // Regular paragraph
    nodes.push(
      <p key={key++} style={{ margin: 0, marginBottom: '3px', fontSize: fontSize.callout, color: colors.textPrimary, lineHeight: '1.6' }}>
        {inlineMarkdown(line)}
      </p>
    );
  }

  return nodes;
}

function inlineMarkdown(text: string): React.ReactNode {
  // Bold: **text** or __text__
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts.map((part, i) => {
    if (/^\*\*(.+)\*\*$/.test(part)) return <strong key={i} style={{ fontWeight: fontWeight.semibold }}>{part.slice(2, -2)}</strong>;
    if (/^__(.+)__$/.test(part)) return <strong key={i} style={{ fontWeight: fontWeight.semibold }}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

// ─── Email parser ─────────────────────────────────────────────────────────────

/**
 * Extracts To / Subject / body from an email_draft body. Handles either:
 *   To: foo@bar.com
 *   Subject: Hello
 *
 *   Hi Foo, ...
 *
 * Or "Subject: ..." alone at the top (no To: line), or just plain text.
 */
function parseEmail(body: string): { to: string; subject: string; body: string } {
  const lines = body.split('\n');
  let to = '';
  let subject = '';
  let cursor = 0;

  // Consume up to ~5 header-like lines at the top
  while (cursor < Math.min(lines.length, 6)) {
    const line = lines[cursor].trim();
    if (line === '') { cursor++; continue; } // tolerate blank lines between headers
    const toMatch      = line.match(/^To:\s*(.*)$/i);
    const subjectMatch = line.match(/^Subject:\s*(.*)$/i);
    if (toMatch)      { to = toMatch[1].trim(); cursor++; continue; }
    if (subjectMatch) { subject = subjectMatch[1].trim(); cursor++; continue; }
    // First non-header line — stop
    break;
  }

  // Skip a single trailing blank line between headers and body
  while (cursor < lines.length && lines[cursor].trim() === '') cursor++;

  return {
    to,
    subject,
    body: lines.slice(cursor).join('\n').trim(),
  };
}

function buildMailto(parsedEmail: { to: string; subject: string; body: string }): string {
  const { to, subject, body } = parsedEmail;
  // Use encodeURIComponent (RFC 3986 — spaces as %20) NOT URLSearchParams (form-encoded — spaces as +).
  // Mail clients honor %20 correctly; many mangle + signs into the body.
  const parts: string[] = [];
  if (subject) parts.push(`subject=${encodeURIComponent(subject)}`);
  if (body)    parts.push(`body=${encodeURIComponent(body)}`);
  const query = parts.join('&');
  // Strip "Name <email>" wrappers — many mailto clients fail on the bracket form.
  const recipient = to.match(/<([^>]+)>/)?.[1] ?? to.trim();
  return `mailto:${encodeURIComponent(recipient)}${query ? `?${query}` : ''}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface RunTaskPanelProps {
  priority: Priority | null;
  onClose: () => void;
  onComplete: (snapshot: object) => void;
}

export function RunTaskPanel({ priority, onClose, onComplete }: RunTaskPanelProps) {
  const [raw, setRaw]           = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [copied, setCopied]       = useState(false);
  const [completed, setCompleted] = useState(false);
  const [mounted, setMounted]     = useState(false);

  // ── Edit + iterate state ────────────────────────────────────────────────────
  const [editing, setEditing]         = useState(false);
  const [editedBody, setEditedBody]   = useState('');
  const [editedTitle, setEditedTitle] = useState('');
  const [followUp, setFollowUp]       = useState('');
  const [iterating, setIterating]     = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bodyRef  = useRef<HTMLDivElement>(null);

  const isOpen = priority !== null;

  // Ensure portal only renders client-side (avoids SSR hydration mismatch)
  useEffect(() => { setMounted(true); }, []);

  // Run whenever priority changes to a non-null value
  useEffect(() => {
    if (!priority) {
      setRaw('');
      setError(null);
      setCompleted(false);
      setEditing(false);
      setEditedBody('');
      setEditedTitle('');
      setFollowUp('');
      setIterating(false);
      return;
    }

    // Abort any previous request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRaw('');
    setError(null);
    setLoading(true);
    setCompleted(false);
    setEditing(false);
    setFollowUp('');

    (async () => {
      try {
        const res = await fetch('/api/priorities/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ priority }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({ error: 'Unknown error' }));
          setError(data.error ?? 'Failed to run task');
          setLoading(false);
          return;
        }

        setLoading(false);

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });

          // Auth sentinel emitted by server when CLI isn't logged in
          if (chunk.includes('\x00AUTH_REQUIRED\x00')) {
            setError(
              'Claude CLI not authenticated.\n\nOpen a terminal and run:\n  claude login\n\nThen restart the dev server.'
            );
            reader.cancel();
            return;
          }

          setRaw((prev) => prev + chunk);
          // Auto-scroll body
          if (bodyRef.current) {
            bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Something went wrong. Try again.');
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priority?.id]);

  function handleCopy() {
    const { body, title } = parseOutput(raw);
    navigator.clipboard.writeText(title ? `${title}\n\n${body}` : body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleComplete() {
    if (!priority) return;
    const snapshot = {
      id: priority.id,
      text: priority.text,
      company: priority.company,
      companyPage: priority.companyPage,
      source: priority.source,
      tag: priority.tag,
      owner: priority.owner,
      priorityLevel: priority.priorityLevel,
      completedAt: new Date().toISOString(),
    };
    onComplete(snapshot);
    setCompleted(true);
    setTimeout(onClose, 600);
  }

  // ── Edit helpers ────────────────────────────────────────────────────────────
  function startEditing() {
    if (!parsed) return;
    setEditedTitle(parsed.title);
    setEditedBody(parsed.body);
    setEditing(true);
  }

  function saveEdits() {
    if (!parsed) return;
    // Reassemble raw output preserving action type so styling/copy remain correct
    const next = `ACTION_TYPE: ${parsed.actionType}\nTITLE: ${editedTitle}\n\n${editedBody}`;
    setRaw(next);
    setEditing(false);
  }

  function cancelEdits() {
    setEditing(false);
  }

  // ── Follow-up iteration ─────────────────────────────────────────────────────
  async function iterate() {
    if (!priority || !followUp.trim() || iterating) return;
    const instruction = followUp.trim();
    const previousOutput = raw;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIterating(true);
    setRaw('');
    setError(null);
    setEditing(false);
    setFollowUp('');

    try {
      const res = await fetch('/api/priorities/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority, previousOutput, followUp: instruction }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Unknown error' }));
        setError(data.error ?? 'Failed to iterate');
        setIterating(false);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk.includes('\x00AUTH_REQUIRED\x00')) {
          setError('Claude CLI not authenticated.\n\nOpen a terminal and run:\n  claude login');
          reader.cancel();
          break;
        }
        setRaw((prev) => prev + chunk);
        if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError('Iteration failed. Try again.');
      }
    } finally {
      setIterating(false);
    }
  }

  const parsed = raw ? parseOutput(raw) : null;
  const meta   = parsed ? ACTION_META[parsed.actionType] : null;

  // Render via portal so position:fixed isn't affected by page-level transforms
  if (!mounted) return null;

  // Panel slide-in
  return createPortal((
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(1,24,20,0.25)',
          zIndex: 100,
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 200ms',
        }}
      />

      {/* Panel */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 560,
          backgroundColor: colors.white,
          zIndex: 101,
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 250ms cubic-bezier(0.4,0,0.2,1)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 40px rgba(1,24,20,0.12)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: `${spacing[5]} ${spacing[6]}`,
            borderBottom: `1px solid ${colors.neutral[100]}`,
            display: 'flex',
            alignItems: 'flex-start',
            gap: spacing[3],
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Action type badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
              <Sparkles size={13} color={meta?.color ?? colors.textSecondary} />
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: fontWeight.semibold,
                  color: meta?.color ?? colors.textSecondary,
                  backgroundColor: meta?.bg ?? colors.neutral[100],
                  padding: `2px ${spacing[2]}`,
                  borderRadius: '5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {loading ? 'Thinking…' : (meta?.label ?? 'Action Plan')}
              </span>
            </div>
            {/* Task text */}
            <p
              style={{
                margin: 0,
                fontSize: fontSize.headline,
                fontWeight: fontWeight.semibold,
                color: colors.textPrimary,
                lineHeight: '1.35',
              }}
            >
              {priority?.text ?? ''}
            </p>
            {priority?.company && (
              <span
                style={{
                  display: 'inline-block',
                  marginTop: spacing[1],
                  fontSize: '11px',
                  fontWeight: fontWeight.medium,
                  color: colors.primary.brand,
                  backgroundColor: `${colors.primary.brand}12`,
                  padding: `1px ${spacing[2]}`,
                  borderRadius: '4px',
                }}
              >
                {priority.company}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              flexShrink: 0,
              width: 28,
              height: 28,
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: colors.neutral[100],
              color: colors.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: `${spacing[5]} ${spacing[6]}`,
          }}
        >
          {/* Loading state — initial spinner before any text arrives */}
          {loading && !raw && (
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], color: colors.textSecondary }}>
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: fontSize.callout }}>Analysing context…</span>
            </div>
          )}

          {/* Working state — text is streaming but ACTION_TYPE marker hasn't
              arrived yet (Claude is narrating its MCP tool calls). Show the
              narration in a subtle box so the user knows progress is happening. */}
          {!loading && raw && !error && parsed && !parsed.foundMarker && (
            <div
              style={{
                padding: spacing[4],
                backgroundColor: colors.neutral[50],
                borderRadius: '10px',
                border: `1px solid ${colors.neutral[100]}`,
                display: 'flex',
                gap: spacing[3],
                alignItems: 'flex-start',
              }}
            >
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite', flexShrink: 0, marginTop: '2px', color: colors.textSecondary }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '11px', fontWeight: fontWeight.semibold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: spacing[2] }}>
                  Working
                </div>
                <div style={{ fontSize: fontSize.footnote, color: colors.textSecondary, lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                  {parsed.preMarker || 'Searching Outlook and resolving contacts…'}
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                padding: spacing[4],
                backgroundColor: '#FEF2F2',
                borderRadius: '10px',
                border: `1px solid #FECACA`,
              }}
            >
              <p style={{ margin: 0, fontSize: fontSize.callout, color: '#DC2626', fontWeight: fontWeight.medium }}>
                {error}
              </p>
              {error.includes('ANTHROPIC_API_KEY') && (
                <p style={{ margin: `${spacing[2]} 0 0`, fontSize: fontSize.footnote, color: '#7F1D1D' }}>
                  Add <code>ANTHROPIC_API_KEY=sk-ant-...</code> to your <code>.env.local</code> and restart the dev server.
                </p>
              )}
            </div>
          )}

          {/* ── EDIT MODE ── editable textarea swaps the rendered view ── */}
          {editing && parsed && !loading && !iterating && (
            <div>
              <input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                placeholder="Title"
                style={{
                  width: '100%',
                  fontSize: fontSize.title2,
                  fontWeight: fontWeight.semibold,
                  color: colors.textPrimary,
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: '8px',
                  padding: `${spacing[2]} ${spacing[3]}`,
                  marginBottom: spacing[3],
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
              <textarea
                value={editedBody}
                onChange={(e) => setEditedBody(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: 360,
                  fontSize: fontSize.callout,
                  color: colors.textPrimary,
                  lineHeight: '1.55',
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: '8px',
                  padding: spacing[3],
                  fontFamily: 'inherit',
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: spacing[2], marginTop: spacing[3] }}>
                <button
                  onClick={saveEdits}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[2],
                    padding: `${spacing[2]} ${spacing[4]}`,
                    fontSize: fontSize.footnote,
                    fontWeight: fontWeight.semibold,
                    color: colors.white,
                    backgroundColor: colors.primary.brand,
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <Check size={13} /> Save edits
                </button>
                <button
                  onClick={cancelEdits}
                  style={{
                    padding: `${spacing[2]} ${spacing[4]}`,
                    fontSize: fontSize.footnote,
                    color: colors.textSecondary,
                    backgroundColor: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Generated title (read mode) — only after ACTION_TYPE arrived */}
          {!editing && parsed?.foundMarker && parsed.title && !loading && (
            <h2
              style={{
                margin: `0 0 ${spacing[4]}`,
                fontSize: fontSize.title2,
                fontWeight: fontWeight.semibold,
                color: colors.textPrimary,
                lineHeight: '1.3',
              }}
            >
              {parsed.title}
            </h2>
          )}

          {/* Generated content (read mode) — only after ACTION_TYPE arrived */}
          {!editing && parsed?.foundMarker && parsed.body && (
            <div>{renderMarkdown(parsed.body)}</div>
          )}

          {/* Streaming cursor */}
          {!loading && !editing && raw && !error && !iterating && (
            <span
              style={{
                display: 'inline-block',
                width: 2,
                height: '1em',
                backgroundColor: colors.primary.brand,
                marginLeft: 2,
                verticalAlign: 'text-bottom',
                animation: 'blink 1s step-end infinite',
              }}
            />
          )}

          {/* Iterating spinner */}
          {iterating && (
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[2], color: colors.textSecondary, marginTop: spacing[3] }}>
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: fontSize.callout }}>Refining…</span>
            </div>
          )}
        </div>

        {/* ── Follow-up input (above footer) ── */}
        {raw && !error && !loading && (
          <div
            style={{
              padding: `${spacing[3]} ${spacing[6]}`,
              borderTop: `1px solid ${colors.neutral[100]}`,
              backgroundColor: colors.neutral[50],
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: spacing[2],
                backgroundColor: colors.white,
                border: `1px solid ${colors.neutral[200]}`,
                borderRadius: '10px',
                padding: spacing[2],
              }}
            >
              <textarea
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    iterate();
                  }
                }}
                placeholder="Refine — e.g. 'make it shorter', 'add pricing question', 'less formal tone'…"
                disabled={iterating}
                rows={2}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: fontSize.callout,
                  color: colors.textPrimary,
                  backgroundColor: 'transparent',
                  fontFamily: 'inherit',
                  resize: 'none',
                  lineHeight: '1.4',
                  padding: `${spacing[1]} ${spacing[2]}`,
                }}
              />
              <button
                onClick={iterate}
                disabled={!followUp.trim() || iterating}
                title="Send refinement (⌘+Enter)"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '8px',
                  border: 'none',
                  cursor: !followUp.trim() || iterating ? 'default' : 'pointer',
                  backgroundColor: followUp.trim() && !iterating ? colors.primary.brand : colors.neutral[200],
                  color: colors.white,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {iterating ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} />}
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        {raw && !error && (
          <div
            style={{
              padding: `${spacing[4]} ${spacing[6]}`,
              borderTop: `1px solid ${colors.neutral[100]}`,
              display: 'flex',
              gap: spacing[3],
              alignItems: 'center',
            }}
          >
            <button
              onClick={handleCopy}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[4]}`,
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.medium,
                color: colors.textSecondary,
                backgroundColor: colors.neutral[100],
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              {copied ? <Check size={13} color={colors.success} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>

            <button
              onClick={editing ? cancelEdits : startEditing}
              disabled={iterating}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[4]}`,
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.medium,
                color: editing ? colors.primary.brand : colors.textSecondary,
                backgroundColor: editing ? `${colors.primary.brand}15` : colors.neutral[100],
                border: 'none',
                borderRadius: '8px',
                cursor: iterating ? 'default' : 'pointer',
              }}
            >
              {editing ? <RotateCcw size={13} /> : <Pencil size={13} />}
              {editing ? 'Editing…' : 'Edit'}
            </button>

            <div style={{ flex: 1 }} />

            {/* Send / Open via Outlook — only for email drafts */}
            {parsed?.actionType === 'email_draft' && !editing && (() => {
              // If Claude created a draft in Outlook via MCP, link straight to it.
              // Otherwise fall back to a mailto: compose with subject + body.
              if (parsed.draftId) {
                // Outlook Web deeplink to the draft. Microsoft Graph message IDs
                // are URL-safe-base64-ish; we still encodeURIComponent to be safe.
                const draftUrl = `https://outlook.office.com/mail/deeplink/compose?ItemID=${encodeURIComponent(parsed.draftId)}`;
                return (
                  <a
                    href={draftUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: spacing[2],
                      padding: `${spacing[2]} ${spacing[4]}`,
                      fontSize: fontSize.footnote,
                      fontWeight: fontWeight.semibold,
                      color: colors.white,
                      backgroundColor: '#0078D4',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      textDecoration: 'none',
                    }}
                  >
                    <Mail size={13} />
                    {parsed.draftIsReply ? 'Open Reply Draft' : 'Open Draft in Outlook'}
                  </a>
                );
              }

              // Fallback — mailto compose (no thread linkage)
              const email = parseEmail(parsed.body);
              return (
                <a
                  href={buildMailto(email)}
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `To: ${email.to}\nSubject: ${email.subject}\n\n${email.body}`
                    ).catch(() => {});
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: spacing[2],
                    padding: `${spacing[2]} ${spacing[4]}`,
                    fontSize: fontSize.footnote,
                    fontWeight: fontWeight.semibold,
                    color: colors.white,
                    backgroundColor: '#0078D4',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textDecoration: 'none',
                  }}
                >
                  <Mail size={13} />
                  Send via Outlook
                </a>
              );
            })()}

            <button
              onClick={handleComplete}
              disabled={completed}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                padding: `${spacing[2]} ${spacing[4]}`,
                fontSize: fontSize.footnote,
                fontWeight: fontWeight.semibold,
                color: completed ? colors.success : colors.white,
                backgroundColor: completed ? `${colors.success}15` : colors.primary.brand,
                border: 'none',
                borderRadius: '8px',
                cursor: completed ? 'default' : 'pointer',
                transition: '150ms',
              }}
            >
              <Check size={13} />
              {completed ? 'Completed!' : 'Mark complete'}
            </button>
          </div>
        )}
      </div>

      {/* Blink animation */}
      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
      `}</style>
    </>
  ), document.body);
}

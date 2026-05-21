'use client';

import React, { useState, useRef, useEffect } from 'react';
import { BOREAL_TEAM, findMember } from '@/lib/team';
import { Avatar } from '@/components/ui/Avatar';
import { colors, spacing, fontSize, fontWeight, borderRadius, shadows } from '@/lib/tokens';

/**
 * Textarea-like input with @mention autocomplete.
 *
 * The value stored is the raw text, with mentions written as "@<userId>"
 * tokens (e.g. "@sam"). On display, use `renderWithMentions()` to swap
 * those tokens for styled chips.
 */
export function MentionInput({
  value,
  onChange,
  onMentionsChange,
  placeholder,
  onSubmit,
  rows = 2,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Called whenever the set of @userId tokens in the body changes. */
  onMentionsChange?: (ids: string[]) => void;
  placeholder?: string;
  /** Submit on Cmd/Ctrl+Enter. */
  onSubmit?: () => void;
  rows?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [picker, setPicker] = useState<{
    query: string;
    /** Index in `value` where the "@" sits. */
    start: number;
  } | null>(null);
  const [hoverIdx, setHoverIdx] = useState(0);

  // Recompute mentioned IDs whenever the body changes.
  useEffect(() => {
    if (!onMentionsChange) return;
    const ids = parseMentions(value);
    onMentionsChange(ids);
  }, [value, onMentionsChange]);

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value;
    onChange(next);

    // Detect open @-token at the cursor
    const cursor = e.target.selectionStart ?? next.length;
    const before = next.slice(0, cursor);
    const m = before.match(/(?:^|\s)@([\w-]*)$/);
    if (m) {
      const start = cursor - m[1].length - 1;
      setPicker({ query: m[1], start });
      setHoverIdx(0);
    } else {
      setPicker(null);
    }
  }

  function pick(memberId: string) {
    if (!picker || !ref.current) return;
    const before = value.slice(0, picker.start);
    const after  = value.slice((ref.current.selectionStart ?? value.length));
    const inserted = `@${memberId} `;
    const next = `${before}${inserted}${after}`;
    onChange(next);
    setPicker(null);
    // Restore focus and move cursor past the inserted token
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (picker) {
      const matches = filterMembers(picker.query);
      if (e.key === 'ArrowDown') { e.preventDefault(); setHoverIdx((i) => Math.min(matches.length - 1, i + 1)); return; }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setHoverIdx((i) => Math.max(0, i - 1)); return; }
      if (e.key === 'Enter' || e.key === 'Tab') {
        const m = matches[hoverIdx];
        if (m) { e.preventDefault(); pick(m.id); return; }
      }
      if (e.key === 'Escape') { e.preventDefault(); setPicker(null); return; }
    }
    if (onSubmit && (e.key === 'Enter') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit();
    }
  }

  const matches = picker ? filterMembers(picker.query) : [];

  return (
    <div style={{ position: 'relative' }}>
      <textarea
        ref={ref}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKey}
        placeholder={placeholder ?? 'Write a comment… (type @ to mention)'}
        rows={rows}
        style={{
          width: '100%',
          padding: spacing[3],
          fontSize: fontSize.footnote,
          color: colors.textPrimary,
          backgroundColor: colors.white,
          border: `1px solid ${colors.neutral[200]}`,
          borderRadius: borderRadius.md,
          outline: 'none',
          resize: 'vertical',
          fontFamily: 'inherit',
          lineHeight: 1.45,
          boxSizing: 'border-box',
        }}
      />

      {picker && matches.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: 4,
            backgroundColor: colors.white,
            border: `1px solid ${colors.neutral[200]}`,
            borderRadius: borderRadius.md,
            boxShadow: shadows.lg,
            padding: spacing[1],
            minWidth: 200,
            zIndex: 50,
          }}
        >
          {matches.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onMouseEnter={() => setHoverIdx(i)}
              onClick={() => pick(m.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: spacing[2],
                width: '100%',
                padding: `${spacing[2]} ${spacing[3]}`,
                fontSize: fontSize.footnote,
                color: colors.textPrimary,
                backgroundColor: i === hoverIdx ? colors.neutral[100] : 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                borderRadius: borderRadius.sm,
                fontFamily: 'inherit',
              }}
            >
              <Avatar id={m.id} size={20} />
              <span style={{ fontWeight: fontWeight.medium }}>{m.fullName}</span>
              <span style={{ marginLeft: 'auto', fontSize: '10px', color: colors.neutral[400] }}>
                @{m.id}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const VALID_IDS: Set<string> = new Set(BOREAL_TEAM.map((m) => m.id));

function filterMembers(query: string) {
  const q = query.toLowerCase();
  return BOREAL_TEAM.filter(
    (m) =>
      m.id.startsWith(q) ||
      m.name.toLowerCase().startsWith(q) ||
      m.fullName.toLowerCase().includes(q),
  );
}

export function parseMentions(body: string): string[] {
  const ids = new Set<string>();
  const re = /@([\w-]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    if (VALID_IDS.has(m[1])) ids.add(m[1]);
  }
  return [...ids];
}

/**
 * Renders body text with @userId tokens swapped for styled chips.
 * Returns an array of React nodes (mix of strings and chip elements).
 */
export function renderWithMentions(body: string): React.ReactNode {
  const re = /@([\w-]+)/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(body)) !== null) {
    if (m.index > last) parts.push(body.slice(last, m.index));
    const id = m[1];
    if (VALID_IDS.has(id)) {
      const member = findMember(id);
      parts.push(
        <span
          key={`mention-${key++}`}
          title={member?.fullName ?? id}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            padding: '0 5px',
            backgroundColor: `${colors.primary.brand}12`,
            color: colors.primary.brand,
            fontWeight: fontWeight.semibold,
            borderRadius: 4,
          }}
        >
          @{member?.name ?? id}
        </span>,
      );
    } else {
      parts.push(`@${id}`);
    }
    last = m.index + m[0].length;
  }
  if (last < body.length) parts.push(body.slice(last));
  return parts;
}

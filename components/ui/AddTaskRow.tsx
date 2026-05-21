'use client';

import { useState, useRef, useEffect } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { BOREAL_TEAM } from '@/lib/team';
import { colors, spacing, fontSize, fontWeight } from '@/lib/tokens';

/**
 * Inline single-row form for adding a task to a pillar.
 * Used on /actions and /pillars/[id].
 */
export function AddTaskRow({
  pillarLabel,
  onAdd,
  onCancel,
}: {
  pillarLabel: string;
  onAdd: (text: string, owner: string | null, dueDate: string | null) => void;
  onCancel: () => void;
}) {
  const [text, setText]   = useState('');
  const [owner, setOwner] = useState<string | null>(null);
  const [dueDate, setDue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim()) onAdd(text.trim(), owner, dueDate || null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing[3],
        padding: `${spacing[2]} ${spacing[3]}`,
        backgroundColor: colors.neutral[50],
        borderBottom: `1px solid ${colors.neutral[100]}`,
        borderLeft: `2px solid ${colors.primary.brand}`,
      }}
    >
      <div
        style={{
          width: 16, height: 16, borderRadius: '50%',
          border: `1.5px solid ${colors.neutral[300]}`,
          flexShrink: 0,
        }}
      />
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}
        placeholder={`New task in ${pillarLabel}…`}
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          fontSize: fontSize.footnote,
          color: colors.textPrimary,
          backgroundColor: 'transparent',
          fontFamily: 'inherit',
          minWidth: 0,
        }}
      />
      <div style={{ display: 'flex', gap: 4 }}>
        {BOREAL_TEAM.map((m) => {
          const selected = owner === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setOwner(selected ? null : m.id)}
              title={m.fullName}
              style={{
                width: 22, height: 22, borderRadius: '50%',
                border: selected ? `2px solid ${colors.primary.brand}` : `1px solid transparent`,
                padding: 0,
                background: 'none',
                cursor: 'pointer',
                opacity: owner === null || selected ? 1 : 0.4,
                transition: 'opacity 120ms',
              }}
            >
              <Avatar id={m.id} size={selected ? 18 : 20} />
            </button>
          );
        })}
      </div>
      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDue(e.target.value)}
        style={{
          fontSize: '11px',
          border: `1px solid ${colors.neutral[200]}`,
          borderRadius: 5,
          padding: '3px 6px',
          backgroundColor: colors.white,
          color: colors.textPrimary,
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />
      <button
        type="submit"
        disabled={!text.trim()}
        style={{
          padding: `4px 10px`,
          fontSize: '11px',
          fontWeight: fontWeight.semibold,
          color: colors.white,
          backgroundColor: colors.primary.brand,
          border: 'none',
          borderRadius: 5,
          cursor: text.trim() ? 'pointer' : 'default',
          opacity: text.trim() ? 1 : 0.4,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        Add
      </button>
      <button
        type="button"
        onClick={onCancel}
        style={{
          fontSize: '11px',
          color: colors.textSecondary,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        Cancel
      </button>
    </form>
  );
}

'use client';

import { findMember } from '@/lib/team';
import { AVATAR_COLOR, DEFAULT_AVATAR_COLOR } from '@/lib/avatarColor';
import { colors, fontWeight } from '@/lib/tokens';

export function Avatar({ id, size = 24, title }: { id: string | null; size?: number; title?: string }) {
  const m = id ? findMember(id) : null;
  if (!m) {
    return (
      <div
        title={title ?? 'Unassigned'}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          backgroundColor: colors.neutral[200],
          color: colors.neutral[500],
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: size * 0.4,
          fontWeight: fontWeight.bold,
          fontFamily: '"Plus Jakarta Sans", -apple-system, system-ui, sans-serif',
          flexShrink: 0,
          border: `2px solid ${colors.white}`,
        }}
      >
        ?
      </div>
    );
  }
  const bg = AVATAR_COLOR[m.id] ?? DEFAULT_AVATAR_COLOR;
  return (
    <div
      title={title ?? m.fullName}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: bg,
        color: colors.white,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.4,
        fontWeight: fontWeight.bold,
        fontFamily: '"Plus Jakarta Sans", -apple-system, system-ui, sans-serif',
        letterSpacing: '0.5px',
        flexShrink: 0,
        border: `2px solid ${colors.white}`,
      }}
    >
      {m.initials}
    </div>
  );
}

export function AvatarStack({ ids, size = 22 }: { ids: string[]; size?: number }) {
  return (
    <div style={{ display: 'inline-flex' }}>
      {ids.map((id, i) => (
        <div key={id} style={{ marginLeft: i === 0 ? 0 : -size * 0.3 }}>
          <Avatar id={id} size={size} />
        </div>
      ))}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { Sparkles, ChevronLeft } from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';

/**
 * Small badge shown at the top of every /mockups/* page so it's
 * unmistakable that the screen is a static preview, not real data.
 */
export function MockupBanner() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: spacing[3],
        marginBottom: spacing[5],
      }}
    >
      <Link
        href="/mockups"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          color: colors.textSecondary,
          textDecoration: 'none',
          fontSize: fontSize.caption,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        <ChevronLeft size={14} /> All mockups
      </Link>

      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '3px 9px',
          fontSize: '10px',
          fontWeight: fontWeight.bold,
          letterSpacing: '0.6px',
          textTransform: 'uppercase',
          color: colors.primary.brand,
          backgroundColor: colors.accent,
          borderRadius: borderRadius.sm,
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        <Sparkles size={10} /> Mockup · not real data
      </span>
    </div>
  );
}

import React from 'react';
import { colors, spacing, fontSize, fontWeight } from '@/lib/tokens';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}

// The standard header at the top of every page: title, optional subtitle,
// and an optional `right` slot for buttons.
export function PageHeader({ title, subtitle, right, children }: PageHeaderProps) {
  return (
    <div
      style={{
        marginBottom: spacing[6],
        paddingBottom: spacing[5],
        borderBottom: `1px solid ${colors.neutral[200]}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: spacing[4],
        }}
      >
        <div>
          <h1
            style={{
              fontSize: fontSize.title2,
              fontWeight: fontWeight.bold,
              color: colors.textPrimary,
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              style={{
                fontSize: fontSize.callout,
                color: colors.textSecondary,
                margin: `${spacing[2]} 0 0`,
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {right && <div style={{ flexShrink: 0 }}>{right}</div>}
      </div>
      {children && <div style={{ marginTop: spacing[4] }}>{children}</div>}
    </div>
  );
}

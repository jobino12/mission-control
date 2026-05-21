import React from 'react';
import { colors, borderRadius, spacing, fontSize, fontWeight } from '@/lib/tokens';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, React.CSSProperties> = {
  default: {
    backgroundColor: colors.neutral[100],
    color: colors.neutral[700],
  },
  success: {
    backgroundColor: `${colors.success}15`,
    color: colors.success,
  },
  warning: {
    backgroundColor: `${colors.warning}15`,
    color: colors.warning,
  },
  error: {
    backgroundColor: `${colors.error}15`,
    color: colors.error,
  },
  info: {
    backgroundColor: `${colors.info}15`,
    color: colors.info,
  },
};

export const Badge = ({
  variant = 'default',
  className = '',
  style,
  children,
  ...props
}: BadgeProps) => {
  const badgeStyles: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing[1],
    padding: `${spacing[1]} ${spacing[2]}`,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.medium,
    borderRadius: borderRadius.full,
    ...variantStyles[variant],
    ...style,
  };

  return (
    <span className={className} style={badgeStyles} {...props}>
      {children}
    </span>
  );
};

import React from 'react';
import { colors, borderRadius, spacing, fontSize, fontWeight, transitions, shadows } from '@/lib/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: colors.primary.brand,
    color: colors.white,
    border: 'none',
    boxShadow: shadows.brandGlow,
  },
  secondary: {
    backgroundColor: 'transparent',
    color: colors.primary.dark,
    border: `1px solid ${colors.primary.dark}`,
  },
  ghost: {
    backgroundColor: 'transparent',
    color: colors.neutral[700],
    border: `1px solid ${colors.neutral[300]}`,
  },
  danger: {
    backgroundColor: 'transparent',
    color: colors.error,
    border: `1px solid ${colors.error}`,
  },
};

const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
  sm: {
    padding: `${spacing[2]} ${spacing[3]}`,
    fontSize: fontSize.footnote,
    minHeight: '32px',
  },
  md: {
    padding: `${spacing[3]} ${spacing[5]}`,
    fontSize: fontSize.callout,
    minHeight: '44px',
  },
  lg: {
    padding: `${spacing[4]} ${spacing[6]}`,
    fontSize: fontSize.body,
    minHeight: '52px',
  },
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  className = '',
  style,
  children,
  ...props
}: ButtonProps) => {
  const baseStyles: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    fontWeight: fontWeight.semibold,
    borderRadius: borderRadius.full,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    transition: transitions.fast,
    opacity: disabled || loading ? 0.5 : 1,
    width: fullWidth ? '100%' : 'auto',
    ...variantStyles[variant],
    ...sizeStyles[size],
    ...style,
  };

  const [isHovered, setIsHovered] = React.useState(false);

  const hoverStyles: React.CSSProperties = isHovered && !disabled && !loading
    ? variant === 'primary'
      ? { backgroundColor: colors.primary.brandHover }
      : variant === 'secondary'
      ? { backgroundColor: colors.neutral[100] }
      : variant === 'ghost'
      ? { backgroundColor: colors.neutral[50] }
      : variant === 'danger'
      ? { backgroundColor: `${colors.error}10` }
      : {}
    : {};

  return (
    <button
      className={className}
      style={{ ...baseStyles, ...hoverStyles }}
      disabled={disabled || loading}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="12" cy="12" r="10" strokeWidth="3" stroke="currentColor" strokeOpacity="0.25" />
          <path d="M12 2a10 10 0 0 1 10 10" strokeWidth="3" stroke="currentColor" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
};

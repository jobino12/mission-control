import React from 'react';
import { colors } from '@/lib/tokens';

interface SpinnerProps {
  size?: number;
  className?: string;
}

// A simple spinning ring. Shows while data is loading.
export const Spinner = ({ size = 24, className = '' }: SpinnerProps) => {
  return (
    <svg
      className={`animate-spin ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ display: 'inline-block' }}
    >
      <circle cx="12" cy="12" r="10" strokeWidth="3" stroke={colors.neutral[200]} />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        strokeWidth="3"
        stroke={colors.primary.brand}
        strokeLinecap="round"
      />
    </svg>
  );
};

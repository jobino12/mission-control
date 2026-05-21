import React from 'react';
import { borderRadius, shadows, spacing, colors } from '@/lib/tokens';

type Padding = keyof typeof spacing;
type Radius = keyof typeof borderRadius;
type Shadow = keyof typeof shadows;

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: Padding;
  radius?: Radius;
  shadow?: Shadow;
  border?: boolean;
  hoverable?: boolean;
  children: React.ReactNode;
}

export const Card = ({
  padding = 5,
  radius = '3xl',
  shadow = 'card',
  border = true,
  hoverable = false,
  className = '',
  style,
  children,
  ...props
}: CardProps) => {
  const styles: React.CSSProperties = {
    backgroundColor: colors.white,
    padding: spacing[padding],
    borderRadius: borderRadius[radius],
    boxShadow: shadows[shadow],
    border: border ? `1px solid ${colors.neutral[200]}` : 'none',
    transition: hoverable ? 'box-shadow 150ms ease-in-out, transform 150ms ease-in-out' : undefined,
    cursor: hoverable ? 'pointer' : undefined,
    ...style,
  };

  return (
    <div className={className} style={styles} {...props}>
      {children}
    </div>
  );
};

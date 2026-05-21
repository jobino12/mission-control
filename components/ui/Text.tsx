import React from 'react';
import { fontSize, fontWeight, fontFamily } from '@/lib/tokens';

type TextVariant =
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption';

type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold' | 'black';

interface TextProps extends React.HTMLAttributes<HTMLElement> {
  variant?: TextVariant;
  weight?: TextWeight;
  color?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div';
  children: React.ReactNode;
}

export const Text = ({
  variant = 'body',
  weight = 'regular',
  color = 'inherit',
  as: Component = 'p',
  className = '',
  style,
  children,
  ...props
}: TextProps) => {
  const styles: React.CSSProperties = {
    fontSize: fontSize[variant],
    fontWeight: fontWeight[weight],
    fontFamily: fontFamily.system,
    color,
    margin: 0,
    ...style,
  };

  return (
    <Component className={className} style={styles} {...props}>
      {children}
    </Component>
  );
};

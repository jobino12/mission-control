import React from 'react';
import { colors, borderRadius, spacing, fontSize, fontWeight, transitions } from '@/lib/tokens';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className = '', style, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);

    const inputStyles: React.CSSProperties = {
      width: '100%',
      padding: `${spacing[3]} ${spacing[3]}`,
      paddingLeft: leftIcon ? spacing[10] : spacing[3],
      paddingRight: rightIcon ? spacing[10] : spacing[3],
      fontSize: fontSize.body,
      fontWeight: fontWeight.regular,
      backgroundColor: colors.neutral[50],
      border: `1px solid ${error ? colors.error : isFocused ? colors.primary.dark : colors.neutral[200]}`,
      borderRadius: borderRadius.lg,
      outline: 'none',
      transition: transitions.fast,
      ...style,
    };

    return (
      <div className={className} style={{ width: '100%' }}>
        {label && (
          <label
            style={{
              display: 'block',
              marginBottom: spacing[2],
              fontSize: fontSize.footnote,
              fontWeight: fontWeight.medium,
              color: colors.neutral[700],
            }}
          >
            {label}
          </label>
        )}
        <div style={{ position: 'relative' }}>
          {leftIcon && (
            <div
              style={{
                position: 'absolute',
                left: spacing[3],
                top: '50%',
                transform: 'translateY(-50%)',
                color: colors.neutral[400],
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            style={inputStyles}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
          />
          {rightIcon && (
            <div
              style={{
                position: 'absolute',
                right: spacing[3],
                top: '50%',
                transform: 'translateY(-50%)',
                color: colors.neutral[400],
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {rightIcon}
            </div>
          )}
        </div>
        {(error || helperText) && (
          <p
            style={{
              marginTop: spacing[1],
              fontSize: fontSize.caption,
              color: error ? colors.error : colors.neutral[500],
            }}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

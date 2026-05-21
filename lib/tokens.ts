/**
 * Design System Tokens
 * ---------------------
 * This is the ONE file that defines how the whole app looks.
 * Every component reads its colors, spacing, and fonts from here.
 *
 * To rebrand the app, you mostly only edit the `colors` block below.
 * Look for the "CHANGE ME" markers.
 */

export const colors = {
  // --- Brand colors ---------------------------------------------------
  primary: {
    black: '#011814',
    dark: '#021C18',        // Bg_Dark — deepest forest
    brand: '#26403D',       // Object — dark forest teal (buttons, active nav)
    brandHover: '#1e3330',  // darker teal, used on hover
  },

  // --- Boreal accent --------------------------------------------------
  accent: '#C7F29C',        // Lime green — for CTAs, highlights, badges
  bgDark: '#021C18',

  // --- Semantic colors (status meanings) ------------------------------
  success: '#16A34A',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#26403D',

  // --- Neutrals (greys) -----------------------------------------------
  white: '#FFFFFF',
  black: '#011814',
  textPrimary: '#011814',
  textSecondary: '#5E7470',
  neutral: {
    50: '#F9F7F1',   // Bg_Light — Boreal cream
    100: '#F0EFEA',  // Bg_Blended
    200: '#E5E6E6',  // Bg_Soft
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },

  // --- Backgrounds ----------------------------------------------------
  bg: {
    light: '#F9F7F1',  // Boreal cream
    card: '#FFFFFF',
  },
} as const;

export const spacing = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
} as const;

export const borderRadius = {
  none: '0px',
  sm: '6px',
  md: '10px',
  lg: '14px',
  xl: '18px',
  '2xl': '22px',
  '3xl': '26px',
  full: '9999px',
} as const;

export const fontSize = {
  largeTitle: '34px',
  title1: '28px',
  title2: '22px',
  title3: '20px',
  headline: '17px',
  body: '17px',
  callout: '16px',
  subheadline: '15px',
  footnote: '13px',
  caption: '12px',
} as const;

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
} as const;

export const fontFamily = {
  system: '"Crimson Pro", Georgia, "Times New Roman", serif',
} as const;

export const shadows = {
  card: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
  subtle: '0 1px 2px rgba(0, 0, 0, 0.05)',
  modal: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  brandGlow: '0 10px 20px -10px rgba(2, 28, 24, 0.4)',
} as const;

export const zIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modal: 40,
  popover: 50,
  toast: 60,
} as const;

export const transitions = {
  fast: '150ms ease-in-out',
  base: '300ms ease-in-out',
  slow: '500ms ease-in-out',
} as const;

export const layout = {
  sidebar: {
    width: '240px',
  },
  // Width of the slide-in side panel (see components/ui/SidePanel.tsx).
  detailDrawer: {
    width: '420px',
  },
} as const;

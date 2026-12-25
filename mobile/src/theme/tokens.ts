/**
 * SAAF KARACHI — MOBILE DESIGN TOKENS
 * Synced 1:1 with app/theme.css
 */
export const SK_COLORS = {
  // Brand
  primary: '#087C55',
  primaryHover: '#066746',
  primaryActive: '#05563C',
  secondary: '#0B9468',
  forest: '#173F30',

  // Surfaces
  background: '#F7F8F1',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5EF',
  mint: '#E9F4EB',
  mintLight: '#F1F8F1',

  // Typography
  text: '#173F30',
  textSecondary: '#78877D',
  textMuted: '#9AA69D',
  textOnPrimary: '#FFFFFF',
  textOnDark: '#FFFFFF',

  // Borders
  border: '#E7EDE6',
  borderHover: '#B8D8C0',

  // Semantic states
  success: '#27814E',
  successBg: '#E5F3E7',
  warning: '#B7791F',
  warningBg: '#FFF2D8',
  danger: '#D65353',
  dangerHover: '#B83E3E',
  dangerBg: '#FCEAEA',
  info: '#347C9B',
  infoBg: '#E2F1F8',

  // Special accents
  amber: '#F2B94B',
  sky: '#83CBEA',
} as const;

export const SK_RADII = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const SK_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const SK_SHADOWS = {
  sm: {
    shadowColor: '#173F30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#173F30',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 4,
  },
} as const;

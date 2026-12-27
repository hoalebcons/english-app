export const Colors = {
  // Brand yellow palette (playful, bright, Duolingo-inspired)
  yellow: '#FFD400',
  yellowBright: '#FFE047',
  yellowShadow: '#D4A500',
  yellowSoft: '#FFF6C2',
  yellowBorder: '#F2C94C',
  yellowDeepText: '#5C4300',

  // Surfaces & neutrals
  background: '#FFFDF4',
  surface: '#FFFFFF',
  surfaceMuted: '#F9F5E3',
  border: '#ECE3C2',
  borderStrong: '#DDD09E',
  text: '#2B250E',
  textSecondary: '#6F643E',
  textMuted: '#998E68',

  // Semantic feedback colors
  success: '#58CC02',
  successShadow: '#439E00',
  successSoft: '#E8FBD6',
  successText: '#2F6F00',

  error: '#FF4B4B',
  errorShadow: '#D63232',
  errorSoft: '#FFE8E8',
  errorText: '#A81C1C',

  hint: '#FF9600',
  hintShadow: '#D17A00',
  hintSoft: '#FFF1D6',
  hintText: '#8A4F00',

  info: '#1CB0F6',
  infoShadow: '#1289C4',
  infoSoft: '#E3F6FF',
  infoText: '#0C6591',

  white: '#FFFFFF',
  overlay: 'rgba(43, 37, 14, 0.45)',
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const Typography = {
  appTitle: 26,
  sectionTitle: 19,
  body: 15,
  bodyLarge: 16,
  sentence: 17,
  caption: 13,
  small: 12,
} as const;

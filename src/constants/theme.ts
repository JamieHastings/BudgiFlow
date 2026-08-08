export const Colors = {
  primary: '#6C63FF',
  primaryLight: '#8B85FF',
  primaryDark: '#4A43CC',
  secondary: '#FF6584',
  secondaryLight: '#FF8FA3',
  accent: '#43D9AD',
  accentLight: '#6EECD0',
  warning: '#FFB347',
  warningLight: '#FFC97A',
  danger: '#FF5252',
  dangerLight: '#FF7B7B',
  success: '#4CAF50',
  successLight: '#81C784',
  gold: '#FFD700',
  goldLight: '#FFE657',

  background: '#0F0F1A',
  surface: '#1A1A2E',
  surfaceLight: '#252540',
  surfaceLighter: '#2F2F55',
  card: '#1E1E35',
  cardBorder: '#2A2A45',

  text: '#FFFFFF',
  textSecondary: '#B0B0CC',
  textMuted: '#6B6B8A',
  textInverse: '#0F0F1A',

  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  gradientPrimary: ['#6C63FF', '#4A43CC'] as [string, string],
  gradientSuccess: ['#43D9AD', '#2DB08C'] as [string, string],
  gradientWarning: ['#FFB347', '#FF8C00'] as [string, string],
  gradientDanger: ['#FF6584', '#FF2D55'] as [string, string],
  gradientGold: ['#FFD700', '#FF8C00'] as [string, string],
  gradientCard: ['#1E1E35', '#252540'] as [string, string],
};

export const Typography = {
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 22, fontWeight: '700' as const },
  h4: { fontSize: 18, fontWeight: '600' as const },
  h5: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  caption: { fontSize: 11, fontWeight: '400' as const },
  label: { fontSize: 12, fontWeight: '600' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
  number: { fontSize: 36, fontWeight: '800' as const, letterSpacing: -1 },
  numberLarge: { fontSize: 48, fontWeight: '800' as const, letterSpacing: -2 },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  round: 9999,
};

export const Shadow = {
  small: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  medium: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
};

export const CategoryColors: Record<string, string> = {
  housing: '#6C63FF',
  utilities: '#43D9AD',
  groceries: '#4CAF50',
  transport: '#FFB347',
  entertainment: '#FF6584',
  savings: '#FFD700',
  emergency: '#FF5252',
  health: '#E91E8C',
  clothing: '#9C27B0',
  dining: '#FF9800',
  personal: '#00BCD4',
  debt: '#F44336',
  other: '#607D8B',
};

export const CategoryEmojis: Record<string, string> = {
  housing: '🏠',
  utilities: '💡',
  groceries: '🛒',
  transport: '🚗',
  entertainment: '🎬',
  savings: '💰',
  emergency: '🚨',
  health: '❤️',
  clothing: '👕',
  dining: '🍕',
  personal: '✨',
  debt: '💳',
  other: '📦',
};

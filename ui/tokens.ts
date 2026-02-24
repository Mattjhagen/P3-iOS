/**
 * Design tokens for P3 native-feel UI.
 * Use for consistent colors, spacing, radii, and typography.
 * Tailwind-friendly strings provided for gradual migration.
 */

export const colors = {
  background: '#050505',
  surface: '#0a0a0a',
  surfaceElevated: 'rgba(24, 24, 27, 0.6)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderMuted: 'rgb(39, 39, 42)',
  text: '#ffffff',
  textMuted: 'rgb(161, 161, 170)',
  textSubtle: 'rgb(113, 113, 122)',
  brand: '#00e599',
  brandMuted: 'rgba(0, 229, 153, 0.2)',
  danger: 'rgb(239, 68, 68)',
  dangerMuted: 'rgba(239, 68, 68, 0.2)',
} as const;

/** Tailwind class equivalents for colors */
export const colorClasses = {
  background: 'bg-[#050505]',
  surface: 'bg-[#0a0a0a]',
  text: 'text-white',
  textMuted: 'text-zinc-400',
  textSubtle: 'text-zinc-500',
  border: 'border-white/[0.08]',
  borderMuted: 'border-zinc-800',
  brand: 'text-[#00e599]',
  brandBg: 'bg-[#00e599]',
  brandMuted: 'bg-[#00e599]/20',
} as const;

export const spacing = {
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
  40: 40,
  48: 48,
} as const;

/** Tailwind spacing classes (p-*, gap-*, etc.) */
export const spacingClasses = {
  4: 'p-1',
  8: 'p-2',
  12: 'p-3',
  16: 'p-4',
  20: 'p-5',
  24: 'p-6',
  32: 'p-8',
  40: 'p-10',
} as const;

export const radii = {
  12: 12,
  16: 16,
  20: 20,
  24: 24,
} as const;

/** Tailwind radius classes */
export const radiusClasses = {
  12: 'rounded-xl',
  16: 'rounded-2xl',
  20: 'rounded-2xl',
  24: 'rounded-3xl',
} as const;

export const typography = {
  xs: { size: 12, weight: 400 },
  sm: { size: 14, weight: 400 },
  base: { size: 16, weight: 400 },
  lg: { size: 18, weight: 500 },
  xl: { size: 20, weight: 600 },
  '2xl': { size: 24, weight: 700 },
} as const;

/** Min touch target (iOS HIG) */
export const minTouchTargetPx = 44;

/** Safe area CSS custom properties (use in style or className) */
export const safeAreaStyle = {
  paddingTop: 'env(safe-area-inset-top)',
  paddingBottom: 'env(safe-area-inset-bottom)',
  paddingLeft: 'env(safe-area-inset-left)',
  paddingRight: 'env(safe-area-inset-right)',
} as const;

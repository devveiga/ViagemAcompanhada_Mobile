import { Platform } from 'react-native'

export const Colors = {
  light: {
    text: '#0f172a',
    textSecondary: '#64748b',
    background: '#f8fafc',
    backgroundElement: '#f0f0f3',
    backgroundSelected: '#e0e1e6',
    card: '#ffffff',
    border: '#e2e8f0',
    primary: '#2563eb',
    primaryForeground: '#ffffff',
    muted: '#f1f5f9',
    mutedForeground: '#64748b',
    destructive: '#dc2626',
    success: '#16a34a',
  },
  dark: {
    text: '#f8fafc',
    textSecondary: '#94a3b8',
    background: '#0b1220',
    backgroundElement: '#161b22',
    backgroundSelected: '#1f2733',
    card: '#111826',
    border: '#1f2937',
    primary: '#3b82f6',
    primaryForeground: '#ffffff',
    muted: '#1a2230',
    mutedForeground: '#94a3b8',
    destructive: '#f87171',
    success: '#4ade80',
  },
} as const

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui',
    serif: 'serif',
    rounded: 'system-ui',
    mono: 'monospace',
  },
})

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const

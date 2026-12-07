import { type ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
type Size = 'default' | 'sm' | 'icon'

interface ButtonProps extends Omit<PressableProps, 'style'> {
  children?: ReactNode
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
  fullWidth?: boolean
}

export function Button({
  children, variant = 'primary', size = 'default', loading, icon, disabled, fullWidth, ...rest
}: ButtonProps) {
  const theme = useTheme()
  const isDisabled = disabled || loading

  const bg: Record<Variant, string> = {
    primary: theme.primary,
    secondary: theme.muted,
    outline: 'transparent',
    ghost: 'transparent',
    destructive: theme.destructive,
  }
  const fg: Record<Variant, string> = {
    primary: theme.primaryForeground,
    secondary: theme.text,
    outline: theme.text,
    ghost: theme.text,
    destructive: '#ffffff',
  }

  return (
    <Pressable
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'default' && styles.sizeDefault,
        size === 'sm' && styles.sizeSm,
        size === 'icon' && styles.sizeIcon,
        fullWidth && styles.fullWidth,
        { backgroundColor: bg[variant] },
        variant === 'outline' && { borderWidth: 1, borderColor: theme.border },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} size="small" />
      ) : (
        <>
          {icon}
          {children && (
            <ThemedText style={{ color: fg[variant], fontWeight: '600', fontSize: size === 'sm' ? 13 : 15 }}>
              {children}
            </ThemedText>
          )}
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.md,
    alignSelf: 'flex-start',
  },
  sizeDefault: { paddingVertical: 12, paddingHorizontal: 18 },
  sizeSm: { paddingVertical: 8, paddingHorizontal: 12 },
  sizeIcon: { padding: 10, width: 40, height: 40 },
  fullWidth: { alignSelf: 'stretch' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
})

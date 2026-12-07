import { type ReactNode } from 'react'
import { StyleSheet, View, type ViewProps } from 'react-native'

import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

interface CardProps extends ViewProps {
  children: ReactNode
}

export function Card({ children, style, ...rest }: CardProps) {
  const theme = useTheme()
  return (
    <View
      style={[styles.base, { backgroundColor: theme.card, borderColor: theme.border }, style]}
      {...rest}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
})

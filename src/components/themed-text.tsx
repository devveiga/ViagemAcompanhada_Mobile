import { StyleSheet, Text, type TextProps } from 'react-native'

import type { ThemeColor } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'muted'
  themeColor?: ThemeColor
}

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme()

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && [styles.link, { color: theme.primary }],
        type === 'muted' && [styles.small, { color: theme.mutedForeground }],
        style,
      ]}
      {...rest}
    />
  )
}

const styles = StyleSheet.create({
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  smallBold: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  default: {
    fontSize: 15,
    lineHeight: 21,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 24,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
})

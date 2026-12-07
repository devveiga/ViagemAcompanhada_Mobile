import { StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

interface BadgeProps {
  label: string
  color?: string
  variant?: 'solid' | 'outline'
}

export function Badge({ label, color, variant = 'solid' }: BadgeProps) {
  const theme = useTheme()
  const tint = color ?? theme.primary

  return (
    <View
      style={[
        styles.base,
        variant === 'solid' ? { backgroundColor: tint } : { borderWidth: 1, borderColor: tint },
      ]}
    >
      <ThemedText
        type="small"
        style={{ color: variant === 'solid' ? '#ffffff' : tint, fontWeight: '600' }}
      >
        {label}
      </ThemedText>
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
})

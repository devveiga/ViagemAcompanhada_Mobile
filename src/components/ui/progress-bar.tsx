import { StyleSheet, View } from 'react-native'

import { Radius } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const theme = useTheme()
  const pct = Math.min(Math.max(value, 0), 100)

  return (
    <View style={[styles.track, { backgroundColor: theme.muted }]}>
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color ?? theme.primary }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
})

import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import { dayColor } from '@/lib/route-layers'

interface DayChipsProps {
  days: number[]
  value: number | null
  onChange: (day: number | null) => void
  /** Rótulo do chip "todos os dias"; omitido = sem esse chip. */
  allLabel?: string
}

/** Seletor horizontal de dia, flutuando sobre o mapa. */
export function DayChips({ days, value, onChange, allLabel }: DayChipsProps) {
  const theme = useTheme()
  const options: { day: number | null; label: string }[] = [
    ...(allLabel ? [{ day: null, label: allLabel }] : []),
    ...days.map(d => ({ day: d, label: `Dia ${d}` })),
  ]

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map(opt => {
        const active = opt.day === value
        return (
          <Pressable
            key={String(opt.day)}
            onPress={() => onChange(opt.day)}
            style={[
              styles.chip,
              { backgroundColor: active ? theme.primary : theme.card, borderColor: active ? theme.primary : theme.border },
            ]}
          >
            {opt.day !== null && <View style={[styles.dot, { backgroundColor: active ? '#fff' : dayColor(opt.day) }]} />}
            <ThemedText type="small" style={{ fontWeight: '600', color: active ? '#fff' : theme.text }}>{opt.label}</ThemedText>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
})

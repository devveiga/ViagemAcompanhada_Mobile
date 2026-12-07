import { Pressable, StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

interface ChipOption<T extends string> {
  value: T
  label: string
}

interface ChipSelectProps<T extends string> {
  options: ChipOption<T>[]
  value: T[]
  onChange: (value: T[]) => void
}

/** Grupo de chips com múltipla seleção (ex.: interesses da viagem). */
export function ChipMultiSelect<T extends string>({ options, value, onChange }: ChipSelectProps<T>) {
  const theme = useTheme()

  function toggle(v: T) {
    onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v])
  }

  return (
    <View style={styles.wrap}>
      {options.map(opt => {
        const active = value.includes(opt.value)
        return (
          <Pressable
            key={opt.value}
            onPress={() => toggle(opt.value)}
            style={[
              styles.chip,
              { borderColor: active ? theme.primary : theme.border, backgroundColor: active ? theme.primary : 'transparent' },
            ]}
          >
            <ThemedText type="small" style={{ color: active ? '#ffffff' : theme.text, fontWeight: '600' }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        )
      })}
    </View>
  )
}

interface ChipSingleSelectProps<T extends string> {
  options: ChipOption<T>[]
  value: T | undefined
  onChange: (value: T) => void
}

/** Grupo de chips com seleção única (ex.: transporte, acomodação, status). */
export function ChipSingleSelect<T extends string>({ options, value, onChange }: ChipSingleSelectProps<T>) {
  const theme = useTheme()

  return (
    <View style={styles.wrap}>
      {options.map(opt => {
        const active = value === opt.value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.chip,
              { borderColor: active ? theme.primary : theme.border, backgroundColor: active ? theme.primary : 'transparent' },
            ]}
          >
            <ThemedText type="small" style={{ color: active ? '#ffffff' : theme.text, fontWeight: '600' }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
})

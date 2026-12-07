import RNDateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseIsoDate(value: string): Date {
  if (!value) return new Date()
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

interface DateFieldProps {
  label?: string
  value: string
  placeholder?: string
  onChange: (isoDate: string) => void
  minimumDate?: Date
  error?: string
}

export function DateField({ label, value, placeholder = 'Selecionar data', onChange, minimumDate, error }: DateFieldProps) {
  const theme = useTheme()
  const [showIOSPicker, setShowIOSPicker] = useState(false)
  const dateValue = parseIsoDate(value)

  function open() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: dateValue,
        mode: 'date',
        minimumDate,
        onValueChange: (_event, date) => onChange(toIsoDate(date)),
      })
    } else {
      setShowIOSPicker(true)
    }
  }

  return (
    <View style={styles.wrapper}>
      {label && <ThemedText type="smallBold">{label}</ThemedText>}
      <Pressable
        onPress={open}
        style={[styles.input, { borderColor: error ? theme.destructive : theme.border, backgroundColor: theme.card }]}
      >
        <ThemedText style={!value ? { color: theme.mutedForeground } : undefined}>
          {value ? dateValue.toLocaleDateString('pt-BR') : placeholder}
        </ThemedText>
      </Pressable>
      {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}

      {Platform.OS === 'ios' && showIOSPicker && (
        <RNDateTimePicker
          value={dateValue}
          mode="date"
          display="inline"
          minimumDate={minimumDate}
          onValueChange={(_event, date) => {
            onChange(toIsoDate(date))
            setShowIOSPicker(false)
          }}
          onDismiss={() => setShowIOSPicker(false)}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.one },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
})

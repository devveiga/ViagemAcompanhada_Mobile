import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

interface FieldProps extends TextInputProps {
  label?: string
  error?: string
}

export function Field({ label, error, style, ...rest }: FieldProps) {
  const theme = useTheme()

  return (
    <View style={styles.wrapper}>
      {label && <ThemedText type="smallBold">{label}</ThemedText>}
      <TextInput
        placeholderTextColor={theme.mutedForeground}
        style={[
          styles.input,
          { borderColor: error ? theme.destructive : theme.border, color: theme.text, backgroundColor: theme.card },
          style,
        ]}
        {...rest}
      />
      {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.one },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
})

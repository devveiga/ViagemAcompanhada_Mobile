import { type ReactNode } from 'react'
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

interface ScreenProps extends ScrollViewProps {
  children: ReactNode
  scroll?: boolean
  padded?: boolean
  onRefresh?: () => void
  refreshing?: boolean
}

export function Screen({ children, scroll = true, padded = true, onRefresh, refreshing, style, ...rest }: ScreenProps) {
  const theme = useTheme()

  if (!scroll) {
    return (
      <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={[padded && styles.padded, styles.flex]}>{children}</View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[padded && styles.padded, style]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          ) : undefined
        }
        {...rest}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  padded: { padding: Spacing.three, gap: Spacing.three },
})

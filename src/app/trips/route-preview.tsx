import { Stack, router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { RouteExplorer } from '@/components/map/route-explorer'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { useRoutePlan } from '@/hooks/use-route-plan'
import { useTheme } from '@/hooks/use-theme'
import { getRouteDraft } from '@/lib/route-draft'

/** Prévia no mapa de um roteiro gerado pela IA, antes de ele ser escolhido. */
export default function RoutePreviewScreen() {
  const theme = useTheme()
  const [draft] = useState(getRouteDraft)
  const state = useRoutePlan(draft?.input ?? null)

  if (!draft) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.background }]}>
        <ThemedText type="muted">Nenhum roteiro selecionado.</ThemedText>
        <Button variant="outline" onPress={() => router.back()}>Voltar</Button>
      </View>
    )
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: draft.title }} />
      <RouteExplorer
        plan={state.plan}
        loading={state.loading}
        progress={state.progress}
        error={state.error}
        footer={
          <Button variant="secondary" fullWidth onPress={() => router.back()}>
            Voltar aos roteiros
          </Button>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
})

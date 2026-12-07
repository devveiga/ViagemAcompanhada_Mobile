import { useMemo, useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ThemedText } from '@/components/themed-text'
import { ProgressBar } from '@/components/ui/progress-bar'
import { Radius, Spacing } from '@/constants/theme'
import type { RoutePlan } from '@/hooks/use-route-plan'
import { useTheme } from '@/hooks/use-theme'
import { formatDistance, pathLengthMeters } from '@/lib/geo'
import { buildRouteLayers, dayColor } from '@/lib/route-layers'

import { DayChips } from './day-chips'
import { RouteMap } from './route-map'

interface RouteExplorerProps {
  plan: RoutePlan | null
  loading: boolean
  progress: { done: number; total: number }
  error: string | null
  doneIds?: Set<string>
  /** Conteúdo fixo no rodapé do painel (ex.: botão "Iniciar percurso"). */
  footer?: ReactNode
}

/**
 * Prévia do roteiro no mapa: visão geral (origem → destino + todos os dias)
 * ou dia a dia, com a lista de paradas e as distâncias aproximadas.
 */
export function RouteExplorer({ plan, loading, progress, error, doneIds, footer }: RouteExplorerProps) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [day, setDay] = useState<number | null>(null)

  const layers = useMemo(
    () => (plan ? buildRouteLayers(plan, { day, showTravel: true, doneIds }) : { markers: [], paths: [] }),
    [plan, day, doneIds]
  )

  const stats = useMemo(() => {
    if (!plan) return null
    const days = day === null ? plan.days : [day]
    const tour = days.reduce((sum, d) => sum + pathLengthMeters(plan.dayPaths[d] ?? []), 0)
    const stops = plan.stops.filter(s => day === null || s.day === day)
    return {
      tour,
      travel: plan.travelPath ? pathLengthMeters(plan.travelPath.coords) : null,
      stops,
    }
  }, [plan, day])

  const unresolved = plan?.unresolved.filter(s => day === null || s.day === day) ?? []

  return (
    <View style={styles.flex}>
      <RouteMap style={styles.flex} markers={layers.markers} paths={layers.paths} fitKey={`${plan ? 'p' : '-'}:${day}`} />

      {plan && plan.days.length > 0 && (
        <View style={styles.chips}>
          <DayChips days={plan.days} value={day} onChange={setDay} allLabel="Visão geral" />
        </View>
      )}

      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border, paddingBottom: insets.bottom + Spacing.three }]}>
        {loading ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Localizando as paradas no mapa…</ThemedText>
            <ProgressBar value={progress.total ? (progress.done / progress.total) * 100 : 0} />
            <ThemedText type="small" themeColor="mutedForeground">
              {progress.done} de {progress.total} locais
            </ThemedText>
          </View>
        ) : error ? (
          <ThemedText type="small" themeColor="destructive">{error}</ThemedText>
        ) : stats ? (
          <>
            <View style={styles.statsRow}>
              <Stat label="Paradas" value={String(stats.stops.length)} />
              <Stat label={day === null ? 'Passeios' : `Dia ${day}`} value={formatDistance(stats.tour)} />
              {day === null && stats.travel != null && <Stat label="Até o destino" value={formatDistance(stats.travel)} />}
            </View>

            <ScrollView style={styles.list} nestedScrollEnabled>
              {stats.stops.map(stop => (
                <View key={stop.id} style={styles.stopRow}>
                  <View style={[styles.stopPin, { backgroundColor: dayColor(stop.day) }, doneIds?.has(stop.id) && { opacity: 0.45 }]}>
                    <ThemedText style={styles.stopPinText}>{stop.seq}</ThemedText>
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="small" style={{ fontWeight: '600' }} numberOfLines={1}>{stop.title}</ThemedText>
                    <ThemedText type="small" themeColor="mutedForeground" numberOfLines={1}>
                      {[day === null ? `Dia ${stop.day}` : null, stop.time?.slice(0, 5), stop.location].filter(Boolean).join(' · ')}
                    </ThemedText>
                  </View>
                </View>
              ))}
              {unresolved.length > 0 && (
                <ThemedText type="small" themeColor="mutedForeground" style={{ marginTop: Spacing.two }}>
                  {unresolved.length} {unresolved.length === 1 ? 'local não foi encontrado' : 'locais não foram encontrados'} no mapa:{' '}
                  {unresolved.map(s => s.title).join(', ')}
                </ThemedText>
              )}
            </ScrollView>
            <ThemedText type="small" themeColor="mutedForeground">Distâncias aproximadas, por ruas e estradas.</ThemedText>
          </>
        ) : null}

        {footer}
      </View>
    </View>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>{value}</ThemedText>
      <ThemedText type="small" themeColor="mutedForeground">{label}</ThemedText>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { position: 'absolute', top: 0, left: 0, right: 0 },
  panel: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: 1,
    marginTop: -Radius.lg,
  },
  statsRow: { flexDirection: 'row', gap: Spacing.three },
  list: { maxHeight: 190 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 6 },
  stopPin: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stopPinText: { color: '#fff', fontSize: 12, fontWeight: '700', lineHeight: 16 },
})

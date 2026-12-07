import { Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DayChips } from '@/components/map/day-chips'
import { RouteExplorer } from '@/components/map/route-explorer'
import { RouteMap, type RouteMapHandle } from '@/components/map/route-map'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { ProgressBar } from '@/components/ui/progress-bar'
import { Radius, Spacing } from '@/constants/theme'
import { useLiveLocation } from '@/hooks/use-live-location'
import { useRoutePlan, type RoutePlan, type RoutePlanInput } from '@/hooks/use-route-plan'
import { useTheme } from '@/hooks/use-theme'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { buildRouteLayers, dayColor } from '@/lib/route-layers'
import { supabase } from '@/lib/supabase'
import type { ItineraryItem, Trip } from '@/types'

/** Raio (m) em que consideramos que o usuário chegou à parada. */
const ARRIVAL_RADIUS_M = 60
/** Velocidade média a pé para estimar o tempo até a próxima parada. */
const WALKING_SPEED_MS = 1.3

export default function TripRouteScreen() {
  const { id, start } = useLocalSearchParams<{ id: string; start?: string }>()
  const theme = useTheme()

  const [trip, setTrip] = useState<Trip | null>(null)
  const [items, setItems] = useState<ItineraryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tracking, setTracking] = useState(start === '1')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      supabase.from('trips').select('*').eq('id', id).single(),
      supabase.from('itinerary_items').select('*').eq('trip_id', id).order('day_number').order('order_index'),
    ]).then(([{ data: t }, { data: i }]) => {
      if (cancelled) return
      setTrip((t as Trip) ?? null)
      setItems((i as ItineraryItem[]) ?? [])
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  // Só recalcula o plano (geocodificação + rotas) se as paradas mudarem,
  // não quando uma delas é marcada como concluída.
  const planKey = trip ? `trip:${trip.id}:${trip.destination}:${items.map(i => `${i.id}|${i.address}|${i.location}`).join(';')}` : null
  const input = useMemo<RoutePlanInput | null>(
    () =>
      trip
        ? {
            key: planKey!,
            origin: trip.origin,
            destination: trip.destination,
            transportType: trip.transport_type,
            stops: items.map(i => ({
              id: i.id,
              day: i.day_number,
              order: i.order_index,
              title: i.title,
              time: i.time,
              location: i.location,
              address: i.address,
              type: i.type,
              done: i.is_completed,
            })),
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planKey]
  )
  const state = useRoutePlan(input)
  const doneIds = useMemo(() => new Set(items.filter(i => i.is_completed).map(i => i.id)), [items])

  async function setCompleted(itemId: string, done: boolean) {
    setItems(prev => prev.map(i => (i.id === itemId ? { ...i, is_completed: done } : i)))
    const { error } = await supabase.from('itinerary_items').update({ is_completed: done }).eq('id', itemId)
    if (error) {
      setItems(prev => prev.map(i => (i.id === itemId ? { ...i, is_completed: !done } : i)))
      Alert.alert('Erro', 'Não foi possível atualizar a parada.')
    }
  }

  async function startTracking() {
    setTracking(true)
    if (trip && (trip.status === 'planejada' || trip.status === 'rascunho')) {
      const { error } = await supabase.from('trips').update({ status: 'em_andamento' }).eq('id', trip.id)
      if (!error) setTrip({ ...trip, status: 'em_andamento' })
    }
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.primary} />
      </View>
    )
  }

  if (!trip) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ThemedText type="muted">Viagem não encontrada.</ThemedText>
      </View>
    )
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: tracking ? 'Percurso' : 'Rota da viagem' }} />
      {tracking && state.plan && state.plan.stops.length > 0 ? (
        <TrackingView
          plan={state.plan}
          doneIds={doneIds}
          onComplete={stopId => setCompleted(stopId, true)}
          onStop={() => setTracking(false)}
        />
      ) : (
        <RouteExplorer
          plan={state.plan}
          loading={state.loading}
          progress={state.progress}
          error={state.error}
          doneIds={doneIds}
          footer={
            <Button
              fullWidth
              disabled={!state.plan || state.plan.stops.length === 0}
              loading={tracking && state.loading}
              icon={<Icon name="navigate" color={theme.primaryForeground} size={18} />}
              onPress={startTracking}
            >
              Iniciar percurso
            </Button>
          }
        />
      )}
    </View>
  )
}

interface TrackingViewProps {
  plan: RoutePlan
  doneIds: Set<string>
  onComplete: (stopId: string) => void
  onStop: () => void
}

/** Percurso em andamento: localização em tempo real + próxima parada do dia. */
function TrackingView({ plan, doneIds, onComplete, onStop }: TrackingViewProps) {
  const { stops, days } = plan
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const mapRef = useRef<RouteMapHandle>(null)
  const [follow, setFollow] = useState(true)
  const [dayOverride, setDayOverride] = useState<number | null>(null)
  const [arrived, setArrived] = useState<string | null>(null)
  const announced = useRef(new Set<string>())

  // Dia padrão: o primeiro que ainda tem parada pendente.
  const defaultDay = days.find(d => stops.some(s => s.day === d && !doneIds.has(s.id))) ?? days[days.length - 1]
  const day = dayOverride ?? defaultDay
  const dayStops = stops.filter(s => s.day === day)
  const next = dayStops.find(s => !doneIds.has(s.id)) ?? null
  const doneCount = dayStops.filter(s => doneIds.has(s.id)).length

  // Chegada automática: a cada leitura do GPS, se estiver dentro do raio da
  // próxima parada, marca como visitada.
  const { position, permission, error } = useLiveLocation(true, pos => {
    if (!next || announced.current.has(next.id)) return
    if (distanceMeters(pos, next.coords) <= ARRIVAL_RADIUS_M + Math.min(pos.accuracy ?? 0, 40)) {
      announced.current.add(next.id)
      setArrived(next.title)
      onComplete(next.id)
    }
  })
  const distance = position && next ? distanceMeters(position, next.coords) : null

  useEffect(() => {
    if (!arrived) return
    const t = setTimeout(() => setArrived(null), 5000)
    return () => clearTimeout(t)
  }, [arrived])

  const layers = useMemo(() => buildRouteLayers(plan, { day, doneIds, nextId: next?.id }), [plan, day, doneIds, next?.id])

  // Ponto do usuário + linha tracejada até a próxima parada (camada separada,
  // para não redesenhar a rota inteira a cada leitura do GPS).
  const user = useMemo(
    () =>
      position
        ? {
            lat: position.latitude,
            lng: position.longitude,
            accuracy: position.accuracy,
            target: next ? ([next.coords.latitude, next.coords.longitude] as [number, number]) : null,
          }
        : null,
    [position, next]
  )

  const nextDay = days.find(d => d > day)

  return (
    <View style={styles.flex}>
      <View style={styles.flex}>
        <RouteMap
          ref={mapRef}
          style={styles.flex}
          markers={layers.markers}
          paths={layers.paths}
          fitKey={`track:${day}`}
          user={user}
          followUser={follow}
          onUserPan={() => setFollow(false)}
        />
        <View style={styles.chips}>
          <DayChips days={days} value={day} onChange={d => d !== null && setDayOverride(d)} />
        </View>
        {arrived && (
          <View style={[styles.toast, { backgroundColor: theme.success }]}>
            <Icon name="check" color="#fff" size={18} active />
            <ThemedText style={styles.toastText} numberOfLines={2}>Você chegou: {arrived}</ThemedText>
          </View>
        )}
        <View style={styles.fabs}>
          <Fab icon="map" onPress={() => { setFollow(false); mapRef.current?.fit() }} />
          <Fab icon="locate" active={follow} onPress={() => { setFollow(true); mapRef.current?.locate() }} />
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border, paddingBottom: insets.bottom + Spacing.three }]}>
        {permission === 'denied' ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Permissão de localização negada</ThemedText>
            <ThemedText type="small" themeColor="mutedForeground">
              Para acompanhar o percurso em tempo real, permita o acesso à localização nas configurações do aparelho.
            </ThemedText>
            <Button variant="outline" onPress={() => Linking.openSettings()}>Abrir configurações</Button>
          </View>
        ) : next ? (
          <View style={{ gap: Spacing.two }}>
            <View style={styles.nextRow}>
              <View style={[styles.nextPin, { backgroundColor: dayColor(day) }]}>
                <ThemedText style={styles.nextPinText}>{next.seq}</ThemedText>
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText type="small" themeColor="mutedForeground">Próxima parada · Dia {day}</ThemedText>
                <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={2}>{next.title}</ThemedText>
                {next.location && <ThemedText type="small" themeColor="mutedForeground" numberOfLines={1}>{next.location}</ThemedText>}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {distance != null ? (
                  <>
                    <ThemedText type="smallBold" style={{ fontSize: 16, color: theme.primary }}>{formatDistance(distance)}</ThemedText>
                    <ThemedText type="small" themeColor="mutedForeground">
                      ~{Math.max(1, Math.round(distance / WALKING_SPEED_MS / 60))} min a pé
                    </ThemedText>
                  </>
                ) : (
                  <ThemedText type="small" themeColor="mutedForeground">{error ?? 'Obtendo GPS…'}</ThemedText>
                )}
              </View>
            </View>
            <ProgressBar value={dayStops.length ? (doneCount / dayStops.length) * 100 : 0} />
            <ThemedText type="small" themeColor="mutedForeground">{doneCount} de {dayStops.length} paradas do dia concluídas</ThemedText>
          </View>
        ) : (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Dia {day} concluído! 🎉</ThemedText>
            {nextDay != null && (
              <Button variant="outline" onPress={() => setDayOverride(nextDay)}>Ir para o dia {nextDay}</Button>
            )}
          </View>
        )}

        <View style={styles.actions}>
          {next && (
            <View style={{ flex: 1 }}>
              <Button
                fullWidth
                icon={<Icon name="check" color={theme.primaryForeground} size={18} />}
                onPress={() => {
                  announced.current.add(next.id)
                  onComplete(next.id)
                }}
              >
                Cheguei
              </Button>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button fullWidth variant="secondary" icon={<Icon name="stop" color={theme.text} size={18} />} onPress={onStop}>
              Encerrar
            </Button>
          </View>
        </View>
      </View>
    </View>
  )
}

function Fab({ icon, active, onPress }: { icon: 'map' | 'locate'; active?: boolean; onPress: () => void }) {
  const theme = useTheme()
  return (
    <Pressable onPress={onPress} style={[styles.fab, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Icon name={icon} color={active ? theme.primary : theme.text} size={22} active={active} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chips: { position: 'absolute', top: 0, left: 0, right: 0 },
  fabs: { position: 'absolute', right: Spacing.three, bottom: Spacing.three + Radius.lg, gap: Spacing.two },
  fab: {
    width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  toast: {
    position: 'absolute', top: 56, left: Spacing.three, right: Spacing.three, flexDirection: 'row', alignItems: 'center',
    gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.md, elevation: 4,
  },
  toastText: { color: '#fff', fontWeight: '600', flex: 1 },
  panel: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: 1,
    marginTop: -Radius.lg,
  },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  nextPin: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nextPinText: { color: '#fff', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: Spacing.two },
})

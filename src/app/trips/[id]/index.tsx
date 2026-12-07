import { Link, Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { ChipSingleSelect } from '@/components/ui/chip-select'
import { ProgressBar } from '@/components/ui/progress-bar'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { ChatAssistant } from '@/components/chat/chat-assistant'
import { ExpenseTracker } from '@/components/trips/expense-tracker'
import { ItineraryTimeline } from '@/components/trips/itinerary-timeline'
import { PhotoGallery } from '@/components/trips/photo-gallery'
import { STATUS_OPTIONS } from '@/constants/options'
import { Spacing } from '@/constants/theme'
import { formatCurrency, formatDate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'
import type { Expense, ItineraryItem, Trip, TripPhoto, TripStatus } from '@/types'

type TabKey = 'roteiro' | 'gastos' | 'fotos' | 'assistente'
const TABS: { key: TabKey; label: string }[] = [
  { key: 'roteiro', label: 'Roteiro' },
  { key: 'gastos', label: 'Gastos' },
  { key: 'fotos', label: 'Fotos' },
  { key: 'assistente', label: 'Assistente IA' },
]

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const theme = useTheme()
  const [trip, setTrip] = useState<Trip | null>(null)
  const [items, setItems] = useState<ItineraryItem[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [photos, setPhotos] = useState<TripPhoto[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabKey>('roteiro')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  async function load() {
    setLoading(true)
    const [{ data: t }, { data: i }, { data: e }, { data: p }] = await Promise.all([
      supabase.from('trips').select('*').eq('id', id).single(),
      supabase.from('itinerary_items').select('*').eq('trip_id', id).order('day_number').order('order_index'),
      supabase.from('expenses').select('*').eq('trip_id', id).order('date'),
      supabase.from('trip_photos').select('*').eq('trip_id', id).order('created_at'),
    ])
    setTrip((t as Trip) ?? null)
    setItems((i as ItineraryItem[]) ?? [])
    setExpenses((e as Expense[]) ?? [])
    setPhotos((p as TripPhoto[]) ?? [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load() }, [id]))

  async function changeStatus(status: TripStatus) {
    if (!trip || status === trip.status) return
    setUpdatingStatus(true)
    const { error } = await supabase.from('trips').update({ status }).eq('id', trip.id)
    setUpdatingStatus(false)
    if (!error) setTrip({ ...trip, status })
  }

  if (loading && !trip) {
    return (
      <Screen scroll={false} style={styles.center}>
        <ActivityIndicator />
      </Screen>
    )
  }

  if (!trip) {
    return (
      <Screen>
        <ThemedText>Viagem não encontrada.</ThemedText>
      </Screen>
    )
  }

  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const budget = trip.budget != null ? Number(trip.budget) : null

  return (
    <Screen>
      <Stack.Screen options={{ title: trip.title }} />

      <View>
        <ThemedText type="title" style={{ fontSize: 22 }}>{trip.title}</ThemedText>
        <ThemedText type="small" themeColor="mutedForeground">
          📍 {trip.origin ? `${trip.origin} → ` : ''}{trip.destination}
        </ThemedText>
        {trip.start_date && (
          <ThemedText type="small" themeColor="mutedForeground">
            📅 {formatDate(trip.start_date)}{trip.end_date ? ` → ${formatDate(trip.end_date)}` : ''}
          </ThemedText>
        )}
      </View>

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Status</ThemedText>
        <ChipSingleSelect options={STATUS_OPTIONS} value={trip.status} onChange={changeStatus} />
        {updatingStatus && <ActivityIndicator size="small" />}
      </View>

      {items.length > 0 && (
        <View style={styles.routeRow}>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              icon={<Icon name="navigate" color={theme.primaryForeground} size={18} />}
              onPress={() => router.push({ pathname: '/trips/[id]/route', params: { id: trip.id, start: '1' } })}
            >
              Iniciar percurso
            </Button>
          </View>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              variant="outline"
              icon={<Icon name="map" color={theme.text} size={18} />}
              onPress={() => router.push({ pathname: '/trips/[id]/route', params: { id: trip.id } })}
            >
              Ver rota
            </Button>
          </View>
        </View>
      )}

      <Link href={`/trips/${trip.id}/edit`} asChild>
        <Button variant="outline">✏️ Editar viagem</Button>
      </Link>

      {budget != null && (
        <View style={styles.budgetBox}>
          <View style={styles.budgetRow}>
            <ThemedText type="small" themeColor="mutedForeground">Gasto até agora</ThemedText>
            <ThemedText type="smallBold">{formatCurrency(totalSpent)} / {formatCurrency(budget)}</ThemedText>
          </View>
          <ProgressBar value={(totalSpent / budget) * 100} color={totalSpent > budget ? '#dc2626' : undefined} />
          {totalSpent > budget && (
            <ThemedText type="small" themeColor="destructive">
              Acima do orçamento em {formatCurrency(totalSpent - budget)}
            </ThemedText>
          )}
        </View>
      )}

      <View style={styles.tabsRow}>
        {TABS.map(t => (
          <Button key={t.key} size="sm" variant={tab === t.key ? 'primary' : 'secondary'} onPress={() => setTab(t.key)}>
            {t.label}
          </Button>
        ))}
      </View>

      <View style={{ minHeight: 300 }}>
        {tab === 'roteiro' && <ItineraryTimeline items={items} onItemsChange={setItems} />}
        {tab === 'gastos' && (
          <ExpenseTracker tripId={trip.id} expenses={expenses} budget={budget} itineraryItems={items} />
        )}
        {tab === 'fotos' && <PhotoGallery tripId={trip.id} photos={photos} />}
        {tab === 'assistente' && <ChatAssistant tripId={trip.id} />}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  budgetBox: { gap: Spacing.two, padding: Spacing.three, borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between' },
  routeRow: { flexDirection: 'row', gap: Spacing.two },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
})

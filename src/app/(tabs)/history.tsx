import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'

import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { TripCard } from '@/components/trips/trip-card'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/auth-context'
import type { Trip } from '@/types'

export default function HistoryScreen() {
  const { session } = useAuth()
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    if (!session) return
    setLoading(true)
    const { data } = await supabase
      .from('trips')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
    setTrips((data as Trip[]) ?? [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load() }, [session]))

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <ThemedText type="title" style={{ fontSize: 24 }}>Histórico de viagens</ThemedText>
      <ThemedText type="muted">Todas as suas viagens, do rascunho ao concluído</ThemedText>

      {trips.length === 0 ? (
        <Card>
          <ThemedText themeColor="mutedForeground">Você ainda não criou nenhuma viagem.</ThemedText>
        </Card>
      ) : (
        trips.map(trip => <TripCard key={trip.id} trip={trip} />)
      )}
    </Screen>
  )
}

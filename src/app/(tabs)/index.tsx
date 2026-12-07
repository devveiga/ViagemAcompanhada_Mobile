import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { TripCard } from '@/components/trips/trip-card'
import { Spacing } from '@/constants/theme'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/auth-context'
import type { Trip } from '@/types'

export default function DashboardScreen() {
  const { session, profile } = useAuth()
  const [trips, setTrips] = useState<Trip[]>([])
  const [stats, setStats] = useState({ total: 0, concluded: 0, ongoing: 0 })
  const [loading, setLoading] = useState(true)

  async function load() {
    if (!session) return
    const [{ data: recentTrips }, { data: allStatus }] = await Promise.all([
      supabase.from('trips').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(6),
      supabase.from('trips').select('status').eq('user_id', session.user.id),
    ])
    setTrips((recentTrips as Trip[]) ?? [])
    const list = allStatus ?? []
    setStats({
      total: list.length,
      concluded: list.filter(t => t.status === 'concluida').length,
      ongoing: list.filter(t => t.status === 'em_andamento').length,
    })
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load() }, [session]))

  const firstName = profile?.full_name?.split(' ')[0]

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <ThemedText type="title" style={{ fontSize: 24 }}>
        {firstName ? `Olá, ${firstName} 👋` : 'Dashboard'}
      </ThemedText>
      <ThemedText type="muted">Suas viagens em um só lugar</ThemedText>

      <Button onPress={() => router.push('/trips/new')} fullWidth>+ Nova viagem</Button>

      <View style={styles.statsRow}>
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Concluídas" value={stats.concluded} />
        <StatCard label="Em andamento" value={stats.ongoing} />
      </View>

      <ThemedText type="subtitle" style={{ fontSize: 17, marginTop: Spacing.two }}>Viagens recentes</ThemedText>

      {trips.length === 0 ? (
        <Card>
          <ThemedText themeColor="mutedForeground">Você ainda não criou nenhuma viagem.</ThemedText>
        </Card>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {trips.map(trip => <TripCard key={trip.id} trip={trip} />)}
        </View>
      )}
    </Screen>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card style={styles.statCard}>
      <ThemedText type="title" style={{ fontSize: 22 }}>{value}</ThemedText>
      <ThemedText type="small" themeColor="mutedForeground">{label}</ThemedText>
    </Card>
  )
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  statCard: { flex: 1, alignItems: 'center' },
})

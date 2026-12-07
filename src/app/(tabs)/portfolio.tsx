import { Image } from 'expo-image'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { Radius, Spacing } from '@/constants/theme'
import { formatDate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/auth-context'
import { useTheme } from '@/hooks/use-theme'
import type { Trip } from '@/types'

type PortfolioTrip = Trip & { trip_photos: { url: string }[] }

export default function PortfolioScreen() {
  const theme = useTheme()
  const { session } = useAuth()
  const [trips, setTrips] = useState<PortfolioTrip[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    if (!session) return
    setLoading(true)
    const { data } = await supabase
      .from('trips')
      .select('*, trip_photos(url)')
      .eq('user_id', session.user.id)
      .eq('status', 'concluida')
      .order('end_date', { ascending: false })
    setTrips((data as PortfolioTrip[]) ?? [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load() }, [session]))

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <ThemedText type="title" style={{ fontSize: 24 }}>Portfólio de viagens</ThemedText>
      <ThemedText type="muted">Suas aventuras concluídas em um álbum de memórias</ThemedText>

      {trips.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: Spacing.six }}>
          <ThemedText style={{ fontSize: 32 }}>📷</ThemedText>
          <ThemedText type="smallBold">Nenhuma viagem concluída ainda</ThemedText>
          <ThemedText type="small" themeColor="mutedForeground" style={{ textAlign: 'center' }}>
            Marque uma viagem como &ldquo;Concluída&rdquo; para vê-la aqui com suas fotos.
          </ThemedText>
        </Card>
      ) : (
        <View style={styles.grid}>
          {trips.map(trip => {
            const cover = trip.cover_image_url ?? trip.trip_photos?.[0]?.url
            const photoCount = trip.trip_photos?.length ?? 0
            return (
              <Pressable key={trip.id} onPress={() => router.push(`/trips/${trip.id}`)} style={styles.cell}>
                <Card style={{ padding: 0, overflow: 'hidden' }}>
                  <View style={[styles.cover, { backgroundColor: theme.muted }]}>
                    {cover ? (
                      <Image source={{ uri: cover }} style={styles.coverImg} contentFit="cover" />
                    ) : (
                      <ThemedText style={{ fontSize: 28 }}>📍</ThemedText>
                    )}
                    {photoCount > 0 && (
                      <View style={styles.photoCountBadge}>
                        <ThemedText type="small" style={{ color: '#fff' }}>📷 {photoCount}</ThemedText>
                      </View>
                    )}
                  </View>
                  <View style={{ padding: Spacing.two, gap: 2 }}>
                    <ThemedText type="smallBold" numberOfLines={1}>{trip.title}</ThemedText>
                    <ThemedText type="small" themeColor="mutedForeground" numberOfLines={1}>📍 {trip.destination}</ThemedText>
                    {trip.end_date && (
                      <ThemedText type="small" themeColor="mutedForeground">{formatDate(trip.end_date)}</ThemedText>
                    )}
                  </View>
                </Card>
              </Pressable>
            )
          })}
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cell: { width: '48%', marginBottom: Spacing.three },
  cover: { aspectRatio: 4 / 3, alignItems: 'center', justifyContent: 'center' },
  coverImg: { width: '100%', height: '100%' },
  photoCountBadge: {
    position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2,
  },
})

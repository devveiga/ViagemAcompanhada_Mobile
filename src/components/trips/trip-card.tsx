import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ThemedText } from '@/components/themed-text'
import { STATUS_LABEL } from '@/constants/options'
import { Radius, Spacing } from '@/constants/theme'
import { formatCurrency, formatDate } from '@/lib/format'
import { useTheme } from '@/hooks/use-theme'
import type { Trip } from '@/types'

const STATUS_COLOR: Record<Trip['status'], string> = {
  rascunho: '#6b7280',
  planejada: '#2563eb',
  em_andamento: '#16a34a',
  concluida: '#9333ea',
}

export function TripCard({ trip }: { trip: Trip }) {
  const theme = useTheme()

  return (
    <Pressable onPress={() => router.push(`/trips/${trip.id}`)}>
      <Card style={styles.row}>
        {trip.cover_image_url ? (
          <Image source={{ uri: trip.cover_image_url }} style={styles.thumb} contentFit="cover" />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder, { backgroundColor: theme.muted }]}>
            <ThemedText type="small">✈️</ThemedText>
          </View>
        )}
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.title}>
              {trip.title}
            </ThemedText>
            <Badge label={STATUS_LABEL[trip.status]} color={STATUS_COLOR[trip.status]} />
          </View>
          <ThemedText type="small" themeColor="mutedForeground" numberOfLines={1}>
            📍 {trip.destination}
          </ThemedText>
          <View style={styles.metaRow}>
            {trip.start_date && (
              <ThemedText type="small" themeColor="mutedForeground">
                {formatDate(trip.start_date)}
              </ThemedText>
            )}
            {trip.budget != null && (
              <ThemedText type="small" themeColor="mutedForeground">
                {formatCurrency(Number(trip.budget))}
              </ThemedText>
            )}
          </View>
        </View>
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  thumb: { width: 56, height: 56, borderRadius: Radius.md },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, justifyContent: 'space-between' },
  title: { flex: 1 },
  metaRow: { flexDirection: 'row', gap: Spacing.three },
})

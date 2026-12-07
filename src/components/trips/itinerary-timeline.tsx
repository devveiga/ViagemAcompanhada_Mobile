import { useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ThemedText } from '@/components/themed-text'
import { ITEM_TYPE_COLOR, ITEM_TYPE_LABEL } from '@/constants/options'
import { Radius, Spacing } from '@/constants/theme'
import { formatCurrency } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'
import type { AlternativeOption, ItineraryItem } from '@/types'

function ItemCard({ item, onToggle }: { item: ItineraryItem; onToggle: (id: string, done: boolean) => void }) {
  const theme = useTheme()
  const [showAlternatives, setShowAlternatives] = useState(false)
  const [selectedAlt, setSelectedAlt] = useState<AlternativeOption | null>(null)

  const display = selectedAlt
    ? { title: selectedAlt.title, description: selectedAlt.description, location: selectedAlt.location, cost: selectedAlt.estimated_cost }
    : { title: item.title, description: item.description, location: item.location, cost: item.estimated_cost }

  return (
    <Card style={[styles.item, item.is_completed && styles.itemDone]}>
      <View style={styles.itemRow}>
        <Pressable
          onPress={() => onToggle(item.id, !item.is_completed)}
          style={[
            styles.checkbox,
            { borderColor: item.is_completed ? theme.success : theme.border, backgroundColor: item.is_completed ? theme.success : 'transparent' },
          ]}
        >
          {item.is_completed && <ThemedText style={{ color: '#fff', fontSize: 12 }}>✓</ThemedText>}
        </Pressable>

        <View style={styles.itemBody}>
          <View style={styles.tagsRow}>
            {item.time && <ThemedText type="small" themeColor="mutedForeground">🕐 {item.time.slice(0, 5)}</ThemedText>}
            <Badge label={ITEM_TYPE_LABEL[item.type]} color={ITEM_TYPE_COLOR[item.type]} />
            {selectedAlt && <Badge label="Alternativa" variant="outline" />}
          </View>

          <ThemedText
            type="smallBold"
            style={item.is_completed ? { textDecorationLine: 'line-through', color: theme.mutedForeground } : undefined}
          >
            {display.title}
          </ThemedText>

          {display.description && <ThemedText type="small" themeColor="mutedForeground">{display.description}</ThemedText>}
          {display.location && <ThemedText type="small" themeColor="mutedForeground">📍 {display.location}</ThemedText>}
          {display.cost != null && (
            <ThemedText type="small" style={{ color: theme.primary, fontWeight: '700' }}>
              ~ {formatCurrency(display.cost)}
            </ThemedText>
          )}

          {item.alternatives?.length > 0 && (
            <View>
              <Pressable onPress={() => setShowAlternatives(v => !v)}>
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {showAlternatives ? '▲' : '▼'} {item.alternatives.length} alternativa{item.alternatives.length > 1 ? 's' : ''}
                </ThemedText>
              </Pressable>
              {showAlternatives && (
                <View style={styles.altList}>
                  {selectedAlt && (
                    <Pressable onPress={() => setSelectedAlt(null)}>
                      <ThemedText type="small" themeColor="mutedForeground">↩ Voltar para o original</ThemedText>
                    </Pressable>
                  )}
                  {item.alternatives.map((alt, i) => (
                    <Pressable key={i} onPress={() => setSelectedAlt(alt)} style={styles.altItem}>
                      <ThemedText type="small" style={{ fontWeight: '600' }}>
                        {alt.title}
                        {alt.estimated_cost != null && (
                          <ThemedText type="small" themeColor="mutedForeground"> — {formatCurrency(alt.estimated_cost)}</ThemedText>
                        )}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Card>
  )
}

export function ItineraryTimeline({ items, onItemsChange }: { items: ItineraryItem[]; onItemsChange?: (items: ItineraryItem[]) => void }) {
  const theme = useTheme()
  const [localItems, setLocalItems] = useState(items)

  const days = [...new Set(localItems.map(i => i.day_number))].sort((a, b) => a - b)

  async function handleToggle(id: string, done: boolean) {
    const next = localItems.map(i => (i.id === id ? { ...i, is_completed: done } : i))
    setLocalItems(next)
    onItemsChange?.(next)

    const { error } = await supabase.from('itinerary_items').update({ is_completed: done }).eq('id', id)
    if (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o item.')
      const reverted = localItems.map(i => (i.id === id ? { ...i, is_completed: !done } : i))
      setLocalItems(reverted)
      onItemsChange?.(reverted)
    }
  }

  if (localItems.length === 0) {
    return (
      <View style={styles.empty}>
        <ThemedText themeColor="mutedForeground">Nenhuma etapa no roteiro ainda.</ThemedText>
      </View>
    )
  }

  return (
    <View style={{ gap: Spacing.five }}>
      {days.map(day => {
        const dayItems = localItems.filter(i => i.day_number === day)
        const completed = dayItems.filter(i => i.is_completed).length
        return (
          <View key={day} style={{ gap: Spacing.three }}>
            <View style={styles.dayHeader}>
              <View style={[styles.dayBadge, { backgroundColor: theme.primary }]}>
                <ThemedText style={{ color: '#fff', fontWeight: '700' }}>{day}</ThemedText>
              </View>
              <View>
                <ThemedText type="smallBold">Dia {day}</ThemedText>
                <ThemedText type="small" themeColor="mutedForeground">
                  {completed}/{dayItems.length} atividades concluídas
                </ThemedText>
              </View>
            </View>
            <View style={{ gap: Spacing.two, paddingLeft: Spacing.two, borderLeftWidth: 2, borderLeftColor: theme.border, marginLeft: Spacing.four }}>
              {dayItems.map(item => (
                <ItemCard key={item.id} item={item} onToggle={handleToggle} />
              ))}
            </View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingVertical: Spacing.six },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  dayBadge: { width: 32, height: 32, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  item: { marginLeft: Spacing.two },
  itemDone: { opacity: 0.65 },
  itemRow: { flexDirection: 'row', gap: Spacing.three },
  checkbox: {
    width: 22, height: 22, borderRadius: Radius.full, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  itemBody: { flex: 1, gap: 4 },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  altList: { marginTop: Spacing.one, gap: 4, paddingLeft: Spacing.two, borderLeftWidth: 2 },
  altItem: { paddingVertical: 4 },
})

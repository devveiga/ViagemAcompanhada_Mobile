import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChipSingleSelect } from '@/components/ui/chip-select'
import { DateField } from '@/components/ui/date-field'
import { Field } from '@/components/ui/field'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { ACCOMMODATION_OPTIONS, TRANSPORT_OPTIONS } from '@/constants/options'
import { Spacing } from '@/constants/theme'
import { supabase } from '@/lib/supabase'
import type { AccommodationType, TransportType } from '@/types'

export default function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [destination, setDestination] = useState('')
  const [origin, setOrigin] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [budget, setBudget] = useState('')
  const [transportType, setTransportType] = useState<TransportType>()
  const [accommodationType, setAccommodationType] = useState<AccommodationType>()
  const [notes, setNotes] = useState('')

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('trips').select('*').eq('id', id).single()
      if (data) {
        setTitle(data.title ?? '')
        setDestination(data.destination ?? '')
        setOrigin(data.origin ?? '')
        setStartDate(data.start_date ?? '')
        setEndDate(data.end_date ?? '')
        setBudget(data.budget != null ? String(data.budget) : '')
        setTransportType(data.transport_type ?? undefined)
        setAccommodationType(data.accommodation_type ?? undefined)
        setNotes(data.notes ?? '')
      }
      setLoading(false)
    }
    load()
  }, [id])

  async function onSave() {
    if (title.trim().length < 2) return Alert.alert('Atenção', 'Informe um título.')
    if (destination.trim().length < 2) return Alert.alert('Atenção', 'Informe o destino.')

    setSaving(true)
    const { error } = await supabase
      .from('trips')
      .update({
        title: title.trim(),
        destination: destination.trim(),
        origin: origin.trim() || null,
        start_date: startDate || null,
        end_date: endDate || null,
        budget: budget ? Number(budget) : null,
        transport_type: transportType ?? null,
        accommodation_type: accommodationType ?? null,
        notes: notes.trim() || null,
      })
      .eq('id', id)
    setSaving(false)

    if (error) {
      Alert.alert('Erro', 'Não foi possível salvar as alterações.')
      return
    }
    router.back()
  }

  function onDelete() {
    Alert.alert('Excluir viagem', 'Essa ação não pode ser desfeita. Deseja continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('trips').delete().eq('id', id)
          if (error) {
            Alert.alert('Erro ao excluir', error.message)
            return
          }
          router.replace('/(tabs)')
        },
      },
    ])
  }

  if (loading) {
    return (
      <Screen scroll={false} style={styles.center}>
        <ActivityIndicator />
      </Screen>
    )
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Editar viagem' }} />

      <Card style={{ gap: Spacing.three }}>
        <Field label="Título" value={title} onChangeText={setTitle} />
        <Field label="Destino" value={destination} onChangeText={setDestination} />
        <Field label="Origem" value={origin} onChangeText={setOrigin} />
        <View style={styles.row}>
          <View style={{ flex: 1 }}><DateField label="Data de ida" value={startDate} onChange={setStartDate} /></View>
          <View style={{ flex: 1 }}><DateField label="Data de volta" value={endDate} onChange={setEndDate} /></View>
        </View>
        <Field label="Orçamento (R$)" keyboardType="decimal-pad" value={budget} onChangeText={setBudget} />

        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Meio de transporte</ThemedText>
          <ChipSingleSelect options={TRANSPORT_OPTIONS} value={transportType} onChange={setTransportType} />
        </View>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Tipo de acomodação</ThemedText>
          <ChipSingleSelect options={ACCOMMODATION_OPTIONS} value={accommodationType} onChange={setAccommodationType} />
        </View>
        <Field label="Observações" multiline numberOfLines={4} value={notes} onChangeText={setNotes} />
      </Card>

      <Button onPress={onSave} loading={saving} fullWidth>Salvar alterações</Button>
      <Button onPress={onDelete} variant="destructive" fullWidth>Excluir viagem</Button>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: Spacing.three },
})

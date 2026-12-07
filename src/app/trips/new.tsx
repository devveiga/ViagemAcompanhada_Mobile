import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChipMultiSelect, ChipSingleSelect } from '@/components/ui/chip-select'
import { DateField } from '@/components/ui/date-field'
import { Field } from '@/components/ui/field'
import { Icon } from '@/components/ui/icon'
import { Screen } from '@/components/ui/screen'
import { ThemedText } from '@/components/themed-text'
import { ACCOMMODATION_OPTIONS, INTERESTS_OPTIONS, TRANSPORT_OPTIONS } from '@/constants/options'
import { Spacing } from '@/constants/theme'
import { formatCurrency } from '@/lib/format'
import { generateItineraries } from '@/lib/ai'
import { setRouteDraft } from '@/lib/route-draft'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/auth-context'
import { useTheme } from '@/hooks/use-theme'
import type { AccommodationType, GeneratedItinerary, TransportType } from '@/types'

export default function NewTripScreen() {
  const { session } = useAuth()
  const theme = useTheme()

  const [destination, setDestination] = useState('')
  const [origin, setOrigin] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [budget, setBudget] = useState('')
  const [numberOfPeople, setNumberOfPeople] = useState('1')
  const [transportType, setTransportType] = useState<TransportType>()
  const [accommodationType, setAccommodationType] = useState<AccommodationType>()
  const [interests, setInterests] = useState<string[]>([])
  const [additionalNotes, setAdditionalNotes] = useState('')

  const [generating, setGenerating] = useState(false)
  const [itineraries, setItineraries] = useState<GeneratedItinerary[]>([])
  const [savingIndex, setSavingIndex] = useState<number | null>(null)

  function validate(): string | null {
    if (destination.trim().length < 2) return 'Informe o destino.'
    if (origin.trim().length < 2) return 'Informe a origem.'
    if (!startDate || !endDate) return 'Informe as datas de ida e volta.'
    if (!budget || Number(budget) <= 0) return 'Informe um orçamento válido.'
    if (!transportType) return 'Selecione o meio de transporte.'
    if (!accommodationType) return 'Selecione o tipo de acomodação.'
    if (interests.length === 0) return 'Selecione ao menos um interesse.'
    return null
  }

  async function onGenerate() {
    const message = validate()
    if (message) {
      Alert.alert('Atenção', message)
      return
    }

    setGenerating(true)
    setItineraries([])
    try {
      const result = await generateItineraries({
        destination: destination.trim(),
        origin: origin.trim(),
        startDate,
        endDate,
        budget: Number(budget),
        transportType: transportType!,
        accommodationType: accommodationType!,
        interests,
        numberOfPeople: Number(numberOfPeople) || 1,
        additionalNotes: additionalNotes.trim(),
      })
      setItineraries(result)
    } catch (e) {
      Alert.alert('Erro ao gerar roteiro', (e as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  async function saveItinerary(index: number) {
    if (!session) return
    setSavingIndex(index)
    const itinerary = itineraries[index]

    try {
      const { data: trip, error } = await supabase
        .from('trips')
        .insert({
          user_id: session.user.id,
          title: itinerary.title,
          destination: destination.trim(),
          origin: origin.trim(),
          start_date: startDate,
          end_date: endDate,
          budget: Number(budget),
          transport_type: transportType,
          accommodation_type: accommodationType,
          interests,
          notes: additionalNotes.trim() || null,
          status: 'planejada',
        })
        .select()
        .single()

      if (error || !trip) throw new Error(error?.message ?? 'Erro ao salvar viagem')

      const items = itinerary.days.flatMap(day =>
        day.items.map((item, i) => ({
          trip_id: trip.id,
          day_number: day.dayNumber,
          time: item.time,
          title: item.title,
          description: item.description,
          location: item.location,
          address: item.address,
          type: item.type,
          estimated_cost: item.estimatedCost,
          alternatives: item.alternatives,
          order_index: i,
        }))
      )

      if (items.length > 0) {
        const { error: itemsError } = await supabase.from('itinerary_items').insert(items)
        if (itemsError) {
          // Desfaz a viagem para não deixar uma viagem salva sem roteiro.
          await supabase.from('trips').delete().eq('id', trip.id)
          throw new Error('Erro ao salvar o roteiro. Tente novamente.')
        }
      }

      router.replace(`/trips/${trip.id}`)
    } catch (e) {
      Alert.alert('Erro', (e as Error).message)
    } finally {
      setSavingIndex(null)
    }
  }

  function previewRoute(index: number) {
    setRouteDraft(itineraries[index], { origin: origin.trim(), destination: destination.trim(), transportType })
    router.push('/trips/route-preview')
  }

  return (
    <Screen>
      <ThemedText type="title" style={{ fontSize: 22 }}>Nova viagem</ThemedText>
      <ThemedText type="muted">Preencha as informações e nossa IA gerará roteiros personalizados para você</ThemedText>

      <Card style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold">Destino e datas</ThemedText>
        <Field label="Cidade de origem" placeholder="Ex: São Paulo, SP" value={origin} onChangeText={setOrigin} />
        <Field label="Destino" placeholder="Ex: Rio de Janeiro, RJ" value={destination} onChangeText={setDestination} />
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <DateField label="Data de ida" value={startDate} onChange={setStartDate} minimumDate={new Date()} />
          </View>
          <View style={{ flex: 1 }}>
            <DateField label="Data de volta" value={endDate} onChange={setEndDate} minimumDate={startDate ? new Date(startDate) : new Date()} />
          </View>
        </View>
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold">Orçamento e preferências</ThemedText>
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <Field label="Orçamento total (R$)" placeholder="3000" keyboardType="decimal-pad" value={budget} onChangeText={setBudget} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Número de pessoas" keyboardType="number-pad" value={numberOfPeople} onChangeText={setNumberOfPeople} />
          </View>
        </View>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Meio de transporte</ThemedText>
          <ChipSingleSelect options={TRANSPORT_OPTIONS} value={transportType} onChange={setTransportType} />
        </View>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Tipo de acomodação</ThemedText>
          <ChipSingleSelect options={ACCOMMODATION_OPTIONS} value={accommodationType} onChange={setAccommodationType} />
        </View>
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <View>
          <ThemedText type="smallBold">Interesses</ThemedText>
          <ThemedText type="small" themeColor="mutedForeground">Selecione o que mais combina com você</ThemedText>
        </View>
        <ChipMultiSelect options={INTERESTS_OPTIONS.map(i => ({ value: i, label: i }))} value={interests} onChange={setInterests} />
      </Card>

      <Card style={{ gap: Spacing.three }}>
        <View>
          <ThemedText type="smallBold">Observações adicionais</ThemedText>
          <ThemedText type="small" themeColor="mutedForeground">Descreva em detalhes como deseja a viagem (opcional)</ThemedText>
        </View>
        <Field
          placeholder="Ex: Quero algo tranquilo, prefiro atividades ao ar livre..."
          multiline
          numberOfLines={4}
          value={additionalNotes}
          onChangeText={setAdditionalNotes}
        />
      </Card>

      <Button onPress={onGenerate} loading={generating} fullWidth>
        ✨ Gerar roteiros com IA
      </Button>

      {itineraries.length > 0 && (
        <View style={{ gap: Spacing.four, marginTop: Spacing.three }}>
          <ThemedText type="subtitle" style={{ fontSize: 19 }}>Roteiros sugeridos</ThemedText>
          <ThemedText type="muted">Escolha o roteiro que mais combina com você e salve-o</ThemedText>

          {itineraries.map((itinerary, idx) => (
            <Card key={idx} style={{ gap: Spacing.three }}>
              <View style={styles.itineraryHeader}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>{itinerary.title}</ThemedText>
                  <ThemedText type="small" themeColor="mutedForeground">{itinerary.summary}</ThemedText>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ThemedText type="smallBold">{formatCurrency(itinerary.totalEstimatedCost)}</ThemedText>
                  <ThemedText type="small" themeColor="mutedForeground">custo estimado</ThemedText>
                </View>
              </View>

              {itinerary.style && <Badge label={itinerary.style} variant="outline" />}

              <View style={{ gap: Spacing.one }}>
                {itinerary.days.slice(0, 3).map(day => (
                  <View key={day.dayNumber} style={styles.dayPreview}>
                    <ThemedText type="small" style={{ fontWeight: '600' }}>Dia {day.dayNumber} — {day.theme}</ThemedText>
                    <ThemedText type="small" themeColor="mutedForeground">{day.items.length} atividades</ThemedText>
                  </View>
                ))}
                {itinerary.days.length > 3 && (
                  <ThemedText type="small" themeColor="mutedForeground">+ {itinerary.days.length - 3} dias mais...</ThemedText>
                )}
              </View>

              <Button
                variant="outline"
                onPress={() => previewRoute(idx)}
                icon={<Icon name="map" color={theme.text} size={18} />}
                fullWidth
              >
                Ver rota no mapa
              </Button>
              <Button onPress={() => saveItinerary(idx)} loading={savingIndex === idx} disabled={savingIndex !== null} fullWidth>
                Escolher este roteiro
              </Button>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', gap: Spacing.three },
  itineraryHeader: { flexDirection: 'row', gap: Spacing.three },
  dayPreview: { paddingLeft: Spacing.two, borderLeftWidth: 2, borderLeftColor: '#e2e8f0' },
})

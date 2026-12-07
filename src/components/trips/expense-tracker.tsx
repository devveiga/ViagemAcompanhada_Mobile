import { useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChipSingleSelect } from '@/components/ui/chip-select'
import { DateField } from '@/components/ui/date-field'
import { Field } from '@/components/ui/field'
import { ProgressBar } from '@/components/ui/progress-bar'
import { ThemedText } from '@/components/themed-text'
import { EXPENSE_CATEGORY_LABEL, EXPENSE_CATEGORY_OPTIONS } from '@/constants/options'
import { Spacing } from '@/constants/theme'
import { formatCurrency, formatDate, todayIso } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'
import type { Expense, ExpenseCategory, ItineraryItem } from '@/types'

export function ExpenseTracker({
  tripId, expenses: initialExpenses, budget, itineraryItems = [],
}: {
  tripId: string
  expenses: Expense[]
  budget: number | null
  itineraryItems?: ItineraryItem[]
}) {
  const theme = useTheme()
  const [expenses, setExpenses] = useState(initialExpenses)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('outro')
  const [date, setDate] = useState(todayIso())

  const manualTotal = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const itineraryTotal = itineraryItems.filter(i => i.is_completed).reduce((sum, i) => sum + (i.estimated_cost ?? 0), 0)
  const total = manualTotal + itineraryTotal

  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + Number(e.amount)
    return acc
  }, {} as Record<string, number>)

  async function handleSave() {
    const value = Number(amount.replace(',', '.'))
    if (!description.trim()) return Alert.alert('Atenção', 'Informe uma descrição.')
    if (!value || value <= 0) return Alert.alert('Atenção', 'Informe um valor válido.')

    setSaving(true)
    const { data, error } = await supabase
      .from('expenses')
      .insert({ trip_id: tripId, description: description.trim(), amount: value, category, date })
      .select()
      .single()
    setSaving(false)

    if (error || !data) {
      Alert.alert('Erro', 'Não foi possível registrar o gasto.')
      return
    }
    setExpenses(prev => [data as Expense, ...prev])
    setDescription('')
    setAmount('')
    setCategory('outro')
    setDate(todayIso())
    setShowForm(false)
  }

  function deleteExpense(id: string) {
    Alert.alert('Remover gasto', 'Tem certeza que deseja remover este gasto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('expenses').delete().eq('id', id)
          if (error) {
            Alert.alert('Erro', 'Não foi possível remover o gasto.')
            return
          }
          setExpenses(prev => prev.filter(e => e.id !== id))
        },
      },
    ])
  }

  return (
    <View style={{ gap: Spacing.four }}>
      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="small" themeColor="mutedForeground">Total gasto</ThemedText>
        <ThemedText type="title" style={{ fontSize: 24 }}>{formatCurrency(total)}</ThemedText>
        {budget != null && (
          <>
            <ProgressBar value={(total / budget) * 100} />
            <ThemedText type="small" themeColor="mutedForeground">
              {Math.round((total / budget) * 100)}% do orçamento de {formatCurrency(budget)}
            </ThemedText>
          </>
        )}
      </Card>

      {(itineraryTotal > 0 || Object.keys(byCategory).length > 0) && (
        <View style={styles.badgeRow}>
          {itineraryTotal > 0 && <Badge label={`Roteiro: ${formatCurrency(itineraryTotal)}`} variant="outline" />}
          {Object.entries(byCategory).map(([cat, val]) => (
            <Badge key={cat} label={`${EXPENSE_CATEGORY_LABEL[cat as ExpenseCategory]}: ${formatCurrency(val)}`} variant="outline" />
          ))}
        </View>
      )}

      <Button variant={showForm ? 'secondary' : 'primary'} onPress={() => setShowForm(v => !v)}>
        {showForm ? 'Cancelar' : '+ Registrar gasto'}
      </Button>

      {showForm && (
        <Card style={{ gap: Spacing.three }}>
          <Field label="Descrição" placeholder="Ex: Jantar no restaurante..." value={description} onChangeText={setDescription} />
          <Field label="Valor (R$)" placeholder="0,00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Categoria</ThemedText>
            <ChipSingleSelect options={EXPENSE_CATEGORY_OPTIONS} value={category} onChange={setCategory} />
          </View>
          <DateField label="Data" value={date} onChange={setDate} />
          <Button onPress={handleSave} loading={saving}>Salvar gasto</Button>
        </Card>
      )}

      <View style={{ gap: Spacing.two }}>
        {expenses.length === 0 ? (
          <ThemedText type="small" themeColor="mutedForeground">Nenhum gasto registrado ainda.</ThemedText>
        ) : (
          expenses.map(expense => (
            <Card key={expense.id} style={styles.expenseRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">{expense.description}</ThemedText>
                <ThemedText type="small" themeColor="mutedForeground">
                  {EXPENSE_CATEGORY_LABEL[expense.category]} · {formatDate(expense.date)}
                </ThemedText>
              </View>
              <ThemedText type="smallBold">{formatCurrency(Number(expense.amount))}</ThemedText>
              <Pressable onPress={() => deleteExpense(expense.id)} style={{ padding: 6 }}>
                <ThemedText style={{ color: theme.destructive }}>✕</ThemedText>
              </Pressable>
            </Card>
          ))
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  expenseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
})

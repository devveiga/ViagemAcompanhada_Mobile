import { useRef, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { sendChatMessage } from '@/lib/ai'
import { useTheme } from '@/hooks/use-theme'
import type { ChatMessage } from '@/types'

const SUGGESTIONS = [
  'Quais documentos preciso?',
  'Como é o clima na época da viagem?',
  'Dicas de segurança no destino?',
  'Restaurantes recomendados?',
]

export function ChatAssistant({ tripId }: { tripId: string }) {
  const theme = useTheme()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<FlatList>(null)

  async function send(text: string) {
    if (!text.trim() || loading) return
    setError(null)
    const userMsg: ChatMessage = { id: `${Date.now()}-u`, role: 'user', text }
    const history = [...messages, userMsg]
    setMessages(history)
    setInput('')
    setLoading(true)

    try {
      const reply = await sendChatMessage(history, tripId)
      setMessages(prev => [...prev, { id: `${Date.now()}-a`, role: 'assistant', text: reply }])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))
    }
  }

  return (
    <View style={styles.wrapper}>
      {messages.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={[styles.avatar, { backgroundColor: theme.muted }]}>
            <ThemedText>🤖</ThemedText>
          </View>
          <ThemedText type="smallBold">Assistente ViajAI</ThemedText>
          <ThemedText type="small" themeColor="mutedForeground" style={{ textAlign: 'center' }}>
            Tire dúvidas sobre sua viagem, peça dicas ou sugestões!
          </ThemedText>
          <View style={styles.suggestions}>
            {SUGGESTIONS.map(q => (
              <Pressable key={q} onPress={() => setInput(q)} style={[styles.suggestionChip, { borderColor: theme.border }]}>
                <ThemedText type="small">{q}</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={{ gap: Spacing.three, paddingBottom: Spacing.three }}
          renderItem={({ item }) => (
            <View style={[styles.msgRow, item.role === 'user' && styles.msgRowUser]}>
              <View style={[styles.avatar, { backgroundColor: item.role === 'user' ? theme.primary : theme.muted }]}>
                <ThemedText style={{ color: item.role === 'user' ? '#fff' : theme.text }}>
                  {item.role === 'user' ? '🧑' : '🤖'}
                </ThemedText>
              </View>
              <Card
                style={[
                  styles.msgCard,
                  item.role === 'user' && { backgroundColor: theme.primary, borderColor: theme.primary },
                ]}
              >
                <ThemedText style={item.role === 'user' ? { color: '#fff' } : undefined}>{item.text}</ThemedText>
              </Card>
            </View>
          )}
        />
      )}

      {loading && (
        <View style={styles.msgRow}>
          <View style={[styles.avatar, { backgroundColor: theme.muted }]}>
            <ThemedText>🤖</ThemedText>
          </View>
          <Card><ThemedText type="small" themeColor="mutedForeground">Digitando...</ThemedText></Card>
        </View>
      )}

      {error && <ThemedText type="small" themeColor="destructive">{error}</ThemedText>}

      <View style={styles.inputRow}>
        <View style={{ flex: 1 }}>
          <Field
            placeholder="Pergunte sobre sua viagem..."
            value={input}
            onChangeText={setInput}
            editable={!loading}
            onSubmitEditing={() => send(input)}
          />
        </View>
        <Button size="icon" onPress={() => send(input)} loading={loading} disabled={!input.trim()}>
          ➤
        </Button>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, gap: Spacing.three, minHeight: 420 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center', marginTop: Spacing.two },
  suggestionChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  msgRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  msgRowUser: { flexDirection: 'row-reverse' },
  msgCard: { flex: 1, maxWidth: '82%' },
  inputRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
})

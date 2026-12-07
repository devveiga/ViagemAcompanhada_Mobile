import { supabase } from '@/lib/supabase'
import type { ChatMessage, GeneratedItinerary, TripPreferences } from '@/types'

const API_URL = process.env.EXPO_PUBLIC_API_URL

// Mostra no terminal do Metro qual URL foi embutida no bundle. Se aparecer um
// IP antigo, o bundle está em cache: reinicie com `npx expo start --clear`.
console.log(`[ai] EXPO_PUBLIC_API_URL = ${API_URL ?? '(não definido)'}`)

/**
 * `fetch` com logs de diagnóstico: URL, status, tempo e, em falhas de rede
 * ("Network request failed" / "Failed to fetch"), o erro original e a URL
 * na mensagem — assim o alerta no app já diz qual endereço não respondeu.
 */
async function apiFetch(url: string, init: RequestInit): Promise<Response> {
  const tag = `[ai] ${init.method ?? 'GET'} ${url}`
  const started = Date.now()
  console.log(`${tag} → enviando`)

  let res: Response
  try {
    res = await fetch(url, init)
  } catch (err) {
    const e = err as Error
    console.error(`${tag} ✗ falha de rede após ${Date.now() - started}ms: ${e?.name}: ${e?.message}`, err)
    throw new Error(
      `Não foi possível conectar a ${url} (${e?.message ?? 'erro de rede'}). ` +
        'Verifique se o site está rodando, se o celular está na mesma rede e se o firewall libera a porta.'
    )
  }

  console.log(`${tag} ← HTTP ${res.status} em ${Date.now() - started}ms`)
  if (!res.ok) {
    const body = await res.clone().text().catch(() => '')
    console.warn(`${tag} corpo do erro: ${body.slice(0, 500)}`)
  }
  return res
}

function requireApiUrl(): string {
  if (!API_URL) {
    throw new Error(
      'EXPO_PUBLIC_API_URL não configurado. Defina a URL do site ViagemAcompanhada (ex.: http://192.168.0.10:3000) ' +
        'no .env para habilitar a geração de roteiros com IA.'
    )
  }
  return API_URL
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sessão expirada. Faça login novamente.')
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
}

/**
 * Chama a mesma rota de IA usada pelo site (Gemini + Tavily ficam no
 * servidor, nunca no app) para gerar roteiros com base nas preferências.
 */
export async function generateItineraries(preferences: TripPreferences): Promise<GeneratedItinerary[]> {
  const baseUrl = requireApiUrl()
  const headers = await authHeaders()

  const res = await apiFetch(`${baseUrl}/api/ai/generate`, {
    method: 'POST',
    headers,
    body: JSON.stringify(preferences),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error ?? 'Erro ao gerar roteiros')
  }

  const { itineraries } = await res.json()
  return itineraries as GeneratedItinerary[]
}

/**
 * Envia o histórico da conversa para o assistente de IA da viagem.
 * O servidor usa streaming de texto puro; no mobile lemos a resposta
 * completa de uma vez (mais simples e confiável do que ler o stream em RN).
 */
export async function sendChatMessage(
  history: ChatMessage[],
  tripId: string | undefined
): Promise<string> {
  const baseUrl = requireApiUrl()
  const headers = await authHeaders()

  const messages = history.map(m => ({
    id: m.id,
    role: m.role,
    parts: [{ type: 'text', text: m.text }],
  }))

  const res = await apiFetch(`${baseUrl}/api/ai/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages, tripId }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || 'Erro ao conversar com o assistente')
  }

  return res.text()
}

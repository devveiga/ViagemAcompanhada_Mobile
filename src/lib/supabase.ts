import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient, type SupportedStorage } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY precisam estar definidos (veja .env.example). ' +
      'Use os mesmos valores do projeto Supabase do site ViagemAcompanhada.'
  )
}

// No target web, o Expo Router faz uma passagem de renderização estática em
// Node (sem `window`/`localStorage`) antes de hidratar no navegador. O
// AsyncStorage da web usa localStorage e quebraria nesse momento, então
// caímos para um storage "no-op" enquanto não há DOM disponível.
const isServer = Platform.OS === 'web' && typeof window === 'undefined'

const noopStorage: SupportedStorage = {
  getItem: async () => null,
  setItem: async () => {},
  removeItem: async () => {},
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: isServer ? noopStorage : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

// Pausa o auto-refresh de token quando o app vai para background, e retoma
// (com um tick imediato) quando volta ao foreground — recomendação oficial
// do Supabase para apps React Native. Não se aplica durante a renderização
// estática no servidor.
if (!isServer) {
  AppState.addEventListener('change', state => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh()
    } else {
      supabase.auth.stopAutoRefresh()
    }
  })
}

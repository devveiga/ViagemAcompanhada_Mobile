import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType, type Ref } from 'react'
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview'

import { ThemedText } from '@/components/themed-text'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { useTheme } from '@/hooks/use-theme'

import { buildMapHtml } from './map-html'

// Os tipos do componente de classe do react-native-webview não casam com o JSX
// do React 19 (as props viram `never`); o componente em si funciona normalmente.
const MapWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>

// Origem da página do mapa: sem ela a WebView carrega como about:blank, não
// envia Referer e os servidores de tiles do OpenStreetMap bloqueiam (403).
// Usamos o site do próprio ViajAI.
const MAP_BASE_URL = 'https://viagem-acompanhada.vercel.app/'

export interface MapMarker {
  id: string
  lat: number
  lng: number
  label: string
  color: string
  title: string
  subtitle?: string
  done?: boolean
  next?: boolean
  kind?: 'stop' | 'end'
}

export interface MapPath {
  id: string
  coords: [number, number][]
  color: string
  dashed?: boolean
  weight?: number
  opacity?: number
  outline?: boolean
  /** false = não entra no enquadramento automático. */
  fit?: boolean
}

export interface MapUser {
  lat: number
  lng: number
  accuracy?: number | null
  /** Desenha uma linha tracejada do usuário até este ponto [lat, lng]. */
  target?: [number, number] | null
}

export interface RouteMapProps {
  markers: MapMarker[]
  paths: MapPath[]
  /** Quando muda, o mapa reenquadra a rota inteira. */
  fitKey: string
  user?: MapUser | null
  followUser?: boolean
  onUserPan?: () => void
  style?: StyleProp<ViewStyle>
  ref?: Ref<RouteMapHandle>
}

export interface RouteMapHandle {
  fit: () => void
  locate: () => void
}

/** Mapa com Leaflet/OpenStreetMap dentro de uma WebView (sem chave do Google Maps). */
export function RouteMap({ markers, paths, fitKey, user, followUser, onUserPan, style, ref }: RouteMapProps) {
  const theme = useTheme()
  const dark = useColorScheme() === 'dark'
  const webRef = useRef<WebView>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const html = useMemo(() => buildMapHtml(dark), [dark])

  const run = (js: string) => webRef.current?.injectJavaScript(`try{${js}}catch(e){};true;`)

  useImperativeHandle(ref, () => ({
    fit: () => run('window.__fit()'),
    locate: () => run('window.__locate()'),
  }))

  useEffect(() => {
    if (ready) run(`window.__render(${JSON.stringify({ markers, paths, fitKey })})`)
  }, [ready, markers, paths, fitKey])

  useEffect(() => {
    if (ready) run(`window.__user(${JSON.stringify(user ?? null)}, ${!!followUser})`)
  }, [ready, user, followUser])

  function onMessage(event: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(event.nativeEvent.data)
      if (msg.type === 'ready') setReady(true)
      else if (msg.type === 'error') setError(msg.message)
      else if (msg.type === 'userPan') onUserPan?.()
    } catch {
      // mensagem desconhecida: ignora
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.muted }, style]}>
      <MapWebView
        ref={webRef}
        key={dark ? 'dark' : 'light'}
        originWhitelist={['*']}
        source={{ html, baseUrl: MAP_BASE_URL }}
        onMessage={onMessage}
        onLoadStart={() => setReady(false)}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
        setBuiltInZoomControls={false}
        overScrollMode="never"
        onError={() => setError('Não foi possível carregar o mapa. Verifique a conexão com a internet.')}
      />
      {!ready && !error && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator color={theme.primary} />
        </View>
      )}
      {error && (
        <View style={[styles.overlay, { backgroundColor: theme.muted }]}>
          <ThemedText type="small" themeColor="mutedForeground" style={{ textAlign: 'center' }}>{error}</ThemedText>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
})

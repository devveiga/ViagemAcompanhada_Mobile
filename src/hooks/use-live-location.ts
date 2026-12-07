import * as Location from 'expo-location'
import { useEffect, useEffectEvent, useState } from 'react'

export type LivePermission = 'unknown' | 'granted' | 'denied'

export interface LivePosition {
  latitude: number
  longitude: number
  accuracy: number | null
  speed: number | null
  timestamp: number
}

/**
 * Acompanha a localização do usuário em tempo real enquanto `enabled` for
 * true (com o app em primeiro plano). Pede a permissão na primeira ativação.
 * `onPosition` é chamado a cada nova leitura do GPS.
 */
export function useLiveLocation(enabled: boolean, onPosition?: (position: LivePosition) => void) {
  const [position, setPosition] = useState<LivePosition | null>(null)
  const notify = useEffectEvent((p: LivePosition) => onPosition?.(p))
  const [permission, setPermission] = useState<LivePermission>('unknown')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    let subscription: Location.LocationSubscription | null = null
    let cancelled = false

    const apply = (loc: Location.LocationObject) => {
      if (cancelled) return
      const p: LivePosition = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy,
        speed: loc.coords.speed,
        timestamp: loc.timestamp,
      }
      setPosition(p)
      notify(p)
    }

    ;(async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync()
      if (cancelled) return
      setPermission(granted ? 'granted' : 'denied')
      if (!granted) return

      // Mostra logo a última posição conhecida enquanto o GPS "esquenta".
      const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 }).catch(() => null)
      if (last) apply(last)

      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 5, timeInterval: 2000 },
        apply,
        reason => !cancelled && setError(reason)
      )
      if (cancelled) sub.remove()
      else subscription = sub
    })().catch(e => !cancelled && setError((e as Error).message))

    return () => {
      cancelled = true
      subscription?.remove()
    }
  }, [enabled])

  return { position, permission, error }
}

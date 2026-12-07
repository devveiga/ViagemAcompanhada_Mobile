import { useEffect, useState } from 'react'

import { fetchRoadRoute, geocode, type LatLng } from '@/lib/geo'
import type { ItineraryItemType, TransportType } from '@/types'

/** Parada do roteiro, independente de já estar salva no banco ou não. */
export interface PlanStopInput {
  id: string
  day: number
  order: number
  title: string
  time?: string | null
  location?: string | null
  address?: string | null
  type: ItineraryItemType
  done?: boolean
}

export interface RoutePlanInput {
  /** Muda quando o roteiro muda; evita recalcular o plano à toa. */
  key: string
  origin?: string | null
  destination: string
  transportType?: TransportType | null
  stops: PlanStopInput[]
}

export interface GeoStop extends PlanStopInput {
  coords: LatLng
  /** Posição da parada dentro do dia (1, 2, 3...). */
  seq: number
}

export interface RoutePlan {
  origin: LatLng | null
  destination: LatLng | null
  stops: GeoStop[]
  days: number[]
  /** Traçado de cada dia, passando pelas paradas na ordem. */
  dayPaths: Record<number, LatLng[]>
  /** Deslocamento origem → destino. `dashed` quando não segue estradas (avião, navio, sem rota). */
  travelPath: { coords: LatLng[]; dashed: boolean } | null
  unresolved: PlanStopInput[]
}

interface State {
  plan: RoutePlan | null
  loading: boolean
  progress: { done: number; total: number }
  error: string | null
}

/** Paradas mais longe que isso do destino são consideradas geocodificação errada. */
const MAX_DISTANCE_FROM_DESTINATION_KM = 200
const GEOCODE_CONCURRENCY = 3

function stopQueries(stop: PlanStopInput, destination: string): string[] {
  const withCity = (s?: string | null) => {
    const v = s?.trim()
    if (!v) return null
    return v.toLowerCase().includes(destination.toLowerCase().split(',')[0]) ? v : `${v}, ${destination}`
  }
  const queries = [withCity(stop.address), withCity(stop.location), withCity(stop.title)]
  return [...new Set(queries.filter((q): q is string => !!q))]
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

/**
 * Geocodifica origem, destino e paradas do roteiro e traça as rotas no mapa.
 * Cada etapa tolera falhas: paradas sem endereço encontrado ficam de fora
 * (listadas em `unresolved`) e rotas sem traçado viram linhas retas.
 */
export function useRoutePlan(input: RoutePlanInput | null): State {
  const key = input?.key ?? null
  // O estado guarda a chave a que pertence: enquanto o cálculo de uma chave
  // nova não começa a responder, devolvemos "carregando" sem setState no efeito.
  const [state, setState] = useState<State & { forKey: string | null }>({
    forKey: null, plan: null, loading: false, progress: { done: 0, total: 0 }, error: null,
  })

  useEffect(() => {
    if (!input) return
    let cancelled = false
    const total = input.stops.length + 2
    let done = 0
    const tick = () => {
      done++
      if (!cancelled) setState({ forKey: key, plan: null, loading: true, error: null, progress: { done, total } })
    }

    ;(async () => {
      const [destination, origin] = await Promise.all([
        geocode(input.destination).finally(tick),
        input.origin ? geocode(input.origin).finally(tick) : Promise.resolve(null).finally(tick),
      ])

      const resolved = await mapLimit(input.stops, GEOCODE_CONCURRENCY, async stop => {
        let coords: LatLng | null = null
        for (const q of stopQueries(stop, input.destination)) {
          coords = await geocode(q, { near: destination, maxDistanceKm: MAX_DISTANCE_FROM_DESTINATION_KM })
          if (coords) break
        }
        tick()
        return { stop, coords }
      })

      const days = [...new Set(input.stops.map(s => s.day))].sort((a, b) => a - b)
      const stops: GeoStop[] = []
      for (const day of days) {
        resolved
          .filter((r): r is { stop: PlanStopInput; coords: LatLng } => r.stop.day === day && !!r.coords)
          .sort((a, b) => a.stop.order - b.stop.order)
          .forEach((r, i) => stops.push({ ...r.stop, coords: r.coords, seq: i + 1 }))
      }
      const unresolved = resolved.filter(r => !r.coords).map(r => r.stop)

      const dayEntries = await Promise.all(
        days.map(async day => {
          const points = stops.filter(s => s.day === day).map(s => s.coords)
          if (points.length < 2) return [day, points] as const
          return [day, (await fetchRoadRoute(points)) ?? points] as const
        })
      )

      let travelPath: RoutePlan['travelPath'] = null
      if (origin && destination) {
        const flying = input.transportType === 'aviao' || input.transportType === 'navio'
        const road = flying ? null : await fetchRoadRoute([origin, destination])
        travelPath = road ? { coords: road, dashed: false } : { coords: [origin, destination], dashed: true }
      }

      if (cancelled) return
      setState({
        forKey: key,
        loading: false,
        progress: { done: total, total },
        error: !destination && stops.length === 0 ? 'Não foi possível localizar o destino no mapa.' : null,
        plan: {
          origin,
          destination,
          stops,
          days,
          dayPaths: Object.fromEntries(dayEntries.map(([d, p]) => [d, [...p]])),
          travelPath,
          unresolved,
        },
      })
    })().catch(e => {
      if (!cancelled) setState({ forKey: key, plan: null, loading: false, progress: { done: total, total }, error: (e as Error).message })
    })

    return () => {
      cancelled = true
    }
    // O plano só depende da chave do roteiro, não da identidade do objeto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!input) return { plan: null, loading: false, progress: { done: 0, total: 0 }, error: null }
  if (state.forKey !== key) return { plan: null, loading: true, progress: { done: 0, total: input.stops.length + 2 }, error: null }
  const { plan, loading, progress, error } = state
  return { plan, loading, progress, error }
}

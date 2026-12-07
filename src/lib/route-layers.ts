import type { MapMarker, MapPath } from '@/components/map/route-map'
import { ITEM_TYPE_LABEL } from '@/constants/options'
import type { RoutePlan } from '@/hooks/use-route-plan'
import type { LatLng } from '@/lib/geo'

export const DAY_COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#db2777', '#0891b2', '#ca8a04', '#4f46e5']

export function dayColor(day: number) {
  return DAY_COLORS[(day - 1 + DAY_COLORS.length) % DAY_COLORS.length]
}

const toPair = (p: LatLng): [number, number] => [p.latitude, p.longitude]

interface LayerOptions {
  /** Dia exibido; null = todos. */
  day: number | null
  /** Mostra o trecho origem → destino. */
  showTravel?: boolean
  /** IDs das paradas já concluídas (sobrepõe o `done` do plano). */
  doneIds?: Set<string>
  nextId?: string | null
}

/** Converte o plano de rota em marcadores e linhas para o <RouteMap>. */
export function buildRouteLayers(plan: RoutePlan, { day, showTravel, doneIds, nextId }: LayerOptions) {
  const markers: MapMarker[] = []
  const paths: MapPath[] = []

  if (showTravel && day === null && plan.travelPath) {
    paths.push({
      id: 'travel',
      coords: plan.travelPath.coords.map(toPair),
      color: '#64748b',
      dashed: plan.travelPath.dashed,
      weight: 4,
      opacity: 0.8,
    })
    if (plan.origin) {
      markers.push({
        id: 'origin', kind: 'end', label: '⌂', color: '#475569',
        lat: plan.origin.latitude, lng: plan.origin.longitude, title: 'Origem',
      })
    }
  }

  for (const d of plan.days) {
    if (day !== null && d !== day) continue
    const path = plan.dayPaths[d] ?? []
    if (path.length >= 2) {
      paths.push({ id: `day-${d}`, coords: path.map(toPair), color: dayColor(d), outline: true, weight: 5 })
    }
  }

  for (const stop of plan.stops) {
    if (day !== null && stop.day !== day) continue
    markers.push({
      id: stop.id,
      lat: stop.coords.latitude,
      lng: stop.coords.longitude,
      label: String(stop.seq),
      color: dayColor(stop.day),
      title: stop.title,
      subtitle: [`Dia ${stop.day}`, stop.time?.slice(0, 5), ITEM_TYPE_LABEL[stop.type], stop.location]
        .filter(Boolean)
        .join(' · '),
      done: doneIds ? doneIds.has(stop.id) : stop.done,
      next: stop.id === nextId,
    })
  }

  return { markers, paths }
}

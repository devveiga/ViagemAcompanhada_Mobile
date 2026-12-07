import type { RoutePlanInput } from '@/hooks/use-route-plan'
import type { GeneratedItinerary, TransportType } from '@/types'

/**
 * Roteiro gerado pela IA (ainda não salvo) aberto na prévia do mapa.
 * Fica em memória porque é grande demais para ir nos parâmetros da rota.
 */
let draft: RoutePlanInput | null = null
let draftTitle = ''

export function setRouteDraft(
  itinerary: GeneratedItinerary,
  trip: { origin: string; destination: string; transportType?: TransportType }
) {
  draftTitle = itinerary.title
  draft = {
    key: `draft:${itinerary.title}:${itinerary.days.length}:${Date.now()}`,
    origin: trip.origin,
    destination: trip.destination,
    transportType: trip.transportType ?? null,
    stops: itinerary.days.flatMap(day =>
      day.items.map((item, i) => ({
        id: `${day.dayNumber}-${i}`,
        day: day.dayNumber,
        order: i,
        title: item.title,
        time: item.time,
        location: item.location,
        address: item.address,
        type: item.type,
      }))
    ),
  }
}

export function getRouteDraft() {
  return draft ? { input: draft, title: draftTitle } : null
}

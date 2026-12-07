import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Location from 'expo-location'
import { Platform } from 'react-native'

export interface LatLng {
  latitude: number
  longitude: number
}

// ---------------------------------------------------------------------------
// Distâncias
// ---------------------------------------------------------------------------

/** Distância em metros entre dois pontos (fórmula de Haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371e3
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLng = toRad(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function pathLengthMeters(path: LatLng[]): number {
  let total = 0
  for (let i = 1; i < path.length; i++) total += distanceMeters(path[i - 1], path[i])
  return total
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: meters < 10_000 ? 1 : 0 })} km`
}

// ---------------------------------------------------------------------------
// Geocodificação (endereço → coordenadas)
// ---------------------------------------------------------------------------

const CACHE_PREFIX = 'geo:v1:'
const memoryCache = new Map<string, LatLng>()

function cacheKey(query: string) {
  return CACHE_PREFIX + query.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Geocoder nativo (Android Geocoder / CLGeocoder). No Android exige permissão de localização. */
async function nativeGeocode(query: string): Promise<LatLng | null> {
  if (Platform.OS === 'web') return null
  if (Platform.OS === 'android') {
    const perm = await Location.getForegroundPermissionsAsync()
    if (!perm.granted) return null
  }
  const [first] = await Location.geocodeAsync(query)
  return first ? { latitude: first.latitude, longitude: first.longitude } : null
}

/** Photon (Komoot, dados do OpenStreetMap): sem chave, aceita viés de proximidade. */
async function photonGeocode(query: string, near?: LatLng | null): Promise<LatLng | null> {
  let url = `https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(query)}`
  if (near) url += `&lat=${near.latitude}&lon=${near.longitude}`
  const res = await fetchWithTimeout(url, 10_000)
  if (!res.ok) throw new Error(`Photon HTTP ${res.status}`)
  const json = await res.json()
  const coords = json?.features?.[0]?.geometry?.coordinates
  return Array.isArray(coords) ? { latitude: coords[1], longitude: coords[0] } : null
}

// O Nominatim aceita no máximo 1 requisição por segundo: enfileiramos as chamadas.
let nominatimQueue: Promise<unknown> = Promise.resolve()

/** Nominatim (OpenStreetMap): último recurso, mais lento por causa do limite de uso. */
function nominatimGeocode(query: string): Promise<LatLng | null> {
  const run = async () => {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`,
      10_000
    )
    await new Promise(r => setTimeout(r, 1100))
    if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`)
    const [first] = (await res.json()) ?? []
    return first ? { latitude: Number(first.lat), longitude: Number(first.lon) } : null
  }
  const result = nominatimQueue.then(run, run)
  nominatimQueue = result.catch(() => null)
  return result
}

interface GeocodeOptions {
  /** Ponto de referência: resultados longe dele (maxDistanceKm) são descartados. */
  near?: LatLng | null
  maxDistanceKm?: number
}

/**
 * Converte um endereço em coordenadas. Tenta o geocoder nativo e, se ele não
 * responder (ou devolver algo longe do destino), o Photon e depois o Nominatim. Resultados ficam em
 * cache (memória + AsyncStorage) para não repetir consultas.
 */
export async function geocode(query: string, options: GeocodeOptions = {}): Promise<LatLng | null> {
  const q = query.trim()
  if (q.length < 3) return null

  const key = cacheKey(q)
  const isNear = (p: LatLng) =>
    !options.near || !options.maxDistanceKm || distanceMeters(p, options.near) <= options.maxDistanceKm * 1000

  const cached = memoryCache.get(key) ?? (await readCache(key))
  if (cached && isNear(cached)) return cached

  const attempts: [string, () => Promise<LatLng | null>][] = [
    ['nativo', () => nativeGeocode(q)],
    ['photon', () => photonGeocode(q, options.near)],
    ['nominatim', () => nominatimGeocode(q)],
  ]
  for (const [source, attempt] of attempts) {
    try {
      const result = await attempt()
      if (result && isNear(result)) {
        memoryCache.set(key, result)
        AsyncStorage.setItem(key, JSON.stringify(result)).catch(() => {})
        return result
      }
    } catch (e) {
      console.warn(`[geo] ${source} falhou para "${q}":`, (e as Error)?.message)
    }
  }
  return null
}

async function readCache(key: string): Promise<LatLng | null> {
  try {
    const raw = await AsyncStorage.getItem(key)
    if (!raw) return null
    const value = JSON.parse(raw) as LatLng
    memoryCache.set(key, value)
    return value
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Rotas (traçado pelas ruas)
// ---------------------------------------------------------------------------

const routeCache = new Map<string, LatLng[] | null>()

/**
 * Traçado por ruas/estradas passando pelos pontos, na ordem, via OSRM
 * (servidor público da FOSSGIS, dados do OpenStreetMap). Devolve null se não
 * houver rota — quem chama desenha uma linha reta como alternativa.
 */
export async function fetchRoadRoute(points: LatLng[]): Promise<LatLng[] | null> {
  if (points.length < 2) return null
  const coords = points.map(p => `${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`).join(';')
  if (routeCache.has(coords)) return routeCache.get(coords) ?? null

  try {
    const res = await fetchWithTimeout(
      `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?overview=full&geometries=geojson`,
      15_000
    )
    const json = res.ok ? await res.json() : null
    const line: [number, number][] | undefined = json?.routes?.[0]?.geometry?.coordinates
    const path = line?.length ? line.map(([lng, lat]) => ({ latitude: lat, longitude: lng })) : null
    routeCache.set(coords, path)
    return path
  } catch (e) {
    console.warn('[geo] falha ao traçar rota:', (e as Error)?.message)
    return null
  }
}

// Photon e Nominatim respondem 403 ao User-Agent padrão do Android ("okhttp/x"):
// é obrigatório identificar o app.
const HEADERS = { Accept: 'application/json', 'User-Agent': 'ViajAI/1.0 (app mobile)' }

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal, headers: HEADERS })
  } finally {
    clearTimeout(timer)
  }
}

export type RoutePoint = {
  lat: number
  lon: number
}

export type ValhallaRouteSummary = {
  distance: number
  duration: number
  elevationGain: number | null
  segmentDistances: number[]
  waypointElevations: (number | null)[]
}

const valhallaUrl = import.meta.env.VITE_VALHALLA_URL ?? 'https://valhalla1.openstreetmap.de/route'
const requestTimeoutMs = 15000

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  const controller = new AbortController()
  const abortParent = () => controller.abort()
  init.signal?.addEventListener('abort', abortParent, { once: true })
  const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timeout)
    init.signal?.removeEventListener('abort', abortParent)
  }
}
export function decodePolyline(encoded: string, precision = 6): RoutePoint[] {
  const points: RoutePoint[] = []
  let index = 0
  let latitude = 0
  let longitude = 0
  const factor = 10 ** precision

  while (index < encoded.length) {
    let result = 0
    let shift = 0
    let byte: number
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    latitude += (result & 1) ? ~(result >> 1) : result >> 1

    result = 0
    shift = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    longitude += (result & 1) ? ~(result >> 1) : result >> 1
    points.push({ lat: latitude / factor, lon: longitude / factor })
  }

  return points
}

export async function fetchHikingRoute(points: RoutePoint[], signal?: AbortSignal) {
  if (points.length < 2) {
    throw new Error('Mindestens zwei Wegpunkte sind für eine Route erforderlich.')
  }

  const shapes: RoutePoint[] = []
  let totalDistance = 0
  let totalDuration = 0
  const segmentDistances: number[] = []

  // Jede Verbindung zwischen zwei Wegpunkten wird separat berechnet.
  // Das 100-km-Limit gilt pro Teilstrecke statt für die gesamte Tour.
  for (let index = 0; index < points.length - 1; index++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

    const response = await fetchWithTimeout(valhallaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        locations: [points[index], points[index + 1]],
        costing: 'pedestrian',
        units: 'kilometers',
        shape_format: 'polyline6',
        directions_options: { units: 'kilometers' },
      }),
    })

    if (!response.ok) {
      const details = await response.text()
      if (details.includes('154') || details.includes('Path distance exceeds the max distance limit')) {
      throw new Error('Die Wegpunkte liegen zu weit auseinander. Bitte füge einen oder mehrere Zwischenpunkte hinzu.')
    }

    throw new Error(`Valhalla konnte Teilstrecke ${index + 1} nicht berechnen (${response.status}): ${details}`)
    }

    const data = await response.json() as {
      trip?: {
        legs?: { shape?: string }[]
        summary?: { length?: number, time?: number }
      }
    }

    const trip = data.trip
    const segmentShapes = trip?.legs?.flatMap((leg) =>
      leg.shape ? decodePolyline(leg.shape) : []
    ) ?? []

    if (segmentShapes.length === 0) {
      throw new Error(`Für Teilstrecke ${index + 1} wurde keine Wanderroute gefunden.`)
    }

    // Den gemeinsamen Übergangspunkt zwischen Teilstrecken nicht doppelt übernehmen.
    shapes.push(...(index === 0 ? segmentShapes : segmentShapes.slice(1)))

    const segmentDistance = trip?.summary?.length ?? 0
    segmentDistances.push(segmentDistance)
    totalDistance += segmentDistance
    totalDuration += trip?.summary?.time ?? 0
  }

  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  const elevationPoints = shapes.length > 500
    ? shapes.filter((_, index) =>
        index % Math.ceil(shapes.length / 500) === 0 || index === shapes.length - 1
      )
    : shapes

  const heightUrl = `${valhallaUrl.replace(/\/route$/, '')}/height`
  const heightResponse = await fetchWithTimeout(heightUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      shape: elevationPoints,
      range: true,
      resample_distance: 50,
    }),
  })

  if (!heightResponse.ok) {
    const details = await heightResponse.text()
    throw new Error(`Valhalla konnte das Höhenprofil nicht laden (${heightResponse.status}): ${details}`)
  }

  const heightData = await heightResponse.json() as {
    range_height?: [number, number][]
  }

  const heights = heightData.range_height?.map(([, height]) => height) ?? []
  const elevationGain = heights.length > 1
    ? heights.slice(1).reduce(
        (gain, height, index) => Math.max(0, height - heights[index]) + gain,
        0
      )
    : null

  let waypointElevations: (number | null)[] = points.map(() => null)

  try {
    const waypointHeightResponse = await fetchWithTimeout(heightUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        shape: points,
        range: false,
      }),
    })

    if (waypointHeightResponse.ok) {
      const waypointHeightData = await waypointHeightResponse.json() as {
        height?: (number | null)[]
      }

      waypointElevations = points.map((_, index) => {
        const height = waypointHeightData.height?.[index]
        return typeof height === 'number' ? Math.round(height) : null
      })
    }
  } catch (error) {
    if (signal?.aborted) throw error
    console.warn('Wegpunkthöhen konnten nicht geladen werden:', error)
  }

  return {
    points: shapes,
    summary: {
      distance: totalDistance,
      duration: totalDuration,
      elevationGain: elevationGain === null ? null : Math.round(elevationGain),
      segmentDistances,
      waypointElevations,
    } satisfies ValhallaRouteSummary,
  }
}

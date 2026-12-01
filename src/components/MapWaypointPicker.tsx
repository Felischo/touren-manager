import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { latLngBounds } from 'leaflet'
import type { LatLng, LeafletMouseEvent } from 'leaflet'
import { Copy, MapPin, Trash2 } from 'lucide-react'
import type { Waypoint } from '../types'
import { toUtm } from '../utils/utm'
import { fetchHikingRoute, type RoutePoint, type ValhallaRouteSummary } from '../utils/valhalla'

type MapWaypointPickerProps = {
  waypoints: Waypoint[]
  onChange: (waypoints: Waypoint[]) => void
  readOnly?: boolean
  showWaypointList?: boolean
  onRouteChange?: (summary: ValhallaRouteSummary | null) => void
  language?: 'de' | 'en'
}

function MapClickHandler({ onClick }: { onClick: (point: LatLng) => void }) {
  useMapEvents({ click: (event: LeafletMouseEvent) => onClick(event.latlng) })
  return null
}

function FitWaypoints({ waypoints }: { waypoints: Waypoint[] }) {
  const map = useMap()

  useEffect(() => {
    const coordinates = waypoints
      .filter((waypoint) =>
        Number.isFinite(waypoint.latitude) &&
        Number.isFinite(waypoint.longitude)
      )
      .map((waypoint) => [
        waypoint.latitude as number,
        waypoint.longitude as number,
      ] as [number, number])

    if (coordinates.length === 0) return

    let firstFrame = 0
    let secondFrame = 0

    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        map.invalidateSize({ pan: false })

        if (coordinates.length === 1) {
          map.setView(coordinates[0], 11, { animate: false })
        } else {
          map.fitBounds(latLngBounds(coordinates).pad(0.08), {
            padding: [40, 40],
            maxZoom: 12,
            animate: false,
          })
        }
      })
    })

    return () => {
      window.cancelAnimationFrame(firstFrame)
      window.cancelAnimationFrame(secondFrame)
    }
  }, [map, waypoints])

  return null
}
export function MapWaypointPicker({
  waypoints,
  onChange,
  onRouteChange,
  language = 'de',
  readOnly = false,
  showWaypointList = true,
}: MapWaypointPickerProps) {
  const en = language === 'en'
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [route, setRoute] = useState<RoutePoint[]>([])
  const [routeError, setRouteError] = useState<string | null>(null)
  const [isRouting, setIsRouting] = useState(false)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)

  const routeWaypoints = useMemo(() => waypoints.filter((waypoint) => waypoint.latitude !== undefined && waypoint.longitude !== undefined), [waypoints])

  useEffect(() => {
    const updateOnlineState = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateOnlineState)
    window.addEventListener('offline', updateOnlineState)
    return () => {
      window.removeEventListener('online', updateOnlineState)
      window.removeEventListener('offline', updateOnlineState)
    }
  }, [])

  useEffect(() => {
    if (routeWaypoints.length < 2) {
      setRoute([])
      setRouteError(null)
      onRouteChange?.(null)
      return
    }

    const controller = new AbortController()
    setIsRouting(true)
    setRouteError(null)
    fetchHikingRoute(routeWaypoints.map((waypoint) => ({ lat: waypoint.latitude as number, lon: waypoint.longitude as number })), controller.signal)
      .then((result) => {
        setRoute(result.points)
        onRouteChange?.(result.summary)
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setRoute([])
        onRouteChange?.(null)
        setRouteError(error instanceof Error ? error.message : 'Die Wanderroute konnte nicht berechnet werden.')
      })
      .finally(() => setIsRouting(false))
    return () => controller.abort()
  }, [routeWaypoints, onRouteChange])

  const addWaypoint = (point: LatLng) => {
    const waypoint: Waypoint = {
      id: crypto.randomUUID(),
      name: `${en ? 'Waypoint' : 'Wegpunkt'} ${waypoints.length + 1}`,
      distance: waypoints.length === 0 ? 0 : waypoints[waypoints.length - 1].distance + 1,
      elevation: 0,
      type: waypoints.length === 0 ? 'Start' : 'Camp',
      latitude: point.lat,
      longitude: point.lng,
      utm: toUtm(point.lat, point.lng),
    }
    onChange([...waypoints, waypoint])
    setSelectedId(waypoint.id)
  }

  const copyUtm = async (value: string) => {
    await navigator.clipboard.writeText(value)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700">
      <div className="relative h-64">
        <MapContainer center={[51.2, 10.4]} zoom={5} scrollWheelZoom className="h-full w-full">
          <FitWaypoints waypoints={routeWaypoints} />
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {!readOnly && <MapClickHandler onClick={addWaypoint} />}
          {route.length > 0 && <Polyline positions={route.map((point) => [point.lat, point.lon] as [number, number])} pathOptions={{ color: '#34d399', weight: 5, opacity: 0.85 }} />}
          {routeWaypoints.map((waypoint) => (
            <Marker key={waypoint.id} position={[waypoint.latitude as number, waypoint.longitude as number]} eventHandlers={{ click: () => setSelectedId(waypoint.id) }}>
              <Popup>{waypoint.name}<br />{waypoint.utm}</Popup>
            </Marker>
          ))}
        </MapContainer>
        <div role="status" aria-live="polite" className="pointer-events-none absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-1.5rem)] rounded-md bg-white/95 px-3 py-2 text-[11px] text-black shadow">
          {isRouting
            ? (en ? 'Calculating hiking route ...' : 'Wanderroute wird berechnet ...')
            : routeError ?? (!isOnline
              ? (en ? 'Offline: saved waypoints remain available; map tiles and automatic routing need internet.' : 'Offline: gespeicherte Wegpunkte bleiben verfügbar; Karte und automatische Routenberechnung benötigen Internet.')
              : readOnly
                ? (en ? 'Route overview – read only' : 'Routenübersicht – nur Ansicht')
                : (en ? 'Click the map to add a waypoint' : 'Karte anklicken, um einen Wegpunkt zu setzen'))}
        </div>
      </div>
      {showWaypointList && waypoints.length > 0 && <div className="max-h-40 space-y-1 overflow-y-auto bg-[#111416] p-2">{waypoints.map((waypoint) => <div key={waypoint.id} className={`flex items-center gap-2 rounded-md p-2 ${selectedId === waypoint.id ? 'bg-emerald-500/10' : ''}`}><MapPin size={14} className="shrink-0 text-emerald-400" /><div className="min-w-0 flex-1"><p className="truncate text-xs text-slate-200">{waypoint.name}</p><p className="truncate font-mono text-[10px] text-slate-500">{waypoint.utm ?? (en ? 'No coordinates' : 'Keine Koordinate')}</p></div>{waypoint.utm && <button type="button" onClick={() => copyUtm(waypoint.utm as string)} className="text-slate-500 hover:text-emerald-400" aria-label={en ? 'Copy UTM' : 'UTM kopieren'}><Copy size={13} /></button>}{!readOnly && <button type="button" onClick={() => onChange(waypoints.filter((item) => item.id !== waypoint.id))} className="text-slate-600 hover:text-rose-400" aria-label={en ? 'Delete waypoint' : 'Wegpunkt löschen'}><Trash2 size={13} /></button>}</div>)}</div>}
    </div>
  )
}

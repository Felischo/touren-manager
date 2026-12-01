import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Download, Flag, Mountain, Pencil, Plus, Route, Trash2, TrendingUp, Upload } from 'lucide-react'
import type { Waypoint } from '../types'
import { MapWaypointPicker } from './MapWaypointPicker'
import type { ValhallaRouteSummary } from '../utils/valhalla'
import { createGpx, parseGpx } from '../utils/gpx'
import { formatDistance, formatElevation, type UnitSystem } from '../utils/units'
import { toUtm } from '../utils/utm'

type RoutePlanningProps = {
  expeditionName?: string
  waypoints?: Waypoint[]
  onWaypointsChange?: (waypoints: Waypoint[]) => void
  onDistanceChange?: (distance: number | null) => void
  language?: 'de' | 'en'
  units?: UnitSystem
}

const waypointStyles: Record<Waypoint['type'], string> = {
  Start: 'bg-sky-400',
  Camp: 'bg-amber-400',
  Gipfel: 'bg-emerald-400',
  Ziel: 'bg-rose-400',
}

function isWaypointType(value: FormDataEntryValue | null): value is Waypoint['type'] {
  return value === 'Start' || value === 'Camp' || value === 'Gipfel' || value === 'Ziel'
}

export function RoutePlanning({ expeditionName = 'Routenplanung', waypoints: expeditionWaypoints, onWaypointsChange, onDistanceChange, language = 'de', units = 'metric' }: RoutePlanningProps) {
  const en = language === 'en'
  const [storedWaypoints, setStoredWaypoints] = useState<Waypoint[]>([])
  const waypoints = expeditionWaypoints ?? storedWaypoints
  const [isAdding, setIsAdding] = useState(false)
  const [routeSummary, setRouteSummary] = useState<ValhallaRouteSummary | null>(null)
  const [routeError, setRouteError] = useState<string | null>(null)
  const [editingWaypoint, setEditingWaypoint] = useState<Waypoint | null>(null)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const handleRouteChange = useCallback((summary: ValhallaRouteSummary | null) => {
    setRouteSummary(summary)
    onDistanceChange?.(summary?.distance ?? null)
  }, [onDistanceChange])

  useEffect(() => {
    const updateOnlineState = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateOnlineState)
    window.addEventListener('offline', updateOnlineState)
    return () => {
      window.removeEventListener('online', updateOnlineState)
      window.removeEventListener('offline', updateOnlineState)
    }
  }, [])

  const waypointDistance = useMemo(
    () => waypoints.reduce((maximum, waypoint) => Math.max(maximum, waypoint.distance), 0),
    [waypoints],
  )

  const stats = useMemo(() => ({
    distance: routeSummary?.distance ?? waypointDistance,
    elevation: routeSummary?.elevationGain ?? waypoints.slice(1).reduce((sum, waypoint, index) => Math.max(0, waypoint.elevation - waypoints[index].elevation) + sum, 0),
    days: Math.max(1, Math.ceil((routeSummary?.distance ?? waypointDistance) / 15)),
  }), [routeSummary, waypointDistance, waypoints])

  const saveWaypoints = (next: Waypoint[]) => {
    if (onWaypointsChange) {
      onWaypointsChange(next)
    } else {
      setStoredWaypoints(next)
    }
  }

  const importGpx = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      saveWaypoints(parseGpx(await file.text()))
      setRouteError(null)
    } catch (error) {
      setRouteError(error instanceof Error ? error.message : 'Die GPX-Datei konnte nicht importiert werden.')
    }
  }

  const exportGpx = () => {
    const blob = new Blob([createGpx(waypoints, 'Touren Manager Route')], { type: 'application/gpx+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'touren-manager-route.gpx'
    link.click()
    URL.revokeObjectURL(url)
  }

  const saveWaypoint = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const enteredDistance = Number(data.get('distance'))
    const nextDistance = units === 'imperial' ? enteredDistance / 0.621371 : enteredDistance
    const latitude = Number(data.get('latitude'))
    const longitude = Number(data.get('longitude'))
    const enteredElevation = Number(data.get('elevation'))
    const enteredName = String(data.get('name') ?? '').trim()
    const waypointType = data.get('type')
    if (!enteredName || !Number.isFinite(enteredDistance) || enteredDistance < 0 ||
      !Number.isFinite(enteredElevation) ||
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !isWaypointType(waypointType)) {
      setRouteError(en ? 'Please enter valid waypoint details.' : 'Bitte gib gültige Wegpunktdaten ein.')
      return
    }

    const waypointIndex = editingWaypoint
      ? waypoints.findIndex((waypoint) => waypoint.id === editingWaypoint.id)
      : waypoints.length
    const previousDistance = waypoints[waypointIndex - 1]?.distance
    const nextWaypointDistance = waypoints[waypointIndex + 1]?.distance
    if ((previousDistance !== undefined && nextDistance < previousDistance) ||
      (nextWaypointDistance !== undefined && nextDistance > nextWaypointDistance)) {
      setRouteError(en
        ? 'Waypoint distances must stay in route order. Update adjacent distances before saving.'
        : 'Die Wegpunktdistanzen müssen zur Reihenfolge passen. Passe angrenzende Distanzen zuerst an.')
      return
    }

    const waypoint: Waypoint = {
      id: editingWaypoint?.id ?? crypto.randomUUID(),
      name: enteredName,
      distance: nextDistance,
      elevation: units === 'imperial' ? enteredElevation / 3.28084 : enteredElevation,
      type: waypointType,
      latitude,
      longitude,
      utm: toUtm(latitude, longitude),
    }
    saveWaypoints(editingWaypoint
      ? waypoints.map((item) => item.id === editingWaypoint.id ? waypoint : item)
      : [...waypoints, waypoint])
    setEditingWaypoint(null)
    setIsAdding(false)
    setRouteError(null)
  }

  const moveWaypoint = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= waypoints.length) return
    const reorderedWaypoints = [...waypoints]
    ;[reorderedWaypoints[index], reorderedWaypoints[targetIndex]] = [reorderedWaypoints[targetIndex], reorderedWaypoints[index]]
    saveWaypoints(reorderedWaypoints)
  }

  const openNewWaypointForm = () => {
    setEditingWaypoint(null)
    setIsAdding(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{expeditionName}</p>
          <h1 className="font-display text-3xl font-semibold text-slate-100">{en ? 'Route planning' : 'Routenplanung'}</h1>
          <p className="mt-2 text-sm text-slate-500">{en ? 'Plan stages, waypoints and elevation profiles for your expedition.' : 'Plane Etappen, Wegpunkte und Höhenprofile für deine Expedition.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400"><Upload size={16} /> {en ? 'Import GPX' : 'GPX importieren'}<input type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" onChange={importGpx} className="hidden" /></label>
          <button onClick={exportGpx} disabled={waypoints.every((waypoint) => waypoint.latitude === undefined || waypoint.longitude === undefined)} className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"><Download size={16} /> {en ? 'Export GPX' : 'GPX exportieren'}</button>
          <button onClick={openNewWaypointForm} className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400"><Plus size={17} /> {en ? 'Add waypoint' : 'Wegpunkt hinzufügen'}</button>
        </div>
      </div>
      {routeError && <p className="rounded-lg border border-rose-900/60 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{routeError}</p>}
      {!isOnline && <p role="status" className="rounded-lg border border-amber-900/60 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">{en ? 'Offline mode: saved waypoints and manual editing remain available. Maps and automatic route calculations require internet.' : 'Offline-Modus: Gespeicherte Wegpunkte bleiben verfügbar und bearbeitbar. Karten und automatische Routenberechnung benötigen Internet.'}</p>}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: en ? 'Total distance' : 'Gesamtdistanz', value: formatDistance(stats.distance, units), icon: Route },
          { label: en ? 'Elevation gain' : 'Höhenmeter', value: formatElevation(stats.elevation, units), icon: TrendingUp },
          { label: en ? 'Estimated duration' : 'Geschätzte Dauer', value: `${stats.days} ${en ? (stats.days === 1 ? 'day' : 'days') : (stats.days === 1 ? 'Tag' : 'Tage')}`, icon: Mountain },
        ].map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border border-slate-800 bg-[#151a1c] p-5"><Icon className="text-emerald-400" size={19} /><p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{label}</p><p className="mt-1 font-display text-2xl font-semibold text-slate-100">{value}</p></div>)}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#151a1c]">
          <div className="flex items-center justify-between border-b border-slate-800 p-5"><div><h2 className="font-display text-lg font-semibold">{en ? 'Route map' : 'Routenkarte'}</h2><p className="mt-1 text-xs text-slate-500">{en ? 'Click the map to add waypoints with UTM coordinates' : 'Karte anklicken, um Wegpunkte mit UTM-Koordinaten zu setzen'}</p></div><span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">OpenStreetMap</span></div>
          <div className="p-3"><MapWaypointPicker language={language} waypoints={waypoints} onChange={saveWaypoints} onRouteChange={handleRouteChange} showWaypointList={false} /></div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-semibold">{en ? 'Waypoints' : 'Wegpunkte'}</h2><p className="mt-1 text-xs text-slate-500">{waypoints.length} {waypoints.length === 1 ? (en ? 'point' : 'Punkt') : (en ? 'points' : 'Punkte')} {en ? 'on your route' : 'auf deiner Route'}</p></div><Flag className="text-slate-600" size={19} /></div>
          <div className="mt-5 space-y-1">
            {waypoints.map((waypoint, index) => (
              <div key={waypoint.id} className="flex items-center gap-2 rounded-lg px-2 py-3 hover:bg-slate-800/40">
                <div className="flex flex-col items-center">
                  {index > 0 && <span className="mb-1 h-3 w-px bg-slate-700" />}
                  <span className={`h-2.5 w-2.5 rounded-full ${waypointStyles[waypoint.type]}`} />
                  {index < waypoints.length - 1 && <span className="mt-1 h-3 w-px bg-slate-700" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-300">{waypoint.name}</p>
                  <p className="text-[11px] text-slate-500">{waypoint.type} · {formatElevation(waypoint.elevation, units)}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{formatDistance(waypoint.distance, units)}</span>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" disabled={index === 0} onClick={() => moveWaypoint(index, -1)} className="rounded p-1 text-slate-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-30" aria-label={`${waypoint.name} ${en ? 'move up' : 'nach oben verschieben'}`}><ArrowUp size={14} /></button>
                  <button type="button" disabled={index === waypoints.length - 1} onClick={() => moveWaypoint(index, 1)} className="rounded p-1 text-slate-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-30" aria-label={`${waypoint.name} ${en ? 'move down' : 'nach unten verschieben'}`}><ArrowDown size={14} /></button>
                  <button type="button" onClick={() => { setEditingWaypoint(waypoint); setIsAdding(true) }} className="rounded p-1 text-slate-500 hover:text-emerald-400" aria-label={`${en ? 'Edit' : 'Bearbeiten'}: ${waypoint.name}`}><Pencil size={14} /></button>
                  <button type="button" onClick={() => saveWaypoints(waypoints.filter((item) => item.id !== waypoint.id))} className="rounded p-1 text-slate-500 hover:text-rose-400" aria-label={`${en ? 'Delete' : 'Löschen'}: ${waypoint.name}`}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
          {waypoints.length > 1 && <p className="mt-3 text-xs text-slate-500">{en ? 'After moving a waypoint, review its cumulative distance.' : 'Prüfe nach dem Verschieben eines Wegpunkts die kumulierte Distanz.'}</p>}
        </section>
      </div>

      {isAdding && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4"><form onSubmit={saveWaypoint} className="my-4 w-full max-w-lg rounded-xl border border-slate-700 bg-[#151a1c] p-6 shadow-2xl">
        <h2 className="font-display text-xl font-semibold">{editingWaypoint ? (en ? 'Edit waypoint' : 'Wegpunkt bearbeiten') : (en ? 'Add waypoint' : 'Wegpunkt hinzufügen')}</h2>
        <div className="mt-5 space-y-4">
          <label className="block text-xs text-slate-400">{en ? 'Name' : 'Bezeichnung'}<input required name="name" defaultValue={editingWaypoint?.name ?? ''} maxLength={100} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" placeholder={en ? 'e.g. mountain camp' : 'z. B. Berglager'} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs text-slate-400">{en ? 'Latitude' : 'Breitengrad'}<input required min="-90" max="90" step="any" name="latitude" type="number" defaultValue={editingWaypoint?.latitude ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" /></label>
            <label className="block text-xs text-slate-400">{en ? 'Longitude' : 'Längengrad'}<input required min="-180" max="180" step="any" name="longitude" type="number" defaultValue={editingWaypoint?.longitude ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs text-slate-400">{units === 'imperial' ? 'Distance (mi)' : en ? 'Distance (km)' : 'Distanz (km)'}<input required min="0" step="0.1" name="distance" type="number" defaultValue={editingWaypoint ? (units === 'imperial' ? editingWaypoint.distance * 0.621371 : editingWaypoint.distance) : ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" /></label>
            <label className="block text-xs text-slate-400">{units === 'imperial' ? 'Elevation (ft)' : en ? 'Elevation (m)' : 'Höhe (m)'}<input required min="-12000" max="9000" name="elevation" type="number" defaultValue={editingWaypoint ? (units === 'imperial' ? editingWaypoint.elevation * 3.28084 : editingWaypoint.elevation) : 0} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" /></label>
          </div>
          <label className="block text-xs text-slate-400">{en ? 'Type' : 'Typ'}<select name="type" defaultValue={editingWaypoint?.type ?? 'Camp'} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500"><option value="Camp">{en ? 'Camp' : 'Camp'}</option><option value="Gipfel">{en ? 'Summit' : 'Gipfel'}</option><option value="Start">{en ? 'Start' : 'Start'}</option><option value="Ziel">{en ? 'Finish' : 'Ziel'}</option></select></label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={() => { setIsAdding(false); setEditingWaypoint(null); setRouteError(null) }} className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-200">{en ? 'Cancel' : 'Abbrechen'}</button>
          <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#07100c] hover:bg-emerald-400">{en ? 'Save waypoint' : 'Wegpunkt speichern'}</button>
        </div>
      </form></div>}
    </div>
  )
}

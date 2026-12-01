import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, MapPin, Mountain, Route, Users } from 'lucide-react'
import { MapWaypointPicker } from './MapWaypointPicker'
import type { Expedition, Waypoint } from '../types'
import type { Language } from '../i18n'
import { formatDate } from '../utils/date'
import { formatStoredDistance, type UnitSystem } from '../utils/units'

type ExpeditionOverviewProps = {
  expedition: Expedition
  onBack: () => void
  onWaypointsChange: (waypoints: Waypoint[]) => void
  onDelete: () => void
  language: Language
  units?: UnitSystem
}

export function ExpeditionOverview({ expedition, onBack, onWaypointsChange, onDelete, language, units = 'metric' }: ExpeditionOverviewProps) {
  const en = language === 'en'
  const waypoints = expedition.waypoints ?? []
  const statusStyles = {
    Planung: 'bg-amber-400/10 text-amber-300',
    Bestätigt: 'bg-emerald-400/10 text-emerald-300',
    Abgeschlossen: 'bg-slate-700/70 text-slate-300',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-slate-500 transition hover:text-emerald-400">
          <ArrowLeft size={16} /> {en ? 'Back to overview' : 'Zurück zur Übersicht'}
        </button>
        <button
          onClick={() => {
            const confirmed = window.confirm(en
              ? `Delete the expedition "${expedition.name}" and all of its saved planning data?`
              : `Expedition "${expedition.name}" und alle zugehörigen Planungsdaten löschen?`)
            if (confirmed) onDelete()
          }}
          className="rounded-lg border border-rose-900/60 px-3 py-2 text-xs font-semibold text-rose-400 transition hover:border-rose-500 hover:bg-rose-500/10"
        >
          {en ? 'Delete expedition' : 'Expedition löschen'}
        </button>
      </div>

      <section className="relative min-h-64 overflow-hidden rounded-xl border border-slate-800">
        <div className="absolute inset-0" style={{ backgroundColor: expedition.color ?? '#355e4b' }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d1011] via-[#0d1011]/80 to-transparent" />
        <div className="relative flex min-h-64 flex-col justify-end p-6 sm:p-8">
          <span className={`mb-3 w-fit rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyles[expedition.status]}`}>{expedition.status}</span>
          <h1 className="max-w-2xl font-display text-3xl font-semibold text-slate-100 sm:text-4xl">{expedition.name}</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-400"><MapPin size={15} className="text-emerald-400" />{expedition.region}</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: en ? 'Dates' : 'Zeitraum', value: `${formatDate(expedition.startDate, en ? 'en' : 'de')} – ${formatDate(expedition.endDate, en ? 'en' : 'de')}`, icon: CalendarDays },
          { label: en ? 'Distance' : 'Distanz', value: formatStoredDistance(expedition.distance, units), icon: Route },
          { label: en ? 'Waypoints' : 'Wegpunkte', value: String(waypoints.length), icon: MapPin },
          { label: en ? 'Participants' : 'Teilnehmer', value: String(expedition.participants?.length ?? 0), icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
            <Icon size={18} className="text-emerald-400" />
            <p className="mt-4 text-[10px] uppercase tracking-[0.16em] text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-semibold text-slate-200">{value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-display text-lg font-semibold">{en ? 'Route overview' : 'Routenübersicht'}</h2><p className="mt-1 text-xs text-slate-500">{en ? 'Waypoints and UTM coordinates for this expedition' : 'Wegpunkte und UTM-Koordinaten dieser Expedition'}</p></div>
            <Mountain size={19} className="text-slate-600" />
          </div>
          <MapWaypointPicker language={language} waypoints={waypoints} onChange={onWaypointsChange} readOnly />
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <h2 className="font-display text-lg font-semibold">{en ? 'Expedition status' : 'Expeditionsstatus'}</h2>
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3"><CheckCircle2 size={18} className="text-emerald-400" /><div><p className="text-sm text-slate-300">{en ? 'Expedition created' : 'Expedition angelegt'}</p><p className="text-xs text-slate-500">{en ? 'Basic data is recorded' : 'Grunddaten sind erfasst'}</p></div></div>
            <div className="flex items-center gap-3"><Clock3 size={18} className="text-amber-400" /><div><p className="text-sm text-slate-300">{en ? 'Route planning' : 'Routenplanung'}</p><p className="text-xs text-slate-500">{waypoints.length > 0 ? (en ? 'Waypoints added' : 'Wegpunkte vorhanden') : (en ? 'Not started yet' : 'Noch nicht begonnen')}</p></div></div>
            <div className="flex items-center gap-3 text-slate-600"><CheckCircle2 size={18} /><div><p className="text-sm">{en ? 'Equipment' : 'Ausrüstung'}</p><p className="text-xs">{(expedition.equipmentIds ?? []).length > 0 ? `${expedition.equipmentIds?.length} ${en ? 'items selected' : 'Positionen ausgewählt'}` : (en ? 'Not set up yet' : 'Noch nicht eingerichtet')}</p></div></div>
          </div>
        </section>
      </div>
    </div>
  )
}

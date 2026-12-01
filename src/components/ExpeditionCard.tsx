import { ArrowUpRight, CalendarDays, MapPin, Pencil } from 'lucide-react'
import type { Expedition } from '../types'
import { formatDate } from '../utils/date'
import { formatStoredDistance, type UnitSystem } from '../utils/units'

type ExpeditionCardProps = {
  expedition: Expedition
  onOpen?: (expedition: Expedition) => void
  onEdit?: (expedition: Expedition) => void
  language?: 'de' | 'en'
  units?: UnitSystem
}

export function ExpeditionCard({ expedition, onOpen, onEdit, language = 'de', units = 'metric' }: ExpeditionCardProps) {
  const statusStyles = {
    Planung: 'bg-amber-400/10 text-amber-300',
    Bestätigt: 'bg-emerald-400/10 text-emerald-300',
    Abgeschlossen: 'bg-slate-700/70 text-slate-300',
  }

  return (
    <article
      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-800 bg-[#151a1c] transition hover:border-emerald-500/40"
      onClick={() => onOpen?.(expedition)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onOpen?.(expedition)
      }}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
    >
      <div className="relative h-36 overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundColor: expedition.color ?? '#355e4b' }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#151a1c] via-transparent to-black/20" />
        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyles[expedition.status]}`}>
          {expedition.status}
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">{expedition.name}</h3>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{expedition.region}</p>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onEdit(expedition)
                }}
                aria-label={language === 'de' ? 'Expedition bearbeiten' : 'Edit expedition'}
                title={language === 'de' ? 'Expedition bearbeiten' : 'Edit expedition'}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-500/10 hover:text-emerald-400"
              >
                <Pencil size={16} />
              </button>
            )}
            <ArrowUpRight className="text-slate-600 transition group-hover:text-emerald-400" size={17} />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><CalendarDays size={13} />{formatDate(expedition.startDate, language)} – {formatDate(expedition.endDate, language)}</span>
          <span>{formatStoredDistance(expedition.distance, units)}</span>
        </div>
      </div>
    </article>
  )
}

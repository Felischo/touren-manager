import {
  Backpack,
  BarChart3,
  ChevronDown,
  Compass,
  FileText,
  ForkKnife,
  LayoutDashboard,
  Map,
  Mountain,
  Settings,
} from 'lucide-react'
import type { Language } from '../i18n'
import type { UserProfile } from '../types'

type SidebarProps = {
  activeItem: string
  expeditionOpen: boolean
  language: Language
  onSelect: (item: string) => void
  user: UserProfile
}

const globalNavigation = [
  { label: 'Dashboard', icon: LayoutDashboard, available: true },
  { label: 'Expeditionen', icon: Mountain, available: true },
  { label: 'Ausrüstungsbestand', icon: Backpack, available: true },
]

const expeditionNavigation = [
  { label: 'Übersicht', icon: Mountain, available: true },
  { label: 'Routenplanung', icon: Map, available: true },
  { label: 'Ausrüstung', icon: Backpack, available: true },
  { label: 'Verpflegung', icon: ForkKnife, available: true },
  { label: 'Dokumente', icon: FileText, available: true },
  { label: 'Budget', icon: BarChart3, available: true },
]

export function Sidebar({ activeItem, expeditionOpen, language, onSelect, user }: SidebarProps) {
  const labels = language === 'en'
    ? { Dashboard: 'Dashboard', Expeditionen: 'Expeditions', Ausrüstungsbestand: 'Equipment inventory', Übersicht: 'Overview', Routenplanung: 'Route planning', Ausrüstung: 'Equipment', Verpflegung: 'Food & supplies', Dokumente: 'Documents', Budget: 'Budget', Einstellungen: 'Settings' }
    : { Dashboard: 'Dashboard', Expeditionen: 'Expeditionen', Ausrüstungsbestand: 'Ausrüstungsbestand', Übersicht: 'Übersicht', Routenplanung: 'Routenplanung', Ausrüstung: 'Ausrüstung', Verpflegung: 'Verpflegung', Dokumente: 'Dokumente', Budget: 'Budget', Einstellungen: 'Einstellungen' }
  const renderNavigationItem = ({ label, icon: Icon, available }: typeof globalNavigation[number]) => (
    <button
      key={label}
      className={`group flex min-w-max items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
        activeItem === label
          ? 'bg-emerald-500/10 font-semibold text-emerald-400'
          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
      } ${!available ? 'opacity-70' : ''}`}
      onClick={() => available && onSelect(label)}
      title={!available ? 'Modul folgt in einer späteren Version' : undefined}
    >
      <Icon size={17} />
      <span>{labels[label as keyof typeof labels]}</span>
      {!available && <span className="ml-auto hidden text-[9px] uppercase tracking-wider text-slate-600 lg:inline">Bald</span>}
    </button>
  )

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-slate-800 bg-[#111416] lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <button onClick={() => onSelect('Dashboard')} className="flex items-center gap-3 px-6 py-6 text-left transition hover:opacity-80" aria-label="Zum Dashboard">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-[#0b1110]">
          <Compass size={22} strokeWidth={2.5} />
        </div>
        <div>
          <p className="font-display text-sm font-bold tracking-[0.18em] text-slate-100">TOUREN</p>
          <p className="font-display text-[10px] tracking-[0.3em] text-emerald-400">MANAGER</p>
        </div>
      </button>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:flex-1 lg:space-y-1 lg:px-3">
        {globalNavigation.map(renderNavigationItem)}
        {expeditionOpen && (
          <>
            <p className="hidden px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600 lg:block">{language === 'en' ? 'Active expedition' : 'Aktive Expedition'}</p>
            {expeditionNavigation.map(renderNavigationItem)}
          </>
        )}
      </nav>

      <div className="mt-auto border-t border-slate-800 p-3">
        <button onClick={() => onSelect('Einstellungen')} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-slate-400 transition hover:bg-slate-800/60 hover:text-slate-200">
          <Settings size={17} />
          <span>{labels.Einstellungen}</span>
          <ChevronDown className="ml-auto rotate-[-90deg] text-slate-600" size={14} />
        </button>
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-[#191e20] p-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-700 font-display text-xs font-bold text-amber-100">
            {user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-200">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{language === 'en' ? 'Local profile' : 'Lokales Profil'}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

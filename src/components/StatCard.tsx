import type { LucideIcon } from 'lucide-react'

type StatCardProps = {
  label: string
  value: string
  note: string
  icon: LucideIcon
  accent?: string
}

export function StatCard({ label, value, note, icon: Icon, accent = 'text-emerald-400' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">{label}</p>
        <Icon className={accent} size={19} />
      </div>
      <p className="mt-4 font-display text-3xl font-semibold text-slate-100">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  )
}

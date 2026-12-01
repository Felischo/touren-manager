import { useMemo, useState } from 'react'
import { CircleDollarSign, Plus, Trash2, Wallet } from 'lucide-react'
import type { BudgetEntry, CurrencyCode, Expedition } from '../types'
import { currencyOptions, formatCurrency } from '../utils/currency'

type BudgetManagerProps = {
  expedition: Expedition
  entries: BudgetEntry[]
  onEntriesChange: (entries: BudgetEntry[]) => void
  currency: CurrencyCode
  onCurrencyChange: (currency: CurrencyCode) => void
}

export function BudgetManager({ expedition, entries, onEntriesChange, currency, onCurrencyChange, language = 'de' }: BudgetManagerProps & { language?: 'de' | 'en' }) {
  const en = language === 'en'
  const [isAdding, setIsAdding] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<BudgetEntry['category']>('Transport')
  const [amount, setAmount] = useState('')

  const totalPlanned = useMemo(() => entries.reduce((total, entry) => total + entry.amount, 0), [entries])

  const addEntry = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.'))
    if (!name.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return
    onEntriesChange([...entries, { id: crypto.randomUUID(), name: name.trim(), category, amount: parsedAmount }])
    setName('')
    setAmount('')
    setIsAdding(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{expedition.name}</p><h1 className="font-display text-3xl font-semibold text-slate-100">Budget</h1><p className="mt-2 text-sm text-slate-500">{en ? 'Keep track of all costs and income for this expedition.' : 'Behalte alle Kosten und Einnahmen dieser Expedition im Blick.'}</p></div>
        <div className="flex flex-wrap gap-3">
          <label className="text-xs text-slate-400">{en ? 'Currency' : 'Währung'}
            <select value={currency} onChange={(event) => onCurrencyChange(event.target.value as CurrencyCode)} className="mt-1 block rounded-lg border border-slate-700 bg-[#151a1c] px-3 py-2.5 text-sm text-slate-100">
              {currencyOptions.map((option) => <option key={option.code} value={option.code}>{option.code} · {en ? option.english : option.german}</option>)}
            </select>
            <span className="mt-1 block max-w-56 text-[11px] text-slate-500">{en ? 'Changing currency does not convert existing amounts.' : 'Beim Währungswechsel werden bestehende Beträge nicht umgerechnet.'}</span>
          </label>
          <button onClick={() => setIsAdding(true)} className="mt-auto flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400"><Plus size={17} /> {en ? 'Add entry' : 'Buchung hinzufügen'}</button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5"><Wallet className="text-emerald-400" size={19} /><p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Planned costs' : 'Geplante Kosten'}</p><p className="mt-1 font-display text-2xl font-semibold text-emerald-400">{formatCurrency(totalPlanned, currency, language)}</p></div>
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5"><CircleDollarSign className="text-amber-400" size={19} /><p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Budget entries' : 'Kostenpunkte'}</p><p className="mt-1 font-display text-2xl font-semibold text-slate-100">{entries.length}</p></div>
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5"><CircleDollarSign className="text-sky-400" size={19} /><p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Average' : 'Durchschnitt'}</p><p className="mt-1 font-display text-2xl font-semibold text-slate-100">{formatCurrency(entries.length ? totalPlanned / entries.length : 0, currency, language)}</p></div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="font-display text-lg font-semibold">{en ? 'Budget overview' : 'Budgetübersicht'}</h2><p className="mt-1 text-xs text-slate-500">{entries.length} {en ? 'entries for this expedition' : 'Buchungen für diese Expedition'}</p></div><CircleDollarSign className="text-slate-600" size={20} /></div>
        {entries.length === 0 ? <div className="rounded-lg border border-dashed border-slate-700 bg-[#111416] p-10 text-center"><Wallet className="mx-auto text-slate-600" size={28} /><p className="mt-3 text-sm text-slate-400">{en ? 'No planned costs yet.' : 'Noch keine geplanten Kosten vorhanden.'}</p><p className="mt-1 text-xs text-slate-600">{en ? 'Add transport, accommodation, food, or other costs.' : 'Füge Transport, Unterkunft, Verpflegung oder andere Kosten hinzu.'}</p></div> : <div className="space-y-2">{entries.map((entry) => <div key={entry.id} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111416] p-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/10 text-amber-400"><CircleDollarSign size={15} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm text-slate-200">{entry.name}</p><p className="mt-0.5 text-xs text-slate-500">{entry.category}</p></div><span className="text-sm font-semibold text-amber-400">{formatCurrency(entry.amount, currency, language)}</span><button onClick={() => onEntriesChange(entries.filter((item) => item.id !== entry.id))} className="text-slate-600 hover:text-rose-400" aria-label={`${entry.name} löschen`}><Trash2 size={16} /></button></div>)}</div>}
      </section>

      {isAdding && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"><form onSubmit={addEntry} className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#151a1c] p-6 shadow-2xl"><h2 className="font-display text-xl font-semibold">{en ? 'Add budget entry' : 'Geplante Kosten hinzufügen'}</h2><label className="mt-5 block text-xs text-slate-400">{en ? 'Name' : 'Bezeichnung'}<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" placeholder={en ? 'e.g. train ticket' : 'z. B. Zugticket München – Meran'} /></label><label className="mt-4 block text-xs text-slate-400">{en ? `Amount (${currency})` : `Betrag (${currency})`}<input required min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} type="number" className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" /></label><label className="mt-4 block text-xs text-slate-400">{en ? 'Category' : 'Kategorie'}<select value={category} onChange={(event) => setCategory(event.target.value as BudgetEntry['category'])} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500"><option>Transport</option><option>Unterkunft</option><option>Verpflegung</option><option>Ausrüstung</option><option>Gebühren</option><option>Sonstiges</option></select></label><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setIsAdding(false)} className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-200">{en ? 'Cancel' : 'Abbrechen'}</button><button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#07100c] hover:bg-emerald-400">{en ? 'Save entry' : 'Kosten speichern'}</button></div></form></div>}
    </div>
  )
}

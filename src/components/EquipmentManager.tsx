import { useMemo, useState } from 'react'
import { Check, Package, Plus, Trash2 } from 'lucide-react'
import type { EquipmentItem, Expedition } from '../types'

type EquipmentManagerProps = {
  equipment: EquipmentItem[]
  onEquipmentChange: (equipment: EquipmentItem[]) => void
  expedition?: Expedition
  onExpeditionEquipmentChange?: (equipmentIds: string[]) => void
  packedIds?: string[]
  onPackedChange?: (packedIds: string[]) => void
  language?: 'de' | 'en'
}

export function EquipmentManager({ equipment, onEquipmentChange, expedition, onExpeditionEquipmentChange, packedIds: providedPackedIds, onPackedChange, language = 'de' }: EquipmentManagerProps) {
  const en = language === 'en'
  const categoryOptions = useMemo(() => Array.from(new Set([
    ...equipment.map((item) => item.category),
    ...(en
      ? ['Sleeping', 'Carrying', 'Cooking', 'Safety', 'Clothing', 'Navigation', 'Electronics', 'Hygiene', 'Other']
      : ['Schlafen', 'Tragen', 'Kochen', 'Sicherheit', 'Bekleidung', 'Navigation', 'Elektronik', 'Hygiene', 'Sonstiges']),
  ])), [equipment, en])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Allgemein')
  const [quantity, setQuantity] = useState('1')
  const selectedIds = expedition?.equipmentIds ?? []
  const [localPackedIds, setLocalPackedIds] = useState<string[]>([])
  const packedIds = providedPackedIds ?? localPackedIds
  const categories = useMemo(() => ['Alle', ...Array.from(new Set(equipment.map((item) => item.category)))], [equipment])
  const [filter, setFilter] = useState('Alle')
  const visibleEquipment = equipment.filter((item) => filter === 'Alle' || item.category === filter)
  const selectedEquipment = equipment.filter((item) => selectedIds.includes(item.id))
  const selectedEquipmentByCategory = useMemo(() => selectedEquipment.reduce<Record<string, EquipmentItem[]>>((groups, item) => {
    groups[item.category] = [...(groups[item.category] ?? []), item]
    return groups
  }, {}), [selectedEquipment])

  const setPackedIds = (next: string[]) => {
    setLocalPackedIds(next)
    if (onPackedChange) onPackedChange(next)
  }

  const addEquipment = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    onEquipmentChange([...equipment, {
      id: crypto.randomUUID(),
      name: trimmedName,
      category: category.trim() || 'Allgemein',
      quantity: Math.max(1, Number(quantity) || 1),
    }])
    setName('')
    setQuantity('1')
  }

  const removeEquipment = (id: string) => {
    onEquipmentChange(equipment.filter((item) => item.id !== id))
    if (expedition && onExpeditionEquipmentChange) onExpeditionEquipmentChange(selectedIds.filter((selectedId) => selectedId !== id))
  }

  const toggleForExpedition = (id: string) => {
    if (!onExpeditionEquipmentChange) return
    onExpeditionEquipmentChange(selectedIds.includes(id) ? selectedIds.filter((selectedId) => selectedId !== id) : [...selectedIds, id])
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{expedition ? (en ? 'Expedition folder' : 'Expeditionsordner') : (en ? 'Central inventory' : 'Zentraler Bestand')}</p>
        <h1 className="font-display text-3xl font-semibold text-slate-100">{expedition ? `${en ? 'Equipment for' : 'Ausrüstung für'} ${expedition.name}` : (en ? 'My equipment' : 'Meine Ausrüstung')}</h1>
        <p className="mt-2 text-sm text-slate-500">{expedition ? (en ? 'Choose from your inventory what you want to pack for this expedition.' : 'Wähle aus deinem Bestand aus, was du für diese Expedition einpacken möchtest.') : (en ? 'Manage everything available to you here.' : 'Verwalte hier alles, was dir zur Verfügung steht.')}</p>
      </div>

      {!expedition && (
        <form onSubmit={addEquipment} className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="mb-4 flex items-center gap-2"><Plus size={18} className="text-emerald-400" /><h2 className="font-display text-lg font-semibold">{en ? 'Add equipment' : 'Ausrüstung hinzufügen'}</h2></div>
          <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_110px_auto]">
            <input value={name} onChange={(event) => setName(event.target.value)} required placeholder="z. B. Regenjacke" className="rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
            <input list="equipment-categories" value={category} onChange={(event) => setCategory(event.target.value)} placeholder={en ? 'Category' : 'Kategorie'} className="rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
            <datalist id="equipment-categories">{categoryOptions.map((option) => <option key={option} value={option} />)}</datalist>
            <input value={quantity} onChange={(event) => setQuantity(event.target.value)} type="number" min="1" aria-label="Menge" className="rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
            <button className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400"><Plus size={16} /> {en ? 'Add' : 'Hinzufügen'}</button>
          </div>
        </form>
      )}

      <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-display text-lg font-semibold">{expedition ? (en ? 'Checklist' : 'Checkliste') : (en ? 'Full inventory' : 'Gesamter Bestand')}</h2><p className="mt-1 text-xs text-slate-500">{expedition ? (en ? `${selectedIds.length} of ${equipment.length} items selected` : `${selectedIds.length} von ${equipment.length} Positionen ausgewählt`) : (en ? `${equipment.length} equipment items` : `${equipment.length} Ausrüstungspositionen`)}</p></div>
          <div className="flex flex-wrap gap-2">{categories.map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-md px-2.5 py-1.5 text-xs transition ${filter === item ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'}`}>{item}</button>)}</div>
        </div>
        {visibleEquipment.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{en ? 'No equipment available yet.' : 'Noch keine Ausrüstung vorhanden.'}</p> : <div className="grid gap-2 sm:grid-cols-2">{visibleEquipment.map((item) => {
          const selected = selectedIds.includes(item.id)
          return <div key={item.id} className={`flex items-center gap-3 rounded-lg border p-3 transition ${selected ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800 bg-[#111416]'}`}>
            {expedition ? <button onClick={() => toggleForExpedition(item.id)} aria-label={`${item.name} ${selected ? 'abwählen' : 'auswählen'}`} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${selected ? 'border-emerald-400 bg-emerald-400 text-[#07100c]' : 'border-slate-600 text-transparent'}`}><Check size={15} /></button> : <Package size={18} className="shrink-0 text-emerald-400" />}
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{item.name}</p><p className="mt-0.5 text-xs text-slate-500">{item.category} · Menge {item.quantity}</p></div>
            {!expedition && <button onClick={() => removeEquipment(item.id)} aria-label={`${item.name} löschen`} className="text-slate-600 transition hover:text-rose-400"><Trash2 size={16} /></button>}
          </div>
        })}</div>}
      </section>

      {expedition && selectedEquipment.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="mb-5">
            <h2 className="font-display text-lg font-semibold">{en ? 'Equipment list' : 'Ausrüstungsliste'}</h2>
            <p className="mt-1 text-xs text-slate-500">{en ? 'Your selection for this expedition, grouped by category.' : 'Deine Auswahl für diese Expedition, gegliedert nach Kategorien.'}</p>
          </div>
          <div className="space-y-5">
            {Object.entries(selectedEquipmentByCategory).map(([group, items]) => (
              <div key={group}>
                <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">{group}</h3>
                  <span className="text-[11px] text-slate-600">{items.length} {items.length === 1 ? 'Punkt' : 'Punkte'}</span>
                </div>
                <div className="space-y-2">
                  {items.map((item) => {
                    const packed = packedIds.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        onClick={() => setPackedIds(packedIds.includes(item.id) ? packedIds.filter((id) => id !== item.id) : [...packedIds, item.id])}
                        className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${packed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800 bg-[#111416] hover:border-slate-700'}`}
                      >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${packed ? 'border-emerald-400 bg-emerald-400 text-[#07100c]' : 'border-slate-600 text-transparent'}`}><Check size={13} /></span>
                        <span className={`flex-1 text-sm ${packed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{item.name}</span>
                        <span className="text-xs text-slate-500">Menge {item.quantity}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

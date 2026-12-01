import { useMemo, useState } from 'react'
import { CheckSquare, Coffee, Plus, ShoppingCart, Utensils } from 'lucide-react'
import type { Meal } from '../types'

type MealPlanningProps = {
  expeditionId: string
  meals: Meal[]
  onMealsChange: (meals: Meal[]) => void
  language?: 'de' | 'en'
}

export function MealPlanning({ expeditionId, meals, onMealsChange, language = 'de' }: MealPlanningProps) {
  const en = language === 'en'
  const [isAdding, setIsAdding] = useState(false)

  const shoppingList = useMemo(() => {
    const items = new Map<string, { name: string; count: number }>()

    meals.flatMap((meal) => meal.ingredients).forEach((ingredient) => {
      const name = ingredient.trim()
      if (!name) return

      const key = name.toLocaleLowerCase('de-DE')
      const existing = items.get(key)
      items.set(key, existing ? { ...existing, count: existing.count + 1 } : { name, count: 1 })
    })

    return Array.from(items.values())
  }, [meals])

  const addMeal = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)

    onMealsChange([...meals, {
      id: crypto.randomUUID(),
      expeditionId,
      day: String(data.get('day')),
      title: String(data.get('title')),
      detail: String(data.get('detail')),
      ingredients: String(data.get('ingredients')).split(/[,;\n]/).map((ingredient) => ingredient.trim()).filter(Boolean),
    }])

    setIsAdding(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">
            {en ? 'Expedition planning' : 'Expeditionsplanung'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-slate-100">
            {en ? 'Food & supplies' : 'Verpflegung'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {en ? 'Meals for this expedition only.' : 'Mahlzeiten und Einkaufsliste für diese Expedition.'}
          </p>
        </div>
        <button onClick={() => setIsAdding(true)} className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400">
          <Plus size={17} /> {en ? 'Add meal' : 'Mahlzeit hinzufügen'}
        </button>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <Utensils size={19} className="text-emerald-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Meals' : 'Mahlzeiten'}</p>
          <p className="mt-1 font-display text-2xl font-semibold text-slate-100">{meals.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <ShoppingCart size={19} className="text-amber-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Shopping items' : 'Einkaufsartikel'}</p>
          <p className="mt-1 font-display text-2xl font-semibold text-slate-100">{shoppingList.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <Coffee size={19} className="text-sky-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.16em] text-slate-500">{en ? 'Days with meals' : 'Verpflegungstage'}</p>
          <p className="mt-1 font-display text-2xl font-semibold text-slate-100">{new Set(meals.map((meal) => meal.day)).size}</p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
        <div className="mb-5">
          <h2 className="font-display text-lg font-semibold">{en ? 'Meal plan' : 'Mahlzeitenplan'}</h2>
          <p className="mt-1 text-xs text-slate-500">{en ? 'Only meals assigned to this expedition.' : 'Nur Mahlzeiten dieser Expedition.'}</p>
        </div>
        {meals.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{en ? 'No meals planned yet.' : 'Für diese Expedition sind noch keine Mahlzeiten geplant.'}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {meals.map((meal) => (
              <div key={meal.id} className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#111416] p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400"><Utensils size={17} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">{meal.day}</p>
                    <button onClick={() => onMealsChange(meals.filter((item) => item.id !== meal.id))} className="text-xs text-slate-600 hover:text-rose-400">
                      {en ? 'Remove' : 'Entfernen'}
                    </button>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-200">{meal.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{meal.detail}</p>
                  <p className="mt-2 text-xs text-slate-600">
                    {meal.ingredients.length > 0 ? meal.ingredients.join(' · ') : meal.legacyCalories !== undefined ? `Alte Kalorienangabe: ${meal.legacyCalories} kcal – Zutaten bitte ergänzen` : (en ? 'No ingredients added' : 'Noch keine Zutaten eingetragen')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
        <div className="mb-5 flex items-center gap-2">
          <ShoppingCart size={18} className="text-emerald-400" />
          <div>
            <h2 className="font-display text-lg font-semibold">{en ? 'Shopping list' : 'Einkaufszettel'}</h2>
            <p className="mt-1 text-xs text-slate-500">{en ? 'Combined from this expedition’s meals' : 'Zusammengefasst aus den Mahlzeiten dieser Expedition'}</p>
          </div>
        </div>
        {shoppingList.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">{en ? 'No ingredients added yet.' : 'Noch keine Zutaten eingetragen.'}</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shoppingList.map((item) => (
              <div key={item.name.toLocaleLowerCase('de-DE')} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111416] p-3">
                <CheckSquare size={16} className="text-slate-600" />
                <span className="flex-1 text-sm text-slate-300">{item.name}</span>
                {item.count > 1 && <span className="text-xs text-slate-500">{item.count}×</span>}
              </div>
            ))}
          </div>
        )}
      </section>

      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={addMeal} className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#151a1c] p-6 shadow-2xl">
            <h2 className="font-display text-xl font-semibold">{en ? 'Add meal' : 'Mahlzeit hinzufügen'}</h2>
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs text-slate-400">
                  {en ? 'Day' : 'Tag'}
                  <input required name="day" placeholder={en ? 'e.g. Day 3' : 'z. B. Tag 3'} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
                </label>
                <label className="block text-xs text-slate-400">
                  {en ? 'Meal' : 'Mahlzeit'}
                  <input required name="title" placeholder={en ? 'e.g. Lunch' : 'z. B. Mittagessen'} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
                </label>
              </div>
              <label className="block text-xs text-slate-400">
                {en ? 'Description' : 'Beschreibung'}
                <input required name="detail" placeholder={en ? 'e.g. Couscous with vegetables' : 'z. B. Couscous mit Gemüse'} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
              </label>
              <label className="block text-xs text-slate-400">
                {en ? 'Approximate ingredients' : 'Ungefähre Zutaten'}
                <input required name="ingredients" placeholder={en ? 'e.g. Couscous, vegetables, oil' : 'z. B. Couscous, Gemüse, Öl'} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
                <span className="mt-1 block text-[11px] text-slate-600">{en ? 'Separate ingredients with commas or semicolons.' : 'Mehrere Zutaten mit Komma oder Semikolon trennen.'}</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setIsAdding(false)} className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-200">{en ? 'Cancel' : 'Abbrechen'}</button>
              <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#07100c] hover:bg-emerald-400">{en ? 'Save' : 'Speichern'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
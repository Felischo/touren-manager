import { useState } from 'react'
import { Compass } from 'lucide-react'
import type { UserProfile } from '../types'

export function SetupScreen({ onComplete, error }: { onComplete: (profile: UserProfile) => void; error?: string | null }) {
  const [name, setName] = useState('')
  const [language, setLanguage] = useState<'de' | 'en'>('de')
  const [units, setUnits] = useState<'metric' | 'imperial'>('metric')
  const [skillLevel, setSkillLevel] = useState<UserProfile['skillLevel']>('beginner')

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const profile: UserProfile = {
      name: name.trim(),
      language,
      units,
      skillLevel,
    }
    if (!profile.name) return
    onComplete(profile)
  }

  const en = language === 'en'

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0d1011] px-5 py-8 text-slate-100">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#151a1c] p-8 shadow-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
            <Compass size={24} />
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold">Touren Manager</h1>
            <p className="text-xs text-slate-500">{en ? 'Your tours, organized.' : 'Deine Touren, organisiert.'}</p>
          </div>
        </div>

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-500">
          {en ? 'First setup' : 'Ersteinrichtung'}
        </p>
        <h2 className="font-display text-2xl font-semibold">
          {en ? 'Welcome!' : 'Willkommen!'}
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {en
            ? 'Let’s personalize Touren Manager. You can change these details later in settings.'
            : 'Richte den Touren Manager kurz für dich ein. Du kannst alle Angaben später in den Einstellungen ändern.'}
        </p>
        {error && <p role="alert" className="mt-4 rounded-lg border border-rose-900/60 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="block text-xs text-slate-400">
            {en ? 'Your name' : 'Dein Name'}
            <input
              required
              autoFocus
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={en ? 'Your name' : 'Dein Name'}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block text-xs text-slate-400">
            {en ? 'Language' : 'Sprache'}
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as 'de' | 'en')}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-3 text-sm text-slate-100 outline-none"
            >
              <option value="de">Deutsch</option>
              <option value="en">English</option>
            </select>
          </label>

          <label className="block text-xs text-slate-400">
            {en ? 'Units' : 'Einheiten'}
            <select
              value={units}
              onChange={(event) => setUnits(event.target.value as 'metric' | 'imperial')}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-3 text-sm text-slate-100 outline-none"
            >
              <option value="metric">{en ? 'Metric (km, kg)' : 'Metrisch (km, kg)'}</option>
              <option value="imperial">Imperial (mi, lb)</option>
            </select>
          </label>

          <label className="block text-xs text-slate-400">
            {en ? 'Experience level' : 'Erfahrungsstufe'}
            <select
              value={skillLevel}
              onChange={(event) => setSkillLevel(event.target.value as UserProfile['skillLevel'])}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-3 text-sm text-slate-100 outline-none"
            >
              <option value="beginner">{en ? 'Beginner' : 'Einsteiger'}</option>
              <option value="intermediate">{en ? 'Intermediate' : 'Fortgeschritten'}</option>
              <option value="advanced">{en ? 'Advanced' : 'Erfahren'}</option>
            </select>
          </label>

          <button
            type="submit"
            className="mt-3 flex w-full items-center justify-center rounded-lg bg-emerald-500 py-3 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400"
          >
            {en ? 'Complete setup' : 'Einrichtung abschließen'}
          </button>
        </form>
      </section>
    </main>
  )
}

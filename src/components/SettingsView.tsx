
import { useRef, useState } from 'react'
import { Check, Download, Moon, RotateCcw, Sun, Type, Upload, UserRound } from 'lucide-react'

export type AppTheme = 'dark' | 'light'
export type AppFont = 'manrope' | 'inter' | 'system'
export type AppFontSize = 'small' | 'medium' | 'large'
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced'

type SettingsViewProps = {
  theme: AppTheme
  font: AppFont
  fontSize: AppFontSize
  onThemeChange: (theme: AppTheme) => void
  onFontChange: (font: AppFont) => void
  onFontSizeChange: (fontSize: AppFontSize) => void
  language: 'de' | 'en'
  units: 'metric' | 'imperial'
  name: string
  skillLevel: SkillLevel
  onNameChange: (name: string) => void
  onSkillLevelChange: (level: SkillLevel) => void
  onLanguageChange: (language: 'de' | 'en') => void
  onUnitsChange: (units: 'metric' | 'imperial') => void
  onExportBackup: () => Promise<void>
  onImportBackup: (contents: string) => Promise<void>
  onResetLocalData: () => Promise<void>
}

export function SettingsView({
  theme,
  font,
  fontSize,
  onThemeChange,
  onFontChange,
  onFontSizeChange,
  language,
  units,
  name,
  skillLevel,
  onNameChange,
  onSkillLevelChange,
  onLanguageChange,
  onUnitsChange,
  onExportBackup,
  onImportBackup,
  onResetLocalData,
}: SettingsViewProps) {
  const en = language === 'en'
  const backupInput = useRef<HTMLInputElement>(null)
  const [dataActionError, setDataActionError] = useState('')
  const [isProcessingData, setIsProcessingData] = useState(false)

  const fontOptions: { value: AppFont; label: string; sample: string }[] = [
    { value: 'manrope', label: 'Manrope', sample: en ? 'Modern and clear' : 'Modern und klar' },
    { value: 'inter', label: 'Inter', sample: en ? 'Neutral and versatile' : 'Neutral und vielseitig' },
    { value: 'system', label: en ? 'System font' : 'Systemschrift', sample: en ? 'Native to your device' : 'Nativ für dein Gerät' },
  ]

  const exportBackup = async () => {
    setDataActionError('')
    setIsProcessingData(true)
    try {
      await onExportBackup()
    } catch (error) {
      console.error('Datensicherung fehlgeschlagen:', error)
      setDataActionError(error instanceof Error ? error.message : (en ? 'The backup could not be created.' : 'Die Sicherung konnte nicht erstellt werden.'))
    } finally {
      setIsProcessingData(false)
    }
  }

  const importBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const confirmed = window.confirm(en
      ? 'Importing this backup replaces all current local data, including attached files. Continue?'
      : 'Der Import ersetzt alle aktuellen lokalen Daten einschließlich angehängter Dateien. Möchtest du fortfahren?')
    if (!confirmed) return

    setDataActionError('')
    setIsProcessingData(true)
    try {
      await onImportBackup(await file.text())
    } catch (error) {
      console.error('Datenimport fehlgeschlagen:', error)
      setDataActionError(error instanceof Error ? error.message : (en ? 'The backup could not be imported.' : 'Die Sicherung konnte nicht importiert werden.'))
    } finally {
      setIsProcessingData(false)
    }
  }

  const resetData = async () => {
    const confirmed = window.confirm(en
      ? 'This permanently deletes all expeditions, settings, and attached files from this local app profile. Create a backup first if you may need them later.'
      : 'Dadurch werden alle Expeditionen, Einstellungen und angehängten Dateien aus diesem lokalen App-Profil gelöscht. Erstelle vorher eine Sicherung, falls du sie später noch brauchst.')
    if (!confirmed) return

    setDataActionError('')
    setIsProcessingData(true)
    try {
      await onResetLocalData()
    } catch (error) {
      console.error('Lokale Daten konnten nicht zurückgesetzt werden:', error)
      setDataActionError(error instanceof Error ? error.message : (en ? 'Local data could not be reset.' : 'Lokale Daten konnten nicht zurückgesetzt werden.'))
    } finally {
      setIsProcessingData(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">
          {en ? 'Personalization' : 'Personalisierung'}
        </p>
        <h1 className="font-display text-3xl font-semibold text-slate-100">
          {en ? 'Settings' : 'Einstellungen'}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {en ? 'Customize Touren Manager.' : 'Passe den Touren Manager an.'}
        </p>
      </div>

      <div className="space-y-5">
        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="flex items-start gap-3">
            <UserRound className="mt-0.5 text-emerald-400" size={19} />
            <div>
              <h2 className="font-display text-base font-semibold">{en ? 'Personal profile' : 'Persönliches Profil'}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {en ? 'These details personalize your app.' : 'Diese Angaben passen die Anwendung an dich an.'}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-xs text-slate-400">
              {en ? 'Your name' : 'Dein Name'}
              <input
                value={name}
                onChange={(event) => onNameChange(event.target.value)}
                maxLength={60}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500"
                placeholder={en ? 'Your name' : 'Dein Name'}
              />
            </label>

            <label className="block text-xs text-slate-400">
              {en ? 'Experience level' : 'Erfahrungsstufe'}
              <select
                value={skillLevel}
                onChange={(event) => onSkillLevelChange(event.target.value as SkillLevel)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100"
              >
                <option value="beginner">{en ? 'Beginner' : 'Einsteiger'}</option>
                <option value="intermediate">{en ? 'Intermediate' : 'Fortgeschritten'}</option>
                <option value="advanced">{en ? 'Advanced' : 'Erfahren'}</option>
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="flex items-start gap-3">
            <Sun className="mt-0.5 text-emerald-400" size={19} />
            <div>
              <h2 className="font-display text-base font-semibold">{en ? 'Appearance' : 'Darstellung'}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {en ? 'Choose between dark and light mode.' : 'Wähle zwischen dunkler und heller Oberfläche.'}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {([
              { value: 'dark', label: 'Dark Mode', icon: Moon, description: en ? 'Tactical and easy on the eyes' : 'Taktisch und augenschonend' },
              { value: 'light', label: 'Light Mode', icon: Sun, description: en ? 'Bright and high contrast' : 'Hell und kontrastreich' },
            ] as const).map(({ value, label, icon: Icon, description }) => (
              <button
                key={value}
                onClick={() => onThemeChange(value)}
                className={`flex items-center gap-3 rounded-lg border p-4 text-left transition ${
                  theme === value ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 hover:border-slate-600'
                }`}
              >
                <Icon size={18} className={theme === value ? 'text-emerald-400' : 'text-slate-500'} />
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-200">{label}</span>
                  <span className="mt-1 block text-xs text-slate-500">{description}</span>
                </span>
                {theme === value && <Check size={16} className="text-emerald-400" />}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="flex items-start gap-3">
            <Type className="mt-0.5 text-emerald-400" size={19} />
            <div>
              <h2 className="font-display text-base font-semibold">{en ? 'Typography' : 'Schrift'}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {en ? 'Set font and readability.' : 'Lege Schriftart und Lesbarkeit fest.'}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {fontOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onFontChange(option.value)}
                className={`flex w-full items-center rounded-lg border px-4 py-3 text-left transition ${
                  font === option.value ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 hover:border-slate-600'
                }`}
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-200">{option.label}</span>
                  <span className="mt-1 block text-xs text-slate-500">{option.sample}</span>
                </span>
                {font === option.value && <Check size={16} className="text-emerald-400" />}
              </button>
            ))}
          </div>

          <div className="mt-5 border-t border-slate-800 pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              {en ? 'Font size' : 'Schriftgröße'}
            </p>
            <div className="mt-3 flex gap-2">
              {([
                { value: 'small', label: en ? 'Small' : 'Klein' },
                { value: 'medium', label: en ? 'Default' : 'Standard' },
                { value: 'large', label: en ? 'Large' : 'Groß' },
              ] as const).map((option) => (
                <button
                  key={option.value}
                  onClick={() => onFontSizeChange(option.value)}
                  className={`rounded-md border px-3 py-2 text-xs transition ${
                    fontSize === option.value ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <h2 className="font-display text-base font-semibold">{en ? 'Regional preferences' : 'Regionale Einstellungen'}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-xs text-slate-400">
              {en ? 'Language' : 'Sprache'}
              <select
                value={language}
                onChange={(event) => onLanguageChange(event.target.value as 'de' | 'en')}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100"
              >
                <option value="de">Deutsch</option>
                <option value="en">English</option>
              </select>
            </label>

            <label className="block text-xs text-slate-400">
              {en ? 'Units' : 'Einheiten'}
              <select
                value={units}
                onChange={(event) => onUnitsChange(event.target.value as 'metric' | 'imperial')}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100"
              >
                <option value="metric">{en ? 'Metric (km, kg)' : 'Metrisch (km, kg)'}</option>
                <option value="imperial">{en ? 'Imperial (mi, lb)' : 'Imperial (mi, lb)'}</option>
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="flex items-start gap-3">
            <Download className="mt-0.5 text-emerald-400" size={19} />
            <div>
              <h2 className="font-display text-base font-semibold">{en ? 'Local data and backups' : 'Lokale Daten und Sicherungen'}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {en
                  ? 'Create a portable backup with your expeditions, preferences, and attachments. Import replaces this app profile.'
                  : 'Erstelle eine übertragbare Sicherung mit Expeditionen, Einstellungen und Dateianhängen. Ein Import ersetzt dieses App-Profil.'}
              </p>
            </div>
          </div>
          <input ref={backupInput} type="file" accept=".json,application/json" onChange={importBackup} className="hidden" />
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={isProcessingData} onClick={exportBackup} className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400 disabled:cursor-wait disabled:opacity-60">
              <Download size={16} /> {en ? 'Create backup' : 'Sicherung erstellen'}
            </button>
            <button type="button" disabled={isProcessingData} onClick={() => backupInput.current?.click()} className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-wait disabled:opacity-60">
              <Upload size={16} /> {en ? 'Restore backup' : 'Sicherung importieren'}
            </button>
            <button type="button" disabled={isProcessingData} onClick={resetData} className="flex items-center gap-2 rounded-lg border border-rose-900/70 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:border-rose-500 disabled:cursor-wait disabled:opacity-60">
              <RotateCcw size={16} /> {en ? 'Reset local data' : 'Lokale Daten zurücksetzen'}
            </button>
          </div>
          {dataActionError && <p role="alert" className="mt-4 rounded-lg border border-rose-900/60 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{dataActionError}</p>}
        </section>
      </div>
    </div>
  )
}

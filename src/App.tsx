import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  ClipboardList,
  Clock3,
  FileCheck2,
  Map,
  Menu,
  Plus,
  Search,
  X,
  Languages,
} from 'lucide-react'
import { ExpeditionCard } from './components/ExpeditionCard'
import { Sidebar } from './components/Sidebar'
import { StatCard } from './components/StatCard'
import { RoutePlanning } from './components/RoutePlanning'
import { ExpeditionOverview } from './components/ExpeditionOverview'
import { EquipmentManager } from './components/EquipmentManager'
import { MealPlanning } from './components/MealPlanning'
import { SettingsView, type AppFont, type AppFontSize, type AppTheme } from './components/SettingsView'
import { ExpeditionDocuments } from './components/ExpeditionDocuments'
import { BudgetManager } from './components/BudgetManager'
import type { AppData, BudgetEntry, CurrencyCode, EquipmentItem, Expedition, ExpeditionDocument, ExpeditionParticipant, Meal, UserProfile, Waypoint } from './types'
import { translations, type Language } from './i18n'
import { loadAppData, loadProfile, saveProfile } from './utils/storage'
import { SetupScreen } from './components/SetupScreen'
import { formatDate, isValidIsoDate } from './utils/date'
import { createAppBackup, parseAppBackup, resetAppData, restoreAppBackup } from './utils/backup'
import { deleteAttachments } from './utils/attachments'



function MainApp({ user, onUserChange }: { user: UserProfile; onUserChange: (user: UserProfile) => void }) {
  const [activeItem, setActiveItem] = useState('Dashboard')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExpedition, setEditingExpedition] = useState<Expedition | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedExpeditionId, setSelectedExpeditionId] = useState<string | null>(null)
  const [theme, setTheme] = useState<AppTheme>(() => (localStorage.getItem('expedition-manager-theme') as AppTheme) || 'dark')
  const [font, setFont] = useState<AppFont>(() => (localStorage.getItem('expedition-manager-font') as AppFont) || 'manrope')
  const [fontSize, setFontSize] = useState<AppFontSize>(() => (localStorage.getItem('expedition-manager-font-size') as AppFontSize) || 'medium')
  const [language, setLanguage] = useState<Language>(() => user.language || (localStorage.getItem('expedition-manager-language') as Language) || 'de')
  const [data, setData] = useState<AppData>(loadAppData)
  const latestData = useRef(data)
  latestData.current = data
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved')
  const { expeditions, equipment } = data

  const saveSection = <K extends keyof AppData>(section: K, value: AppData[K]) => {
    setSaveState('saving')
    const nextData = { ...latestData.current, [section]: value }
    latestData.current = nextData
    setData(nextData)

    try {
      localStorage.setItem('touren-manager-data', JSON.stringify(nextData))
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }

  const saveExpeditions = (nextExpeditions: Expedition[]) => saveSection('expeditions', nextExpeditions)
  const saveEquipment = (nextEquipment: EquipmentItem[]) => saveSection('equipment', nextEquipment)
  const savePacked = (expeditionId: string, packedIds: string[]) => saveSection('packedByExpedition', { ...latestData.current.packedByExpedition, [expeditionId]: packedIds })
  const saveMeals = (meals: Meal[]) => saveSection('meals', meals)
  const saveWaypoints = (waypoints: Waypoint[]) => saveSection('waypoints', waypoints)
  const saveDocuments = (expeditionId: string, documents: ExpeditionDocument[]) => saveSection('documentsByExpedition', { ...latestData.current.documentsByExpedition, [expeditionId]: documents })
  const saveBudget = (expeditionId: string, entries: BudgetEntry[]) => saveSection('budgetsByExpedition', { ...latestData.current.budgetsByExpedition, [expeditionId]: entries })

  const upcomingExpeditions = useMemo(() => expeditions.filter((expedition) => expedition.status !== 'Abgeschlossen'), [expeditions])
  const nextExpedition = upcomingExpeditions[0]
  const waypointCount = expeditions.reduce((total, expedition) => total + (expedition.waypoints?.length ?? 0), 0)
  const filteredExpeditions = useMemo(() => expeditions.filter((expedition) => `${expedition.name} ${expedition.region}`.toLowerCase().includes(searchTerm.toLowerCase())), [expeditions, searchTerm])
  const selectedExpedition = expeditions.find((expedition) => expedition.id === selectedExpeditionId)
  const currentExpeditionId = selectedExpedition?.id
  // Einmalige Zuordnung älterer, noch missionsloser Mahlzeiten
  useEffect(() => {
    if (!currentExpeditionId || activeItem !== 'Verpflegung') return

    const currentMeals = latestData.current.meals
    const hasUnassignedMeals = currentMeals.some((meal) => !meal.expeditionId)

    if (!hasUnassignedMeals) return

    saveSection('meals', currentMeals.map((meal) =>
      meal.expeditionId ? meal : { ...meal, expeditionId: currentExpeditionId }
    ))
  }, [activeItem, currentExpeditionId])

  const handleCreateExpedition = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const region = String(formData.get('region') ?? '').trim()
    const startDate = String(formData.get('startDate') ?? '')
    const endDate = String(formData.get('endDate') ?? '')
    const validStart = isValidIsoDate(startDate)
    const validEnd = isValidIsoDate(endDate)

    if (!name || !region || !validStart || !validEnd || endDate < startDate) {
      window.alert(language === 'en'
        ? 'Please enter a name, destination and valid dates. The end date cannot be before the start date.'
        : 'Bitte gib einen Namen, ein Zielgebiet und gültige Datumsangaben ein. Das Enddatum darf nicht vor dem Startdatum liegen.')
      return
    }

    const color = String(formData.get('color') || '#355e4b')

    if (editingExpedition) {
      const currentExpeditions = latestData.current.expeditions
      const updatedExpeditions = currentExpeditions.map((expedition) =>
        expedition.id === editingExpedition.id
          ? { ...expedition, name, region, startDate, endDate, color }
          : expedition
      )
      saveExpeditions(updatedExpeditions)
    } else {
      const newExpedition: Expedition = {
        id: crypto.randomUUID(),
        name,
        region,
        startDate,
        endDate,
        status: 'Planung',
        distance: language === 'en' ? 'Not set' : 'Noch offen',
        currency: 'EUR',
        participants: [],
        color,
        waypoints: [],
        equipmentIds: [],
      }

      saveExpeditions([newExpedition, ...latestData.current.expeditions])
    }

    setIsModalOpen(false)
    setEditingExpedition(null)
  }

  const updateExpeditionWaypoints = (waypoints: Waypoint[]) => {
    if (!selectedExpeditionId) return

    const currentExpeditions = latestData.current.expeditions
    saveExpeditions(currentExpeditions.map((expedition) =>
      expedition.id === selectedExpeditionId ? { ...expedition, waypoints } : expedition
    ))
  }
  const updateExpeditionDistance = useCallback((distance: number | null) => {
    if (!selectedExpeditionId) return

    const nextExpeditions = latestData.current.expeditions.map((expedition) =>
      expedition.id === selectedExpeditionId
        ? {
            ...expedition,
            distance: distance === null
              ? (language === 'en' ? 'Not set' : 'Noch offen')
              : `${distance.toFixed(1)} km`,
          }
        : expedition
    )

    const nextData = { ...latestData.current, expeditions: nextExpeditions }
    latestData.current = nextData
    setData(nextData)

    try {
      localStorage.setItem('touren-manager-data', JSON.stringify(nextData))
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }, [selectedExpeditionId, language])

  const updateExpeditionEquipment = (equipmentIds: string[]) => {
    if (!selectedExpedition) return
    saveExpeditions(expeditions.map((expedition) => expedition.id === selectedExpedition.id ? { ...expedition, equipmentIds } : expedition))
  }

  const updateSelectedExpedition = (changes: Partial<Expedition>) => {
    if (!selectedExpedition) return
    saveExpeditions(latestData.current.expeditions.map((expedition) =>
      expedition.id === selectedExpedition.id ? { ...expedition, ...changes } : expedition
    ))
  }

  const updateExpeditionParticipants = (participants: ExpeditionParticipant[]) => {
    updateSelectedExpedition({ participants })
  }

  const updateExpeditionCurrency = (currency: CurrencyCode) => {
    updateSelectedExpedition({ currency })
  }

  const deleteSelectedExpedition = async () => {
    if (!selectedExpedition) return
    const deletedExpeditionId = selectedExpedition.id
    const currentData = latestData.current
    const removedAttachments = (currentData.documentsByExpedition[deletedExpeditionId] ?? [])
      .flatMap((document) => document.attachmentId ? [document.attachmentId] : [])
    const nextData: AppData = {
      ...currentData,
      expeditions: currentData.expeditions.filter((expedition) => expedition.id !== deletedExpeditionId),
      packedByExpedition: Object.fromEntries(
        Object.entries(currentData.packedByExpedition).filter(([id]) => id !== deletedExpeditionId)
      ),
      meals: currentData.meals.filter((meal) => meal.expeditionId !== deletedExpeditionId),
      documentsByExpedition: Object.fromEntries(
        Object.entries(currentData.documentsByExpedition).filter(([id]) => id !== deletedExpeditionId)
      ),
      budgetsByExpedition: Object.fromEntries(
        Object.entries(currentData.budgetsByExpedition).filter(([id]) => id !== deletedExpeditionId)
      ),
    }

    try {
      localStorage.setItem('touren-manager-data', JSON.stringify(nextData))
    } catch (error) {
      console.error('Expedition konnte nicht gelöscht werden:', error)
      setSaveState('error')
      window.alert(language === 'en'
        ? 'The expedition could not be deleted because local storage is unavailable.'
        : 'Die Expedition konnte nicht gelöscht werden, da der lokale Speicher nicht verfügbar ist.')
      return
    }

    latestData.current = nextData
    setData(nextData)
    setSaveState('saved')
    setSelectedExpeditionId(null)
    setActiveItem('Dashboard')

    try {
      await deleteAttachments(removedAttachments)
    } catch (error) {
      console.error('Dateianhänge konnten nicht vollständig entfernt werden:', error)
      window.alert(language === 'en'
        ? 'The expedition was deleted, but one or more local attachments could not be removed.'
        : 'Die Expedition wurde gelöscht, aber mindestens ein lokaler Dateianhang konnte nicht entfernt werden.')
    }
  }

  const updateTheme = (value: AppTheme) => {
    setTheme(value)
    localStorage.setItem('expedition-manager-theme', value)
  }

  const updateFont = (value: AppFont) => {
    setFont(value)
    localStorage.setItem('expedition-manager-font', value)
  }

  const updateFontSize = (value: AppFontSize) => {
    setFontSize(value)
    localStorage.setItem('expedition-manager-font-size', value)
  }

  const appearanceClass = theme === 'light' ? 'theme-light' : 'theme-dark'
  const fontClass = `font-${font}`
  const fontSizeClass = `font-size-${fontSize}`
  const t = translations[language]
  const activeLabel: Record<string, string> = language === 'en'
    ? { Dashboard: 'Dashboard', Expeditionen: 'Expeditions', Ausrüstungsbestand: 'Equipment inventory', Übersicht: 'Overview', Routenplanung: 'Route planning', Ausrüstung: 'Equipment', Verpflegung: 'Food & supplies', Dokumente: 'Documents', Budget: 'Budget', Einstellungen: 'Settings', 'Mein Profil': 'My profile' }
    : { Dashboard: 'Dashboard', Expeditionen: 'Expeditionen', Ausrüstungsbestand: 'Ausrüstungsbestand', Übersicht: 'Übersicht', Routenplanung: 'Routenplanung', Ausrüstung: 'Ausrüstung', Verpflegung: 'Verpflegung', Dokumente: 'Dokumente', Budget: 'Budget', Einstellungen: 'Einstellungen', 'Mein Profil': 'Mein Profil' }
  const currentDateLabel = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
  const timeGreeting = (() => {
    const hour = new Date().getHours()
    if (hour < 10) return language === 'en' ? 'Good morning' : 'Guten Morgen'
    if (hour < 12) return language === 'en' ? 'Good late morning' : 'Guten Vormittag'
    if (hour < 14) return language === 'en' ? 'Lunchtime' : 'Mahlzeit'
    if (hour < 18) return language === 'en' ? 'Good afternoon' : 'Guten Nachmittag'
    if (hour < 20) return language === 'en' ? 'Good evening' : 'Guten Abend'
    return language === 'en' ? 'Good night' : 'Gute Nacht'
  })()
  const updateLanguage = (value: Language) => {
    setLanguage(value)
    onUserChange({ ...user, language: value })
  }

  const updateUnits = (value: UserProfile['units']) => {
    onUserChange({ ...user, units: value })
  }

  const updateName = (value: string) => {
    onUserChange({ ...user, name: value })
  }

  const updateSkillLevel = (value: UserProfile['skillLevel']) => {
    onUserChange({ ...user, skillLevel: value })
  }

  const exportBackup = async () => {
    const backup = await createAppBackup(user, latestData.current, { theme, font, fontSize })
    const url = URL.createObjectURL(backup)
    const link = document.createElement('a')
    link.href = url
    link.download = `touren-manager-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const importBackup = async (contents: string) => {
    await restoreAppBackup(parseAppBackup(contents))
    window.location.reload()
  }

  const resetLocalData = async () => {
    await resetAppData()
    window.location.reload()
  }

  return (
    <div className={`${appearanceClass} ${fontClass} ${fontSizeClass} min-h-screen bg-[#0d1011] text-slate-100`}>
      <div className="flex min-h-screen">
        <div className={`${isSidebarOpen ? 'fixed inset-0 z-30 block' : 'hidden'} lg:relative lg:block`}>
          <div className="absolute inset-0 bg-black/70 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
          <div className="relative h-full"><Sidebar activeItem={activeItem} expeditionOpen={Boolean(selectedExpedition)} language={language} user={user} onSelect={(item) => { setSelectedExpeditionId(item === 'Dashboard' || item === 'Expeditionen' || item === 'Ausrüstungsbestand' ? null : selectedExpeditionId); setActiveItem(item); setIsSidebarOpen(false) }} /></div>
        </div>

        <main className="min-w-0 flex-1">
          <header className="flex h-16 items-center justify-between border-b border-slate-800 px-5 sm:px-8">
            <button className="text-slate-400 lg:hidden" onClick={() => setIsSidebarOpen(true)} aria-label="Menü öffnen"><Menu size={21} /></button>
            <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><span className="text-slate-700">{t.workspace}</span><span>/</span><span className="text-slate-300">{activeLabel[activeItem] ?? activeItem}</span></div>
            <div className="relative ml-auto flex items-center gap-4">
              {isSearchOpen && <input autoFocus value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder={t.search} className="w-48 rounded-md border border-slate-700 bg-[#151a1c] px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-emerald-500" />}
              <button onClick={() => setIsSearchOpen((open) => !open)} className="text-slate-500 transition hover:text-slate-200" aria-label="Suchen"><Search size={18} /></button>
              <label className="flex items-center gap-1.5 text-xs text-slate-500" title={language === 'en' ? 'Language' : 'Sprache'}><Languages size={16} /><select value={language} onChange={(event) => updateLanguage(event.target.value as Language)} aria-label={language === 'en' ? 'Language' : 'Sprache'} className="cursor-pointer appearance-none bg-transparent font-semibold text-slate-400 outline-none"><option value="de">DE</option><option value="en">EN</option></select></label>
              <span className={`hidden text-xs xl:inline ${saveState === 'error' ? 'text-rose-400' : saveState === 'saving' ? 'text-amber-400' : 'text-slate-500'}`}>{saveState === 'error' ? (language === 'en' ? 'Save failed' : 'Speichern fehlgeschlagen') : saveState === 'saving' ? (language === 'en' ? 'Saving ...' : 'Speichert ...') : (language === 'en' ? 'All tours saved' : 'Alle Touren gespeichert')}</span><button onClick={() => setIsNotificationsOpen((open) => !open)} className="relative text-slate-500 transition hover:text-slate-200" aria-label={language === 'en' ? 'Notifications' : 'Benachrichtigungen'}><Bell size={18} /><span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-emerald-400" /></button>
              {isNotificationsOpen && <div className="absolute right-0 top-9 z-20 w-64 rounded-lg border border-slate-700 bg-[#151a1c] p-4 shadow-xl"><p className="text-xs font-semibold text-slate-200">{language === 'en' ? 'Notifications' : 'Benachrichtigungen'}</p><p className="mt-2 text-xs text-slate-500">{language === 'en' ? 'No new notifications.' : 'Keine neuen Benachrichtigungen.'}</p></div>}
            </div>
          </header>

          <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                {selectedExpedition ? (
                  <>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{language === 'en' ? 'Active expedition' : 'Aktive Expedition'}</p>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-100 sm:text-4xl">{selectedExpedition.name}</h1>
                    <p className="mt-2 text-sm text-slate-500">{selectedExpedition.region} · {formatDate(selectedExpedition.startDate, language)} – {formatDate(selectedExpedition.endDate, language)}</p>
                  </>
                ) : (
                  <>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{currentDateLabel}</p>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-100 sm:text-4xl">{timeGreeting}, {user.name}<span className="text-emerald-400">.</span></h1>
                    <p className="mt-2 text-sm text-slate-500">{t.ready}</p>
                  </>
                )}
              </div>
              {!selectedExpedition &&               <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400"><Plus size={17} /> {t.newExpedition}</button>}
            </div>

            {activeItem === 'Einstellungen' ? (
              <SettingsView
                theme={theme}
                font={font}
                fontSize={fontSize}
                language={language}
                units={user.units}
                name={user.name}
                skillLevel={user.skillLevel}
                onNameChange={updateName}
                onSkillLevelChange={updateSkillLevel}
                onThemeChange={updateTheme}
                onFontChange={updateFont}
                onFontSizeChange={updateFontSize}
                onLanguageChange={updateLanguage}
                onUnitsChange={updateUnits}
                onExportBackup={exportBackup}
                onImportBackup={importBackup}
                onResetLocalData={resetLocalData}
              />
            ) : selectedExpedition && activeItem === 'Dokumente' ? (
              <ExpeditionDocuments
                language={language}
                units={user.units}
                expedition={selectedExpedition}
                documents={data.documentsByExpedition[selectedExpedition.id] ?? []}
                onDocumentsChange={(documents) => saveDocuments(selectedExpedition.id, documents)}
                participants={selectedExpedition.participants ?? []}
                onParticipantsChange={updateExpeditionParticipants}
                equipment={equipment}
                packedIds={data.packedByExpedition[selectedExpedition.id] ?? []}
                meals={data.meals.filter((meal) => meal.expeditionId === selectedExpedition.id)}
                budgetEntries={data.budgetsByExpedition[selectedExpedition.id] ?? []}
                currency={selectedExpedition.currency ?? 'EUR'}
              />
            ) : selectedExpedition && activeItem === 'Budget' ? (
              <BudgetManager
                language={language}
                expedition={selectedExpedition}
                entries={data.budgetsByExpedition[selectedExpedition.id] ?? []}
                onEntriesChange={(entries) => saveBudget(selectedExpedition.id, entries)}
                currency={selectedExpedition.currency ?? 'EUR'}
                onCurrencyChange={updateExpeditionCurrency}
              />
            ) : selectedExpedition && activeItem === 'Routenplanung' ? (
              <RoutePlanning
                language={language}
                units={user.units}
                expeditionName={selectedExpedition.name}
                waypoints={selectedExpedition.waypoints ?? []}
                onWaypointsChange={updateExpeditionWaypoints}
                onDistanceChange={updateExpeditionDistance}
              />
            ) : selectedExpedition && activeItem === 'Ausrüstung' ? (
              <EquipmentManager
                language={language}
                equipment={equipment}
                onEquipmentChange={saveEquipment}
                expedition={selectedExpedition}
                packedIds={data.packedByExpedition[selectedExpedition.id] ?? []}
                onPackedChange={(packedIds) => savePacked(selectedExpedition.id, packedIds)}
                onExpeditionEquipmentChange={updateExpeditionEquipment}
              />
            ) : selectedExpedition && activeItem === 'Verpflegung' ? (
              <MealPlanning
                language={language}
                expeditionId={selectedExpedition.id}
                meals={data.meals.filter((meal) => meal.expeditionId === selectedExpedition.id)}
                onMealsChange={(missionMeals) => saveMeals([
                  ...latestData.current.meals.filter((meal) => meal.expeditionId !== selectedExpedition.id),
                  ...missionMeals,
                ])}
              />
            ) : selectedExpedition && activeItem !== 'Dashboard' && activeItem !== 'Expeditionen' ? (
              <ExpeditionOverview
                expedition={selectedExpedition}
                onBack={() => {
                  setSelectedExpeditionId(null)
                  setActiveItem('Expeditionen')
                }}
                onWaypointsChange={updateExpeditionWaypoints}
                onDelete={deleteSelectedExpedition}
                language={language}
                units={user.units}
              />
            ) : activeItem === 'Ausrüstungsbestand' ? (
              <EquipmentManager language={language} equipment={equipment} onEquipmentChange={saveEquipment} />
            ) : activeItem === 'Routenplanung' ? (
              <RoutePlanning language={language} units={user.units} waypoints={data.waypoints} onWaypointsChange={saveWaypoints} />
            ) : activeItem === 'Expeditionen' ? (
              <section><div className="mb-4"><h2 className="font-display text-lg font-semibold">{language === 'en' ? 'All expeditions' : 'Alle Expeditionen'}</h2><p className="mt-1 text-xs text-slate-500">{filteredExpeditions.length} {language === 'en' ? 'expeditions in your overview' : 'Expeditionen in deiner Übersicht'}</p></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredExpeditions.map((expedition) => <ExpeditionCard key={expedition.id} expedition={expedition} language={language} units={user.units} onOpen={(item) => { setSelectedExpeditionId(item.id); setActiveItem('Übersicht') }} onEdit={(item) => { setEditingExpedition(item); setIsModalOpen(true) }} />)}</div></section>
            ) : activeItem !== 'Dashboard' ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-[#151a1c] p-10 text-center">
                <ClipboardList className="mx-auto text-emerald-500" size={30} />
                <h2 className="mt-4 font-display text-xl font-semibold">{activeItem}</h2>
                <p className="mt-2 text-sm text-slate-500">{language === 'en' ? 'This module is prepared and will be expanded in a later version.' : 'Dieses Modul ist vorbereitet und wird in einer späteren Version ausgebaut.'}</p>
              </div>
            ) : (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label={t.activeExpeditions} value={String(upcomingExpeditions.length)} note={t.inPlanning} icon={Map} />
                  <StatCard label={t.plannedTours} value={String(expeditions.length)} note={t.totalOverview} icon={ClipboardList} />
                  <StatCard label={t.nextStart} value={nextExpedition ? formatDate(nextExpedition.startDate, language) : '—'} note={nextExpedition?.name ?? t.noExpedition} icon={Clock3} accent="text-amber-400" />
                  <StatCard label={t.waypoints} value={String(waypointCount)} note={t.savedWaypoints} icon={FileCheck2} accent="text-sky-400" />
                </section>

                <section className="mt-10">
                  <div className="mb-4 flex items-center justify-between">
                    <div><h2 className="font-display text-lg font-semibold">{t.yourExpeditions}</h2><p className="mt-1 text-xs text-slate-500">{t.overviewDescription}</p></div>
                    <button onClick={() => setActiveItem('Expeditionen')} className="text-xs font-semibold text-emerald-400 transition hover:text-emerald-300">{t.showAll} <span className="ml-1">→</span></button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{expeditions.slice(0, 3).map((expedition) => <ExpeditionCard key={expedition.id} expedition={expedition} language={language} units={user.units} onOpen={(item) => { setSelectedExpeditionId(item.id); setActiveItem('Übersicht') }} onEdit={(item) => { setEditingExpedition(item); setIsModalOpen(true) }} />)}</div>
                </section>

                {expeditions.length === 0 && <section className="mt-10 rounded-xl border border-dashed border-slate-700 bg-[#151a1c] p-10 text-center">
                  <ClipboardList className="mx-auto text-emerald-500" size={30} />
                  <h2 className="mt-4 font-display text-xl font-semibold">
                    {language === 'en' ? 'Your expedition workspace is ready' : 'Dein Expeditionsbereich ist bereit'}
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    {language === 'en'
                      ? 'Create your first expedition to get started. Your tours will appear here.'
                      : 'Lege deine erste Expedition an. Deine Touren erscheinen anschließend hier.'}
                  </p>
                  <button onClick={() => setIsModalOpen(true)} className="mt-5 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400">
                    {t.newExpedition}
                  </button>
                </section>}
              </>
            )}
          </div>
        </main>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-4 w-full max-w-lg rounded-xl border border-slate-700 bg-[#151a1c] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-emerald-500">{editingExpedition ? (language === 'en' ? 'EDIT EXPEDITION' : 'EXPEDITION BEARBEITEN') : t.newTour}</p>
                <h2 className="mt-1 font-display text-xl font-semibold">{editingExpedition ? (language === 'en' ? 'Edit expedition' : 'Expedition bearbeiten') : t.createExpedition}</h2>
              </div>
              <button onClick={() => { setIsModalOpen(false); setEditingExpedition(null) }} className="text-slate-500 hover:text-slate-200" aria-label={language === 'en' ? 'Close dialog' : 'Dialog schließen'}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateExpedition} className="mt-6 space-y-4">
              <label className="block text-xs text-slate-400">
                {t.name}
                <input required name="name" defaultValue={editingExpedition?.name ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
              </label>

              <label className="block text-xs text-slate-400">
                {t.destination}
                <input required name="region" defaultValue={editingExpedition?.region ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" placeholder={language === 'en' ? 'Region or country' : 'Region oder Land'} />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs text-slate-400">
                  {t.start}
                  <input required name="startDate" type="date" defaultValue={editingExpedition?.startDate ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500"
                    onChange={(event) => {
                      const startInput = event.currentTarget
                      const endInput = startInput.form?.elements.namedItem('endDate') as HTMLInputElement | null
                      if (endInput) {
                        endInput.min = startInput.value
                        if (endInput.value && endInput.value < startInput.value) endInput.value = ''
                      }
                    }}
                  />
                </label>

                <label className="block text-xs text-slate-400">
                  {t.end}
                  <input required name="endDate" type="date" min={editingExpedition?.startDate} defaultValue={editingExpedition?.endDate ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
                </label>
              </div>

              <fieldset>
                <legend className="mb-2 text-xs text-slate-400">{language === 'en' ? 'Tour colour' : 'Tourfarbe'}</legend>
                <div className="flex flex-wrap gap-3">
                  <label aria-label={language === 'en' ? 'Forest green' : 'Waldgrün'} className="cursor-pointer">
                    <input type="radio" name="color" value="#355e4b" defaultChecked={(editingExpedition?.color ?? '#355e4b') === '#355e4b'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#355e4b] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                  <label aria-label={language === 'en' ? 'Olive' : 'Olivgrün'} className="cursor-pointer">
                    <input type="radio" name="color" value="#777a3b" defaultChecked={editingExpedition?.color === '#777a3b'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#777a3b] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                  <label aria-label={language === 'en' ? 'Teal' : 'Petrol'} className="cursor-pointer">
                    <input type="radio" name="color" value="#236b70" defaultChecked={editingExpedition?.color === '#236b70'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#236b70] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                  <label aria-label={language === 'en' ? 'Blue' : 'Blau'} className="cursor-pointer">
                    <input type="radio" name="color" value="#315a83" defaultChecked={editingExpedition?.color === '#315a83'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#315a83] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                  <label aria-label={language === 'en' ? 'Purple' : 'Violett'} className="cursor-pointer">
                    <input type="radio" name="color" value="#66517a" defaultChecked={editingExpedition?.color === '#66517a'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#66517a] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                  <label aria-label={language === 'en' ? 'Burgundy' : 'Bordeaux'} className="cursor-pointer">
                    <input type="radio" name="color" value="#854b4b" defaultChecked={editingExpedition?.color === '#854b4b'} className="peer sr-only" />
                    <span className="block h-9 w-9 rounded-full border-2 border-transparent bg-[#854b4b] ring-offset-2 ring-offset-[#151a1c] peer-checked:border-white peer-checked:ring-2 peer-checked:ring-emerald-400" />
                  </label>
                </div>
              </fieldset>

              <p className="rounded-lg border border-slate-800 bg-[#111416] p-3 text-xs text-slate-500">{t.waypointHint}</p>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => { setIsModalOpen(false); setEditingExpedition(null) }} className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-200">{t.cancel}</button>
                <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#07100c] hover:bg-emerald-400">{editingExpedition ? (language === 'en' ? 'Save changes' : 'Änderungen speichern') : t.saveExpedition}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}


function App() {
  const [user, setUser] = useState<UserProfile | null>(() => loadProfile())
  const [setupError, setSetupError] = useState<string | null>(null)

  const completeSetup = (profile: UserProfile) => {
    try {
      saveProfile(profile)
      setUser(profile)
      setSetupError(null)
    } catch {
      setSetupError('Die Einrichtung konnte nicht lokal gespeichert werden. Bitte prüfe den verfügbaren Speicherplatz.')
    }
  }

  const updateProfile = (profile: UserProfile) => {
    saveProfile(profile)
    setUser(profile)
  }

  return user
    ? <MainApp user={user} onUserChange={updateProfile} />
    : <SetupScreen onComplete={completeSetup} error={setupError} />
}

export default App

import { useMemo, useRef, useState } from 'react'
import { Check, Download, FileText, Plus, Trash2, Upload, Users } from 'lucide-react'
import type {
  BudgetEntry,
  CurrencyCode,
  EquipmentItem,
  Expedition,
  ExpeditionDocument,
  ExpeditionParticipant,
  Meal,
} from '../types'
import { deleteAttachment, getAttachment, saveAttachment, validateAttachment } from '../utils/attachments'
import { MissionBrief } from './MissionBrief'
import type { UnitSystem } from '../utils/units'

type ExpeditionDocumentsProps = {
  expedition: Expedition
  documents: ExpeditionDocument[]
  onDocumentsChange: (documents: ExpeditionDocument[]) => void
  participants: ExpeditionParticipant[]
  onParticipantsChange: (participants: ExpeditionParticipant[]) => void
  equipment: EquipmentItem[]
  packedIds: string[]
  meals: Meal[]
  budgetEntries: BudgetEntry[]
  currency: CurrencyCode
  units: UnitSystem
  language: 'de' | 'en'
}

export function ExpeditionDocuments({
  expedition,
  documents,
  onDocumentsChange,
  participants,
  onParticipantsChange,
  equipment,
  packedIds,
  meals,
  budgetEntries,
  currency,
  units,
  language,
}: ExpeditionDocumentsProps) {
  const en = language === 'en'
  const fileInput = useRef<HTMLInputElement>(null)
  const [isAddingDocument, setIsAddingDocument] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<ExpeditionDocument['category']>('Reise')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [participantName, setParticipantName] = useState('')
  const [participantRole, setParticipantRole] = useState('')
  const [error, setError] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const completedCount = useMemo(() => documents.filter((document) => document.completed).length, [documents])

  const addParticipant = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = participantName.trim()
    if (!trimmedName) return
    onParticipantsChange([...participants, {
      id: crypto.randomUUID(),
      name: trimmedName,
      role: participantRole.trim() || undefined,
    }])
    setParticipantName('')
    setParticipantRole('')
  }

  const addDocument = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim() || selectedFile?.name || ''
    if (!trimmedName) return

    setError('')
    setIsProcessing(true)
    const id = crypto.randomUUID()
    try {
      let attachmentId: string | undefined
      if (selectedFile) {
        const validationError = validateAttachment(selectedFile)
        if (validationError) throw new Error(validationError)
        attachmentId = crypto.randomUUID()
        await saveAttachment(attachmentId, selectedFile)
      }

      onDocumentsChange([...documents, {
        id,
        name: trimmedName,
        category,
        uploadedAt: new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE').format(new Date()),
        completed: false,
        attachmentId,
      }])
      setName('')
      setCategory('Reise')
      setSelectedFile(null)
      if (fileInput.current) fileInput.current.value = ''
      setIsAddingDocument(false)
    } catch (cause) {
      console.error('Dokument konnte nicht gespeichert werden:', cause)
      setError(cause instanceof Error ? cause.message : (en ? 'The document could not be saved.' : 'Das Dokument konnte nicht gespeichert werden.'))
    } finally {
      setIsProcessing(false)
    }
  }

  const downloadAttachment = async (document: ExpeditionDocument) => {
    if (!document.attachmentId) return
    setError('')
    try {
      const attachment = await getAttachment(document.attachmentId)
      if (!attachment) throw new Error(en ? 'The attached file is missing from local storage.' : 'Die angehängte Datei fehlt im lokalen Speicher.')
      const url = URL.createObjectURL(attachment.blob)
      const link = window.document.createElement('a')
      link.href = url
      link.download = attachment.name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (cause) {
      console.error('Dokument konnte nicht geöffnet werden:', cause)
      setError(cause instanceof Error ? cause.message : (en ? 'The file could not be opened.' : 'Die Datei konnte nicht geöffnet werden.'))
    }
  }

  const removeDocument = async (document: ExpeditionDocument) => {
    setError('')
    setIsProcessing(true)
    try {
      if (document.attachmentId) await deleteAttachment(document.attachmentId)
      onDocumentsChange(documents.filter((item) => item.id !== document.id))
    } catch (cause) {
      console.error('Dokument konnte nicht gelöscht werden:', cause)
      setError(cause instanceof Error ? cause.message : (en ? 'The document could not be deleted.' : 'Das Dokument konnte nicht gelöscht werden.'))
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleCompleted = (document: ExpeditionDocument) => {
    onDocumentsChange(documents.map((item) =>
      item.id === document.id ? { ...item, completed: !item.completed } : item
    ))
  }

  const createPdf = async () => {
    try {
      if (!window.tourenManager) {
        window.print()
        return
      }
      const result = await window.tourenManager.saveMissionBriefPdf()
      if (result.success) {
        window.alert(en ? 'PDF saved successfully.' : 'PDF wurde erfolgreich gespeichert.')
      }
    } catch (cause) {
      console.error('PDF-Export fehlgeschlagen:', cause)
      window.alert(en ? 'PDF could not be saved.' : 'PDF konnte nicht gespeichert werden.')
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-500">{expedition.name}</p>
          <h1 className="font-display text-3xl font-semibold text-slate-100">{en ? 'Mission Brief' : 'Mission Brief'}</h1>
          <p className="mt-2 text-sm text-slate-500">{en ? 'A print-ready expedition dossier, compiled from your saved plan.' : 'Ein druckfertiges Expeditionsdossier aus deinen gespeicherten Planungsdaten.'}</p>
        </div>
        <button type="button" onClick={createPdf} className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#07100c] transition hover:bg-emerald-400">
          <Download size={16} /> {en ? 'Create PDF' : 'PDF erstellen'}
        </button>
      </header>

      <MissionBrief
        expedition={expedition}
        documents={documents}
        participants={participants}
        equipment={equipment}
        packedIds={packedIds}
        meals={meals}
        budgetEntries={budgetEntries}
        currency={currency}
        language={language}
        units={units}
      />

      {error && <p role="alert" className="rounded-lg border border-rose-900/60 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="mb-5 flex items-start gap-3">
            <Users className="mt-0.5 text-emerald-400" size={19} />
            <div>
              <h2 className="font-display text-lg font-semibold">{en ? 'Expedition team' : 'Teilnehmer'}</h2>
              <p className="mt-1 text-xs text-slate-500">{en ? 'Names and optional roles appear in the Mission Brief.' : 'Namen und optionale Rollen erscheinen im Mission Brief.'}</p>
            </div>
          </div>
          <form onSubmit={addParticipant} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-xs text-slate-400">{en ? 'Name' : 'Name'}
              <input required maxLength={60} value={participantName} onChange={(event) => setParticipantName(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
            </label>
            <label className="text-xs text-slate-400">{en ? 'Role (optional)' : 'Rolle (optional)'}
              <input maxLength={60} value={participantRole} onChange={(event) => setParticipantRole(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" />
            </label>
            <button type="submit" className="mt-auto flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400"><Plus size={15} />{en ? 'Add' : 'Hinzufügen'}</button>
          </form>
          {participants.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {participants.map((participant) => (
                <li key={participant.id} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111416] p-3">
                  <Users size={16} className="shrink-0 text-emerald-400" />
                  <span className="min-w-0 flex-1"><strong className="block truncate text-sm text-slate-200">{participant.name}</strong><small className="text-xs text-slate-500">{participant.role || (en ? 'Participant' : 'Teilnehmer')}</small></span>
                  <button type="button" onClick={() => onParticipantsChange(participants.filter((item) => item.id !== participant.id))} className="rounded p-1 text-slate-500 hover:text-rose-400" aria-label={`${participant.name} ${en ? 'remove' : 'entfernen'}`}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-lg border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">{en ? 'No participants added yet.' : 'Noch keine Teilnehmer hinzugefügt.'}</p>}
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#151a1c] p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">{en ? 'Document checklist' : 'Dokumenten-Checkliste'}</h2>
              <p className="mt-1 text-xs text-slate-500">{completedCount}/{documents.length} {en ? 'ready' : 'erledigt'} · {en ? 'PDF, JPG, PNG up to 10 MB per file' : 'PDF, JPG, PNG bis 10 MB pro Datei'}</p>
            </div>
            <button type="button" onClick={() => setIsAddingDocument((open) => !open)} className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-emerald-500 hover:text-emerald-400">
              <Plus size={16} /> {en ? 'Add' : 'Hinzufügen'}
            </button>
          </div>

          {isAddingDocument && (
            <form onSubmit={addDocument} className="mb-4 space-y-4 rounded-lg border border-slate-800 bg-[#111416] p-4">
              <label className="block text-xs text-slate-400">{en ? 'Document name' : 'Dokumentname'}
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500" placeholder={en ? 'e.g. travel insurance' : 'z. B. Reiseversicherung'} />
              </label>
              <label className="block text-xs text-slate-400">{en ? 'Category' : 'Kategorie'}
                <select value={category} onChange={(event) => setCategory(event.target.value as ExpeditionDocument['category'])} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1011] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-emerald-500">
                  <option value="Reise">{en ? 'Travel' : 'Reise'}</option>
                  <option value="Sicherheit">{en ? 'Safety' : 'Sicherheit'}</option>
                  <option value="Genehmigung">{en ? 'Permit' : 'Genehmigung'}</option>
                  <option value="Sonstiges">{en ? 'Other' : 'Sonstiges'}</option>
                </select>
              </label>
              <label className="block text-xs text-slate-400">{en ? 'Attach a file (optional)' : 'Datei anhängen (optional)'}
                <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-sm text-slate-400 file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-100" />
              </label>
              {selectedFile && <p className="text-xs text-slate-500">{selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>}
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => { setIsAddingDocument(false); setSelectedFile(null); if (fileInput.current) fileInput.current.value = '' }} className="rounded-lg px-3 py-2 text-sm text-slate-400 hover:text-slate-200">{en ? 'Cancel' : 'Abbrechen'}</button>
                <button type="submit" disabled={isProcessing || (!name.trim() && !selectedFile)} className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#07100c] hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">
                  {selectedFile ? <Upload size={15} /> : <Check size={15} />}{en ? 'Save document' : 'Dokument speichern'}
                </button>
              </div>
            </form>
          )}

          {documents.length > 0 ? (
            <ul className="space-y-2">
              {documents.map((document) => (
                <li key={document.id} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111416] p-3">
                  <button type="button" onClick={() => toggleCompleted(document)} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${document.completed ? 'border-emerald-400 bg-emerald-400 text-[#07100c]' : 'border-slate-600 text-transparent'}`} aria-label={`${en ? 'Change status for' : 'Status ändern für'} ${document.name}`}><Check size={14} /></button>
                  <FileText size={17} className="shrink-0 text-emerald-400" />
                  <span className="min-w-0 flex-1"><strong className={`block truncate text-sm ${document.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{document.name}</strong><small className="text-xs text-slate-500">{document.category} · {document.uploadedAt}{document.attachmentId ? ` · ${en ? 'file attached' : 'Datei angehängt'}` : ''}</small></span>
                  {document.attachmentId && <button type="button" onClick={() => void downloadAttachment(document)} className="rounded p-1.5 text-slate-500 hover:text-emerald-400" aria-label={`${en ? 'Download' : 'Herunterladen'}: ${document.name}`}><Download size={16} /></button>}
                  <button type="button" disabled={isProcessing} onClick={() => void removeDocument(document)} className="rounded p-1.5 text-slate-500 hover:text-rose-400 disabled:opacity-40" aria-label={`${en ? 'Delete' : 'Löschen'}: ${document.name}`}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-lg border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">{en ? 'No documents recorded yet.' : 'Noch keine Dokumente erfasst.'}</p>}
        </section>
      </div>
    </div>
  )
}

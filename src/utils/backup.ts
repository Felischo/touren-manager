import type { AppData, UserProfile } from '../types'
import {
  deserializeAttachment,
  getAllAttachments,
  replaceAttachments,
  serializeAttachment,
  type SerializedAttachment,
  type StoredAttachment,
} from './attachments'
import { isAppData, isRecord, isUserProfile } from './storage'

const backupFormat = 'touren-manager-backup'
const backupVersion = 1
const profileKey = 'touren-manager-profile'
const dataKey = 'touren-manager-data'

export type BackupAppearance = {
  theme: 'dark' | 'light'
  font: 'manrope' | 'inter' | 'system'
  fontSize: 'small' | 'medium' | 'large'
}

export type AppBackup = {
  format: typeof backupFormat
  version: typeof backupVersion
  exportedAt: string
  profile: UserProfile
  data: AppData
  appearance: BackupAppearance
  attachments: SerializedAttachment[]
}

export type ParsedBackup = Omit<AppBackup, 'attachments'> & {
  attachments: StoredAttachment[]
}

const appearanceKeys = [
  'expedition-manager-theme',
  'expedition-manager-font',
  'expedition-manager-font-size',
  'expedition-manager-language',
]

function isAppearance(value: unknown): value is BackupAppearance {
  return isRecord(value) &&
    (value.theme === 'dark' || value.theme === 'light') &&
    (value.font === 'manrope' || value.font === 'inter' || value.font === 'system') &&
    (value.fontSize === 'small' || value.fontSize === 'medium' || value.fontSize === 'large')
}

function isSerializedAttachment(value: unknown): value is SerializedAttachment {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    (value.type === 'application/pdf' || value.type === 'image/jpeg' || value.type === 'image/png') &&
    typeof value.size === 'number' &&
    Number.isInteger(value.size) &&
    value.size > 0 &&
    value.size <= 10 * 1024 * 1024 &&
    typeof value.addedAt === 'string' &&
    typeof value.dataUrl === 'string'
}

function setOrRemove(key: string, value: string | null): void {
  if (value === null) {
    localStorage.removeItem(key)
  } else {
    localStorage.setItem(key, value)
  }
}

export async function createAppBackup(
  profile: UserProfile,
  data: AppData,
  appearance: BackupAppearance,
): Promise<Blob> {
  const attachments = await Promise.all((await getAllAttachments()).map(serializeAttachment))
  const backup: AppBackup = {
    format: backupFormat,
    version: backupVersion,
    exportedAt: new Date().toISOString(),
    profile,
    data,
    appearance,
    attachments,
  }

  return new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
}

export function parseAppBackup(contents: string): ParsedBackup {
  let value: unknown
  try {
    value = JSON.parse(contents)
  } catch (error) {
    throw new Error(`Die Sicherungsdatei enthält kein gültiges JSON: ${error instanceof Error ? error.message : String(error)}`)
  }

  if (
    !isRecord(value) ||
    value.format !== backupFormat ||
    value.version !== backupVersion ||
    typeof value.exportedAt !== 'string' ||
    !isUserProfile(value.profile) ||
    !isAppData(value.data) ||
    !isAppearance(value.appearance) ||
    !Array.isArray(value.attachments) ||
    !value.attachments.every(isSerializedAttachment)
  ) {
    throw new Error('Die Datei ist keine gültige Touren-Manager-Sicherung oder stammt aus einer inkompatiblen Version.')
  }

  const serializedAttachments = value.attachments as SerializedAttachment[]
  const attachmentIds = new Set<string>()
  const attachments = serializedAttachments.map((attachment) => {
    if (attachmentIds.has(attachment.id)) {
      throw new Error(`Die Sicherungsdatei enthält die Datei-ID "${attachment.id}" mehrfach.`)
    }
    attachmentIds.add(attachment.id)
    return deserializeBackupAttachment(attachment)
  })

  for (const documents of Object.values(value.data.documentsByExpedition)) {
    for (const document of documents) {
      if (document.attachmentId && !attachmentIds.has(document.attachmentId)) {
        throw new Error(`Der Anhang von "${document.name}" fehlt in der Sicherungsdatei.`)
      }
    }
  }

  return {
    format: backupFormat,
    version: backupVersion,
    exportedAt: value.exportedAt,
    profile: value.profile,
    data: value.data,
    appearance: value.appearance,
    attachments,
  }
}

function deserializeBackupAttachment(value: SerializedAttachment): StoredAttachment {
  const extension = value.name.split('.').pop()?.toLowerCase()
  const expectedType = extension === 'pdf'
    ? 'application/pdf'
    : extension === 'jpg' || extension === 'jpeg'
      ? 'image/jpeg'
      : extension === 'png'
        ? 'image/png'
        : null
  if (expectedType !== value.type) {
    throw new Error(`Der Dateityp von "${value.name}" passt nicht zu seinem Dateinamen.`)
  }

  return deserializeAttachment(value)
}

export async function restoreAppBackup(backup: ParsedBackup): Promise<void> {
  const keys = [profileKey, dataKey, ...appearanceKeys]
  const previous = new Map(keys.map((key) => [key, localStorage.getItem(key)]))

  try {
    localStorage.setItem(profileKey, JSON.stringify(backup.profile))
    localStorage.setItem(dataKey, JSON.stringify(backup.data))
    localStorage.setItem(appearanceKeys[0], backup.appearance.theme)
    localStorage.setItem(appearanceKeys[1], backup.appearance.font)
    localStorage.setItem(appearanceKeys[2], backup.appearance.fontSize)
    localStorage.setItem(appearanceKeys[3], backup.profile.language)
    await replaceAttachments(backup.attachments)
  } catch (error) {
    try {
      previous.forEach((value, key) => setOrRemove(key, value))
    } catch (restoreError) {
      throw new Error(`Der Import ist fehlgeschlagen und die vorherigen Einstellungen konnten nicht vollständig wiederhergestellt werden: ${String(restoreError)}`)
    }
    throw new Error(`Der Import ist fehlgeschlagen. Die bisherigen lokalen Daten wurden beibehalten: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function resetAppData(): Promise<void> {
  const keys = [profileKey, dataKey, ...appearanceKeys]
  const previous = new Map(keys.map((key) => [key, localStorage.getItem(key)]))

  try {
    keys.forEach((key) => localStorage.removeItem(key))
    await replaceAttachments([])
  } catch (error) {
    try {
      previous.forEach((value, key) => setOrRemove(key, value))
    } catch (restoreError) {
      throw new Error(`Das Zurücksetzen ist fehlgeschlagen und die vorherigen Einstellungen konnten nicht vollständig wiederhergestellt werden: ${String(restoreError)}`)
    }
    throw new Error(`Das Zurücksetzen ist fehlgeschlagen. Die bisherigen lokalen Daten wurden beibehalten: ${error instanceof Error ? error.message : String(error)}`)
  }
}

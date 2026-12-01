import type {
  BudgetEntry,
  EquipmentItem,
  Expedition,
  ExpeditionDocument,
  Meal,
  AppData,
  CurrencyCode,
  ExpeditionParticipant,
  UserProfile,
  Waypoint,
} from '../types'

export function loadStored<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  const saved = localStorage.getItem(key)
  if (!saved) return fallback

  try {
    const parsed: unknown = JSON.parse(saved)
    if (isValid(parsed)) return parsed
  } catch (error) {
    console.warn(`Lokaler Speicher "${key}" enthält kein gültiges JSON.`, error)
  }

  console.warn(`Ungültige lokale Daten in "${key}" werden verworfen.`)
  localStorage.removeItem(key)
  return fallback
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isArrayOf<T>(isItemValid: (value: unknown) => value is T) {
  return (value: unknown): value is T[] => Array.isArray(value) && value.every(isItemValid)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isParticipant(value: unknown): value is ExpeditionParticipant {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    value.name.trim().length > 0 &&
    (value.role === undefined || isString(value.role))
}

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return value === 'EUR' || value === 'USD' || value === 'GBP' || value === 'CHF' ||
    value === 'CAD' || value === 'AUD' || value === 'JPY' || value === 'NZD' ||
    value === 'SEK' || value === 'NOK' || value === 'DKK' || value === 'PLN' || value === 'CZK'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isWaypoint(value: unknown): value is Waypoint {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isFiniteNumber(value.distance) &&
    value.distance >= 0 &&
    isFiniteNumber(value.elevation) &&
    (value.type === 'Start' || value.type === 'Camp' || value.type === 'Gipfel' || value.type === 'Ziel') &&
    (value.latitude === undefined || (isFiniteNumber(value.latitude) && value.latitude >= -90 && value.latitude <= 90)) &&
    (value.longitude === undefined || (isFiniteNumber(value.longitude) && value.longitude >= -180 && value.longitude <= 180)) &&
    (value.utm === undefined || isString(value.utm))
}

function isExpedition(value: unknown): value is Expedition {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.region) &&
    isString(value.startDate) &&
    isString(value.endDate) &&
    (value.status === 'Planung' || value.status === 'Bestätigt' || value.status === 'Abgeschlossen') &&
    isString(value.distance) &&
    (value.image === undefined || isString(value.image)) &&
    (value.color === undefined || isString(value.color)) &&
    (value.currency === undefined || isCurrencyCode(value.currency)) &&
    (value.participants === undefined || isArrayOf(isParticipant)(value.participants)) &&
    (value.waypoints === undefined || isArrayOf(isWaypoint)(value.waypoints)) &&
    (value.equipmentIds === undefined || (Array.isArray(value.equipmentIds) && value.equipmentIds.every(isString)))
}

function isEquipmentItem(value: unknown): value is EquipmentItem {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.category) &&
    isFiniteNumber(value.quantity) &&
    value.quantity > 0 &&
    (value.notes === undefined || isString(value.notes))
}

function isMeal(value: unknown): value is Meal {
  return isRecord(value) &&
    isString(value.id) &&
    (value.expeditionId === undefined || isString(value.expeditionId)) &&
    isString(value.day) &&
    isString(value.title) &&
    isString(value.detail) &&
    Array.isArray(value.ingredients) &&
    value.ingredients.every(isString) &&
    (value.legacyCalories === undefined || isFiniteNumber(value.legacyCalories))
}

function isExpeditionDocument(value: unknown): value is ExpeditionDocument {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    (value.category === 'Reise' || value.category === 'Sicherheit' || value.category === 'Genehmigung' || value.category === 'Sonstiges') &&
    isString(value.uploadedAt) &&
    typeof value.completed === 'boolean' &&
    (value.attachmentId === undefined || isString(value.attachmentId))
}

function isBudgetEntry(value: unknown): value is BudgetEntry {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    (value.category === 'Transport' || value.category === 'Unterkunft' || value.category === 'Verpflegung' ||
      value.category === 'Ausrüstung' || value.category === 'Gebühren' || value.category === 'Sonstiges') &&
    isFiniteNumber(value.amount) &&
    value.amount >= 0
}

function isStringRecord(value: unknown): value is Record<string, string[]> {
  return isRecord(value) &&
    Object.values(value).every((items) => Array.isArray(items) && items.every(isString))
}

function isArrayRecordOf<T>(
  value: unknown,
  isItemValid: (item: unknown) => item is T,
): value is Record<string, T[]> {
  return isRecord(value) &&
    Object.values(value).every((items) => Array.isArray(items) && items.every(isItemValid))
}

export function isAppData(value: unknown): value is AppData {
  return isRecord(value) &&
    isArrayOf(isExpedition)(value.expeditions) &&
    isArrayOf(isEquipmentItem)(value.equipment) &&
    isStringRecord(value.packedByExpedition) &&
    isArrayOf(isMeal)(value.meals) &&
    isArrayOf(isWaypoint)(value.waypoints) &&
    isArrayRecordOf(value.documentsByExpedition, isExpeditionDocument) &&
    isArrayRecordOf(value.budgetsByExpedition, isBudgetEntry)
}

export function isUserProfile(value: unknown): value is UserProfile {
  return isRecord(value) &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    value.name.length <= 60 &&
    (value.language === 'de' || value.language === 'en') &&
    (value.units === 'metric' || value.units === 'imperial') &&
    (value.skillLevel === 'beginner' ||
      value.skillLevel === 'intermediate' ||
      value.skillLevel === 'advanced')
}

function readArray<T>(
  value: unknown,
  isItemValid: (item: unknown) => item is T,
  section: string,
  invalidSections: Set<string>,
): T[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    invalidSections.add(section)
    return []
  }

  const validItems = value.filter(isItemValid)
  if (validItems.length !== value.length) invalidSections.add(section)
  return validItems
}

function readArrayRecord<T>(
  value: unknown,
  isItemValid: (item: unknown) => item is T,
  section: string,
  invalidSections: Set<string>,
): Record<string, T[]> {
  if (value === undefined) return {}
  if (!isRecord(value)) {
    invalidSections.add(section)
    return {}
  }

  return Object.fromEntries(Object.entries(value).map(([key, entries]) => [
    key,
    readArray(entries, isItemValid, section, invalidSections),
  ]))
}

export function loadAppData(): AppData {
  const stored = loadStored('touren-manager-data', {}, isRecord)
  const invalidSections = new Set<string>()
  const packedByExpedition: Record<string, string[]> = {}

  if (stored.packedByExpedition !== undefined) {
    if (isRecord(stored.packedByExpedition)) {
      for (const [expeditionId, packedIds] of Object.entries(stored.packedByExpedition)) {
        if (Array.isArray(packedIds) && packedIds.every(isString)) {
          packedByExpedition[expeditionId] = packedIds
        } else {
          invalidSections.add('packedByExpedition')
        }
      }
    } else {
      invalidSections.add('packedByExpedition')
    }
  }

  const data: AppData = {
    expeditions: readArray(stored.expeditions, isExpedition, 'expeditions', invalidSections),
    equipment: readArray(stored.equipment, isEquipmentItem, 'equipment', invalidSections),
    packedByExpedition,
    meals: readArray(stored.meals, isMeal, 'meals', invalidSections),
    waypoints: readArray(stored.waypoints, isWaypoint, 'waypoints', invalidSections),
    documentsByExpedition: readArrayRecord(stored.documentsByExpedition, isExpeditionDocument, 'documentsByExpedition', invalidSections),
    budgetsByExpedition: readArrayRecord(stored.budgetsByExpedition, isBudgetEntry, 'budgetsByExpedition', invalidSections),
  }

  if (invalidSections.size > 0) {
    console.warn(`Ungültige lokale Daten wurden übersprungen: ${Array.from(invalidSections).join(', ')}`)
  }

  return data
}

export function loadProfile(): UserProfile | null {
  return loadStored('touren-manager-profile', null, isUserProfile)
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem('touren-manager-profile', JSON.stringify(profile))
}

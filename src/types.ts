export type UserProfile = {
  name: string
  language: 'de' | 'en'
  units: 'metric' | 'imperial'
  skillLevel: 'beginner' | 'intermediate' | 'advanced'
}

export type ExpeditionStatus = 'Planung' | 'Bestätigt' | 'Abgeschlossen'
export type CurrencyCode = 'EUR' | 'USD' | 'GBP' | 'CHF' | 'CAD' | 'AUD' | 'JPY' | 'NZD' | 'SEK' | 'NOK' | 'DKK' | 'PLN' | 'CZK'

export type ExpeditionParticipant = {
  id: string
  name: string
  role?: string
}

export type Expedition = {
  id: string
  name: string
  region: string
  startDate: string
  endDate: string
  status: ExpeditionStatus
  distance: string
  image?: string
  color?: string
  currency?: CurrencyCode
  participants?: ExpeditionParticipant[]
  waypoints?: Waypoint[]
  equipmentIds?: string[]
}

export type EquipmentItem = {
  id: string
  name: string
  category: string
  quantity: number
  notes?: string
}

export type Waypoint = {
  id: string
  name: string
  distance: number
  elevation: number
  type: 'Start' | 'Camp' | 'Gipfel' | 'Ziel'
  latitude?: number
  longitude?: number
  utm?: string
}

export type Meal = {
  id: string
  expeditionId?: string
  day: string
  title: string
  detail: string
  ingredients: string[]
  legacyCalories?: number
}

export type ExpeditionDocument = {
  id: string
  name: string
  category: 'Reise' | 'Sicherheit' | 'Genehmigung' | 'Sonstiges'
  uploadedAt: string
  completed: boolean
  attachmentId?: string
}

export type BudgetEntry = {
  id: string
  name: string
  category: 'Transport' | 'Unterkunft' | 'Verpflegung' | 'Ausrüstung' | 'Gebühren' | 'Sonstiges'
  amount: number
}

export type AppData = {
  expeditions: Expedition[]
  equipment: EquipmentItem[]
  packedByExpedition: Record<string, string[]>
  meals: Meal[]
  waypoints: Waypoint[]
  documentsByExpedition: Record<string, ExpeditionDocument[]>
  budgetsByExpedition: Record<string, BudgetEntry[]>
}

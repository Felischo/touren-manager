type Language = 'de' | 'en'

export function isValidIsoDate(value: string): boolean {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!iso) return false

  const year = Number(iso[1])
  const month = Number(iso[2])
  const day = Number(iso[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return year >= 1900 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
}

const months: Record<string, number> = {
  jan: 1, januar: 1, january: 1,
  feb: 2, februar: 2, february: 2,
  mär: 3, märz: 3, mar: 3, march: 3,
  apr: 4, april: 4,
  mai: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, november: 11,
  dez: 12, dec: 12, december: 12,
}

export function formatDate(value: string | undefined, language: Language = 'de'): string {
  if (!value) return '—'

  let year: number
  let month: number
  let day: number

  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (iso) {
    year = Number(iso[1])
    month = Number(iso[2])
    day = Number(iso[3])
  } else {
    const textDate = value.match(/^(\d{1,2})\.\s*([a-zäöü]+)\s+(\d{4})$/i)
    if (!textDate) return value

    day = Number(textDate[1])
    month = months[textDate[2].toLowerCase()]
    year = Number(textDate[3])
  }

  const date = new Date(Date.UTC(year, month - 1, day))

  if (
    !Number.isFinite(date.getTime()) ||
    year < 1900 ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return language === 'en' ? 'Invalid date' : 'Ungültiges Datum'
  }

  if (language === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date)
  }

  return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`
}

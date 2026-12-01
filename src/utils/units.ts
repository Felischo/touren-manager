export type UnitSystem = 'metric' | 'imperial'

export function formatDistance(kilometers: number, units: UnitSystem, digits = 1): string {
  const value = units === 'imperial' ? kilometers * 0.621371 : kilometers
  const formatted = value.toFixed(digits)
  return `${formatted} ${units === 'imperial' ? 'mi' : 'km'}`
}

export function formatElevation(meters: number, units: UnitSystem): string {
  const value = units === 'imperial' ? meters * 3.28084 : meters
  return `${Math.round(value).toLocaleString(units === 'imperial' ? 'en-US' : 'de-DE')} ${units === 'imperial' ? 'ft' : 'm'}`
}

export function formatStoredDistance(distance: string, units: UnitSystem): string {
  const match = distance.match(/^(\d+(?:[.,]\d+)?)\s*km$/i)
  if (!match) return distance

  const kilometers = Number(match[1].replace(',', '.'))
  return formatDistance(kilometers, units)
}
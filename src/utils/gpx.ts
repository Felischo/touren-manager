import type { Waypoint } from '../types'
import { toUtm } from './utm'

const earthRadiusKm = 6371

function distanceBetween(first: { latitude: number, longitude: number }, second: { latitude: number, longitude: number }) {
  const latitudeDifference = (second.latitude - first.latitude) * Math.PI / 180
  const longitudeDifference = (second.longitude - first.longitude) * Math.PI / 180
  const latitude = first.latitude * Math.PI / 180
  const nextLatitude = second.latitude * Math.PI / 180
  const value = Math.sin(latitudeDifference / 2) ** 2 + Math.sin(longitudeDifference / 2) ** 2 * Math.cos(latitude) * Math.cos(nextLatitude)
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

function elementText(parent: Element, name: string) {
  return parent.getElementsByTagNameNS('*', name)[0]?.textContent?.trim() ?? ''
}

export function parseGpx(content: string): Waypoint[] {
  const document = new DOMParser().parseFromString(content, 'application/xml')
  if (document.querySelector('parsererror')) throw new Error('Die GPX-Datei konnte nicht gelesen werden.')

  const readPoints = (tagName: 'rtept' | 'wpt' | 'trkpt') => Array.from(document.getElementsByTagNameNS('*', tagName))
    .flatMap((point) => {
      const latitudeText = point.getAttribute('lat')
      const longitudeText = point.getAttribute('lon')
      if (!latitudeText || !longitudeText) return []

      const latitude = Number(latitudeText)
      const longitude = Number(longitudeText)
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return []

      const elevation = Number(elementText(point, 'ele'))
      return [{
        latitude,
        longitude,
        name: tagName === 'trkpt' ? '' : elementText(point, 'name'),
        elevation: Number.isFinite(elevation) ? elevation : 0,
      }]
    })
  const routePoints = readPoints('rtept')
  const waypointPoints = readPoints('wpt')
  const trackPoints = readPoints('trkpt')
  const sourcePoints = routePoints.length > 0 ? routePoints : waypointPoints.length > 0 ? waypointPoints : trackPoints
  if (sourcePoints.length === 0) throw new Error('Die GPX-Datei enthält keine Weg- oder Trackpunkte.')

  const step = Math.max(1, Math.ceil(sourcePoints.length / 50))
  const sampledPoints = sourcePoints.filter((_, index) => index % step === 0 || index === sourcePoints.length - 1)
  let distance = 0
  return sampledPoints.map((point, index) => {
    if (index > 0) distance += distanceBetween(sampledPoints[index - 1], point)
    const type: Waypoint['type'] = index === 0 ? 'Start' : index === sampledPoints.length - 1 ? 'Ziel' : 'Camp'
    return {
      id: crypto.randomUUID(),
      name: point.name || `GPX-Punkt ${index + 1}`,
      distance: Number(distance.toFixed(2)),
      elevation: Math.round(point.elevation),
      type,
      latitude: point.latitude,
      longitude: point.longitude,
      utm: toUtm(point.latitude, point.longitude),
    }
  })
}

function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[character] ?? character))
}

export function createGpx(waypoints: Waypoint[], name: string) {
  const points = waypoints.filter((waypoint) => waypoint.latitude !== undefined && waypoint.longitude !== undefined)
  const route = points.map((point) => `    <rtept lat="${point.latitude}" lon="${point.longitude}"><name>${escapeXml(point.name)}</name><ele>${point.elevation}</ele></rtept>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Touren Manager" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${escapeXml(name)}</name></metadata>\n  <rte>\n    <name>${escapeXml(name)}</name>\n${route}\n  </rte>\n</gpx>\n`
}

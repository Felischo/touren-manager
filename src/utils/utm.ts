export function toUtm(latitude: number, longitude: number): string {
  const zone = Math.floor((longitude + 180) / 6) + 1
  const zoneCentralMeridian = (zone - 1) * 6 - 177
  const latitudeRadians = latitude * Math.PI / 180
  const longitudeRadians = longitude * Math.PI / 180
  const centralMeridianRadians = zoneCentralMeridian * Math.PI / 180
  const semiMajorAxis = 6378137
  const eccentricitySquared = 0.00669438
  const scaleFactor = 0.9996
  const eccentricityPrimeSquared = eccentricitySquared / (1 - eccentricitySquared)
  const radiusOfCurvature = semiMajorAxis / Math.sqrt(1 - eccentricitySquared * Math.sin(latitudeRadians) ** 2)
  const tangentSquared = Math.tan(latitudeRadians) ** 2
  const longitudeDifference = Math.cos(latitudeRadians) * (longitudeRadians - centralMeridianRadians)
  const meridionalArc = semiMajorAxis * (
    (1 - eccentricitySquared / 4 - 3 * eccentricitySquared ** 2 / 64) * latitudeRadians
      - (3 * eccentricitySquared / 8 + 3 * eccentricitySquared ** 2 / 32) * Math.sin(2 * latitudeRadians)
      + (15 * eccentricitySquared ** 2 / 256) * Math.sin(4 * latitudeRadians)
  )
  const easting = scaleFactor * radiusOfCurvature * (
    longitudeDifference
      + (1 - tangentSquared + eccentricityPrimeSquared * Math.cos(latitudeRadians) ** 2) * longitudeDifference ** 3 / 6
  ) + 500000
  let northing = scaleFactor * (
    meridionalArc + radiusOfCurvature * Math.tan(latitudeRadians) * (
      longitudeDifference ** 2 / 2
      + (5 - tangentSquared + 9 * eccentricityPrimeSquared + 4 * eccentricityPrimeSquared ** 2) * longitudeDifference ** 4 / 24
    )
  )
  const hemisphere = latitude >= 0 ? 'N' : 'S'
  if (latitude < 0) northing += 10000000
  return `${zone}${hemisphere} ${Math.round(easting)} E ${Math.round(northing)} N`
}

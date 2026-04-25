import type { LatLon } from '../supabase/types'

const R = 6371000 // Earth radius in metres

function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function haversineDistance(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const sinDLat = Math.sin(dLat / 2)
  const sinDLon = Math.sin(dLon / 2)
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLon * sinDLon
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Approximate polygon area via the spherical excess formula (Shoelace on projected coords).
 * Accurate enough for small parcels (<10 km²); returns m².
 */
export function polygonAreaSqm(points: LatLon[]): number {
  if (points.length < 3) return 0
  const n = points.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const xi = toRad(points[i].lon) * Math.cos(toRad(points[i].lat))
    const yi = toRad(points[i].lat)
    const xj = toRad(points[j].lon) * Math.cos(toRad(points[j].lat))
    const yj = toRad(points[j].lat)
    area += xi * yj - xj * yi
  }
  return Math.abs(area / 2) * R * R
}

/** Ray-casting point-in-polygon test */
export function pointInPolygon(point: LatLon, polygon: LatLon[]): boolean {
  let inside = false
  const { lat: py, lon: px } = point
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const { lat: iy, lon: ix } = polygon[i]
    const { lat: jy, lon: jx } = polygon[j]
    if (iy > py !== jy > py && px < ((jx - ix) * (py - iy)) / (jy - iy) + ix) {
      inside = !inside
    }
  }
  return inside
}

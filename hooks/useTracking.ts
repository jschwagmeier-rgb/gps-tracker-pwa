'use client'

import { useState, useCallback } from 'react'
import type { GeoPosition } from './useGeolocation'
import type { Geofence, LatLon, Location } from '@/lib/supabase/types'

interface UseTrackingReturn {
  trackedPoints: LatLon[]
  savedLocations: Location[]
  geofences: Geofence[]
  isSaving: boolean
  isCapturing: boolean
  error: string | null
  capturePoint: (position: GeoPosition) => Promise<void>
  startCapture: () => void
  stopCapture: () => void
  saveGeofence: (name: string) => Promise<Geofence | null>
  loadGeofences: () => Promise<void>
  clearTrackedPoints: () => void
}

export function useTracking(): UseTrackingReturn {
  const [trackedPoints, setTrackedPoints] = useState<LatLon[]>([])
  const [savedLocations, setSavedLocations] = useState<Location[]>([])
  const [geofences, setGeofences] = useState<Geofence[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [isCapturing, setIsCapturing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const capturePoint = useCallback(async (position: GeoPosition) => {
    if (!isCapturing) return
    const point: LatLon = { lat: position.lat, lon: position.lon }
    setTrackedPoints((prev) => [...prev, point])

    try {
      const res = await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: position.lat,
          lon: position.lon,
          accuracy: position.accuracy,
          timestamp: new Date(position.timestamp).toISOString(),
        }),
      })
      if (!res.ok) {
        const json = await res.json() as { error?: string }
        throw new Error(json.error ?? 'Fehler beim Speichern')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [isCapturing])

  const startCapture = useCallback(() => {
    setError(null)
    setIsCapturing(true)
  }, [])

  const stopCapture = useCallback(() => {
    setIsCapturing(false)
  }, [])

  const saveGeofence = useCallback(async (name: string): Promise<Geofence | null> => {
    if (trackedPoints.length < 3) {
      setError('Mindestens 3 Punkte für ein Polygon erforderlich.')
      return null
    }
    setIsSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/geofences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, polygon_points: trackedPoints }),
      })
      const json = await res.json() as { data?: Geofence; error?: string }
      if (!res.ok) throw new Error(json.error ?? 'Fehler beim Speichern')
      const geofence = json.data!
      setGeofences((prev) => [geofence, ...prev])
      return geofence
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      return null
    } finally {
      setIsSaving(false)
    }
  }, [trackedPoints])

  const loadGeofences = useCallback(async () => {
    try {
      const res = await fetch('/api/geofences')
      const json = await res.json() as { data?: Geofence[]; error?: string }
      if (!res.ok) throw new Error(json.error ?? 'Fehler beim Laden')
      setGeofences(json.data ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const clearTrackedPoints = useCallback(() => {
    setTrackedPoints([])
  }, [])

  return {
    trackedPoints,
    savedLocations,
    geofences,
    isSaving,
    isCapturing,
    error,
    capturePoint,
    startCapture,
    stopCapture,
    saveGeofence,
    loadGeofences,
    clearTrackedPoints,
  }
}

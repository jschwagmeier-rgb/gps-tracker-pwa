'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

export interface GeoPosition {
  lat: number
  lon: number
  accuracy: number
  timestamp: number
}

interface UseGeolocationReturn {
  position: GeoPosition | null
  error: string | null
  isWatching: boolean
  start: () => void
  stop: () => void
}

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 15000,
}

export function useGeolocation(): UseGeolocationReturn {
  const [position, setPosition] = useState<GeoPosition | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isWatching, setIsWatching] = useState(false)
  const watchIdRef = useRef<number | null>(null)

  const stop = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setIsWatching(false)
  }, [])

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation wird von diesem Browser nicht unterstützt.')
      return
    }
    setError(null)
    setIsWatching(true)
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        })
        setError(null)
      },
      (err) => {
        setError(err.message)
      },
      GEO_OPTIONS
    )
  }, [])

  useEffect(() => {
    return () => stop()
  }, [stop])

  return { position, error, isWatching, start, stop }
}

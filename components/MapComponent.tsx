'use client'

import { useEffect, useRef } from 'react'
import type { LatLon, Geofence } from '@/lib/supabase/types'
import type { GeoPosition } from '@/hooks/useGeolocation'

interface MapComponentProps {
  currentPosition: GeoPosition | null
  trackedPoints: LatLon[]
  geofences: Geofence[]
}

export default function MapComponent({ currentPosition, trackedPoints, geofences }: MapComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Leaflet is loaded dynamically
  const mapRef = useRef<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const layersRef = useRef<any[]>([])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    let isMounted = true
    import('leaflet').then((L) => {
      if (!isMounted || !containerRef.current) return

      // Fix Leaflet default icon paths in Next.js
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(containerRef.current!).setView([51.505, 10.09], 15)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 22,
      }).addTo(map)
      mapRef.current = map
    })

    return () => {
      isMounted = false
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Sync tracked points as live polyline
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined') return
    import('leaflet').then((L) => {
      // Remove old tracked-point layers
      layersRef.current.forEach((l) => mapRef.current.removeLayer(l))
      layersRef.current = []

      if (trackedPoints.length > 1) {
        const latlngs = trackedPoints.map((p) => [p.lat, p.lon] as [number, number])
        const poly = L.polyline(latlngs, { color: '#3b82f6', weight: 3 }).addTo(mapRef.current)
        layersRef.current.push(poly)
      }
      trackedPoints.forEach((p, i) => {
        const m = L.circleMarker([p.lat, p.lon], {
          radius: 5,
          color: '#1d4ed8',
          fillColor: '#93c5fd',
          fillOpacity: 0.9,
        })
          .bindTooltip(`Punkt ${i + 1}`)
          .addTo(mapRef.current)
        layersRef.current.push(m)
      })
    })
  }, [trackedPoints])

  // Sync current GPS position marker
  useEffect(() => {
    if (!mapRef.current || !currentPosition) return
    import('leaflet').then((L) => {
      const { lat, lon } = currentPosition
      mapRef.current.setView([lat, lon], mapRef.current.getZoom() < 16 ? 17 : mapRef.current.getZoom())
      const marker = L.circleMarker([lat, lon], {
        radius: 8,
        color: '#16a34a',
        fillColor: '#86efac',
        fillOpacity: 1,
      })
        .bindTooltip('Aktuelle Position')
        .addTo(mapRef.current)
      layersRef.current.push(marker)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only update when position changes
  }, [currentPosition?.lat, currentPosition?.lon])

  // Render saved geofence polygons
  useEffect(() => {
    if (!mapRef.current) return
    import('leaflet').then((L) => {
      geofences.forEach((gf) => {
        if (gf.polygon_points.length < 3) return
        const latlngs = gf.polygon_points.map((p) => [p.lat, p.lon] as [number, number])
        L.polygon(latlngs, { color: '#f59e0b', fillColor: '#fde68a', fillOpacity: 0.3, weight: 2 })
          .bindTooltip(`${gf.name} (${gf.area_sqm ? (gf.area_sqm).toFixed(0) + ' m²' : '?'})`)
          .addTo(mapRef.current)
      })
    })
  }, [geofences])

  return (
    <>
      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <div ref={containerRef} className="w-full h-full rounded-xl" />
    </>
  )
}

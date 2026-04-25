'use client'

import dynamic from 'next/dynamic'
import { useEffect, useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGeolocation } from '@/hooks/useGeolocation'
import { useTracking } from '@/hooks/useTracking'
import LocationTracker from '@/components/LocationTracker'
import PolygonDrawer from '@/components/PolygonDrawer'
import type { User } from '@supabase/supabase-js'

const MapComponent = dynamic(() => import('@/components/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-xl text-slate-400 text-sm">
      Karte lädt…
    </div>
  ),
})

export default function Home() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const geo = useGeolocation()
  const tracking = useTracking()

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUser(data.user))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    tracking.loadGeofences()
    geo.start()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when user is known
  }, [user])

  const handleCapturePoint = useCallback(() => {
    if (geo.position) tracking.capturePoint(geo.position)
  }, [geo.position, tracking])

  const handleSaveGeofence = useCallback(async (name: string) => {
    await tracking.saveGeofence(name)
  }, [tracking])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
  }

  // Loading
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 text-sm">Lädt…</div>
      </div>
    )
  }

  // Not logged in → redirect to login
  if (user === null) {
    if (typeof window !== 'undefined') window.location.href = '/login'
    return null
  }

  const combinedError = geo.error ?? tracking.error

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900 tracking-tight">GPS Vermessung</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className={`inline-block w-2 h-2 rounded-full ${geo.isWatching ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
            {geo.isWatching ? 'GPS aktiv' : 'GPS inaktiv'}
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Map */}
      <div className="flex-1 relative min-h-0 p-2">
        <MapComponent
          currentPosition={geo.position}
          trackedPoints={tracking.trackedPoints}
          geofences={tracking.geofences}
        />
      </div>

      {/* Bottom panel */}
      <div className="bg-white border-t border-slate-200 px-4 pt-4 pb-6 space-y-4 max-h-[45vh] overflow-y-auto">
        {combinedError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {combinedError}
          </div>
        )}

        <LocationTracker
          position={geo.position}
          isWatching={geo.isWatching}
          isCapturing={tracking.isCapturing}
          error={null}
          trackedCount={tracking.trackedPoints.length}
          onStartGPS={geo.start}
          onStopGPS={geo.stop}
          onCapturePoint={handleCapturePoint}
          onStartCapture={tracking.startCapture}
          onStopCapture={tracking.stopCapture}
        />

        <div className="border-t border-slate-100 pt-4">
          <PolygonDrawer
            trackedPoints={tracking.trackedPoints}
            geofences={tracking.geofences}
            isSaving={tracking.isSaving}
            onSave={handleSaveGeofence}
            onClear={tracking.clearTrackedPoints}
          />
        </div>
      </div>
    </div>
  )
}

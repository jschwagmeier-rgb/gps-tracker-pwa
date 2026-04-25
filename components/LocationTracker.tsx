'use client'

import type { GeoPosition } from '@/hooks/useGeolocation'

interface LocationTrackerProps {
  position: GeoPosition | null
  isWatching: boolean
  isCapturing: boolean
  error: string | null
  trackedCount: number
  onStartGPS: () => void
  onStopGPS: () => void
  onCapturePoint: () => void
  onStartCapture: () => void
  onStopCapture: () => void
}

export default function LocationTracker({
  position,
  isWatching,
  isCapturing,
  error,
  trackedCount,
  onStartGPS,
  onStopGPS,
  onCapturePoint,
  onStartCapture,
  onStopCapture,
}: LocationTrackerProps) {
  return (
    <div className="flex flex-col gap-3">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {position && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-xs font-mono text-green-800 space-y-0.5">
          <div>Lat: {position.lat.toFixed(7)}</div>
          <div>Lon: {position.lon.toFixed(7)}</div>
          <div>Genauigkeit: ±{position.accuracy.toFixed(1)} m</div>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {!isWatching ? (
          <button
            onClick={onStartGPS}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 transition-colors"
          >
            GPS starten
          </button>
        ) : (
          <button
            onClick={onStopGPS}
            className="flex-1 rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-300 transition-colors"
          >
            GPS stoppen
          </button>
        )}

        {isWatching && !isCapturing && (
          <button
            onClick={onStartCapture}
            className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            Erfassung starten
          </button>
        )}

        {isCapturing && (
          <button
            onClick={onStopCapture}
            className="flex-1 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition-colors"
          >
            Erfassung stoppen
          </button>
        )}

        {isWatching && position && (
          <button
            onClick={onCapturePoint}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 active:scale-95 transition-all"
          >
            Punkt erfassen
          </button>
        )}
      </div>

      {trackedCount > 0 && (
        <p className="text-center text-sm text-slate-500">
          {trackedCount} Punkt{trackedCount !== 1 ? 'e' : ''} erfasst
          {trackedCount < 3 && ` (noch ${3 - trackedCount} für Polygon)`}
        </p>
      )}
    </div>
  )
}

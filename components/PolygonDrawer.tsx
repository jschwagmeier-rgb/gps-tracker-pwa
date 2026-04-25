'use client'

import { useState } from 'react'
import type { Geofence, LatLon } from '@/lib/supabase/types'

interface PolygonDrawerProps {
  trackedPoints: LatLon[]
  geofences: Geofence[]
  isSaving: boolean
  onSave: (name: string) => Promise<void>
  onClear: () => void
}

export default function PolygonDrawer({
  trackedPoints,
  geofences,
  isSaving,
  onSave,
  onClear,
}: PolygonDrawerProps) {
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)

  const canSave = trackedPoints.length >= 3 && name.trim().length > 0

  async function handleSave() {
    if (!canSave) return
    await onSave(name.trim())
    setSaved(true)
    setName('')
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
        Grundstück speichern
      </h2>

      <input
        type="text"
        placeholder="Name des Grundstücks"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      <div className="flex gap-2">
        <button
          onClick={handleSave}
          disabled={!canSave || isSaving}
          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-indigo-700 active:bg-indigo-800 transition-colors"
        >
          {isSaving ? 'Speichert…' : saved ? 'Gespeichert!' : 'Grundstück speichern'}
        </button>

        {trackedPoints.length > 0 && (
          <button
            onClick={onClear}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Löschen
          </button>
        )}
      </div>

      {trackedPoints.length >= 3 && (
        <p className="text-xs text-slate-400">
          Polygon mit {trackedPoints.length} Punkten bereit
        </p>
      )}

      {geofences.length > 0 && (
        <div className="mt-2">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Gespeicherte Grundstücke
          </h3>
          <ul className="space-y-1.5">
            {geofences.map((gf) => (
              <li
                key={gf.id}
                className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm"
              >
                <div className="font-medium text-amber-900">{gf.name}</div>
                {gf.area_sqm !== null && (
                  <div className="text-xs text-amber-700">
                    {gf.area_sqm >= 10000
                      ? `${(gf.area_sqm / 10000).toFixed(2)} ha`
                      : `${gf.area_sqm.toFixed(0)} m²`}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

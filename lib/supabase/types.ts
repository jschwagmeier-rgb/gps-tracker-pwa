export type LatLon = { lat: number; lon: number }

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Location {
  id: string
  user_id: string
  lat: number
  lon: number
  accuracy: number | null
  timestamp: string
  created_at: string
}

export interface Geofence {
  id: string
  user_id: string
  name: string
  polygon_points: LatLon[]
  area_sqm: number | null
  created_at: string
}

export interface GeofenceEvent {
  id: string
  geofence_id: string
  event_type: 'enter' | 'exit'
  timestamp: string
}

// DB-level row types: jsonb cols use Json (not LatLon[])
type GeofenceRow = Omit<Geofence, 'polygon_points'> & { polygon_points: Json }

export type Database = {
  public: {
    Tables: {
      locations: {
        Row: Location
        Insert: {
          id?: string | undefined
          user_id: string
          lat: number
          lon: number
          accuracy?: number | null | undefined
          timestamp?: string | undefined
          created_at?: string | undefined
        }
        Update: {
          id?: string | undefined
          user_id?: string | undefined
          lat?: number | undefined
          lon?: number | undefined
          accuracy?: number | null | undefined
          timestamp?: string | undefined
          created_at?: string | undefined
        }
        Relationships: []
      }
      geofences: {
        Row: GeofenceRow
        Insert: {
          id?: string | undefined
          user_id: string
          name: string
          polygon_points: Json
          area_sqm?: number | null | undefined
          created_at?: string | undefined
        }
        Update: {
          id?: string | undefined
          user_id?: string | undefined
          name?: string | undefined
          polygon_points?: Json | undefined
          area_sqm?: number | null | undefined
          created_at?: string | undefined
        }
        Relationships: []
      }
      geofence_events: {
        Row: GeofenceEvent
        Insert: {
          id?: string | undefined
          geofence_id: string
          event_type: 'enter' | 'exit'
          timestamp?: string | undefined
        }
        Update: {
          id?: string | undefined
          geofence_id?: string | undefined
          event_type?: ('enter' | 'exit') | undefined
          timestamp?: string | undefined
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

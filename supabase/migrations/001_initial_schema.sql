-- GPS-Tracker: initial schema
-- locations: GPS-Punkte pro User (aktuelle + History in einer Tabelle)
CREATE TABLE IF NOT EXISTS locations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL,
  lat         double precision NOT NULL,
  lon         double precision NOT NULL,
  accuracy    double precision,
  timestamp   timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- geofences: gespeicherte Grundstücks-Polygone
CREATE TABLE IF NOT EXISTS geofences (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL,
  name            text NOT NULL,
  polygon_points  jsonb NOT NULL DEFAULT '[]'::jsonb,
  area_sqm        double precision,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- geofence_events: Eintritt/Austritt-Logs
CREATE TABLE IF NOT EXISTS geofence_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  geofence_id uuid NOT NULL REFERENCES geofences(id) ON DELETE CASCADE,
  event_type  text NOT NULL CHECK (event_type IN ('enter', 'exit')),
  timestamp   timestamptz NOT NULL DEFAULT now()
);

-- RLS aktivieren
ALTER TABLE locations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE geofences      ENABLE ROW LEVEL SECURITY;
ALTER TABLE geofence_events ENABLE ROW LEVEL SECURITY;

-- Policies: jeder User sieht nur seine eigenen Daten
CREATE POLICY "users_own_locations"
  ON locations FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "users_own_geofences"
  ON geofences FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "users_own_geofence_events"
  ON geofence_events FOR ALL
  USING (
    geofence_id IN (SELECT id FROM geofences WHERE user_id = auth.uid())
  );

-- Indizes
CREATE INDEX IF NOT EXISTS idx_locations_user_id   ON locations(user_id);
CREATE INDEX IF NOT EXISTS idx_locations_timestamp  ON locations(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_geofences_user_id    ON geofences(user_id);
CREATE INDEX IF NOT EXISTS idx_geofence_events_gfid ON geofence_events(geofence_id);

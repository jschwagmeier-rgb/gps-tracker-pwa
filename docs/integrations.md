# Integrationen – GPS-Tracker PWA

Pro Dienst: Wrapper-Pfad, ENV-Vars, Verantwortlichkeiten, Do's/Don'ts.

## Supabase

- **Wrapper**:
  - `lib/supabase/admin.ts` – Service-Role, Lazy-Singleton `getServiceAdmin()`.
  - `lib/supabase/server.ts` – SSR-Client via `@supabase/ssr`, nutzt `next/headers` cookies.
  - `lib/supabase/client.ts` – Browser-Client für React-Komponenten.
- **Middleware**: `proxy.ts` – refresht Sessions bei jedem Request.
- **ENV**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_MANAGEMENT_TOKEN`.
- **Verantwortlichkeit**: einzige Datenbank; Auth (Cookie-Session); Locations + Geofences speichern.
- **Do**: `getServiceAdmin()` in Route-Handlern; `createClient()` aus `server.ts` für User-Session; Admin-Writes nach erfolgreichem Auth-Check.
- **Don't**: `createClient()` auf Modul-Ebene (Build-Crash). Kein direktes Supabase-SDK aus Browser-Code.

## Vercel Crons

- **Config**: `vercel.json`. Aktive Jobs:
  | Pfad | Schedule | Handler |
  |---|---|---|
  | `/api/cron/geofence-check` | `0 * * * *` | Stündlich Geofence-Events checken |
  | `/api/cron/location-cleanup` | `0 3 * * *` | Nightly Location-History archivieren |
- **ENV**: `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`.
- **Do**: jeder Handler beginnt mit
  ```ts
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  ```
- **Don't**: Cron-Handler ohne Auth-Check. Cron-Pfad in Code ohne Eintrag in `vercel.json`.

## Geolocation / Maps

- **Browser API**: `navigator.geolocation.watchPosition()` – GPS-Daten in Hook erfassen.
- **Map-Library**: **geplant** (Mapbox oder Leaflet für UI-Anzeige).
- **Wrapper**: `lib/location/` (Distance-Calc, GeoJSON-Utils).
- **ENV**: `NEXT_PUBLIC_MAPBOX_TOKEN` (oder alternative).
- **Verantwortlichkeit**: Karte rendern, Marken für User anzeigen.
- **Do**: GPS-Rohdaten vom Browser → Server via API. Server berechnet Abstände (konsistent).
- **Don't**: Geofence-Logik im Browser (Race Conditions). GPS-Token in Browser nicht exponieren.

## Web-Push

- **Wrapper**: `lib/notifications/service.ts` – `NotificationService.sendToUsers(ids, payload, event, householdId)` und `sendToHousehold(householdId, payload, event, excludeUserIds?)`.
- **Provider-Pattern**: `lib/notifications/web-push-provider.ts` – austauschbar (OneSignal/FCM wären Drop-in-Ersatz).
- **Typen**: `lib/notifications/types.ts` – `NotificationPayload`, `NotificationEvent`, `SendResult`.
- **Hook**: `hooks/usePushNotifications.ts` – Subscription-Management im Browser.
- **Endpoints**: `/api/push/subscribe`, `/api/push/test`, `/api/push/vapid-key`, `/api/push/migrate`.
- **ENV**: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
- **Do**: Neue Event-Typen als String-Literal in `NotificationEvent` ergänzen, bevor `sendToUsers(..., event, ...)` aufgerufen wird.
- **Don't**: `as any` beim Event-Argument. Kein direkter `web-push`-Aufruf in Routes.

## Nicht integriert (noch)

- **MQTT / IoT-Integration**: kein Code. Falls hinzukommt → neue Sektion + Wrapper.
- **Third-Party-Tracking (Amplitude, etc.)**: kein Code.
- **GitHub Actions**: kein `.github/workflows/`. CI/CD = nur Vercel-Preview.

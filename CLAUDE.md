# GPS-Tracker PWA – Claude-Index

Real-time GPS-Tracking für Familiennmitglieder mit PWA, Map-View, History und Geo-Fencing. Next.js 16.2.1 App-Router + Supabase + Vercel-Crons, TypeScript strict, Tailwind 4.

> Details zu Integrationen → `docs/integrations.md` · Modulgrenzen & ADRs → `docs/architecture.md` · Bekannte Schulden → `docs/tech-debt.md`

## Ordnerstruktur

| Pfad | Zweck |
|---|---|
| `app/` | App-Router: Dashboard-Seiten + API-Route-Handler |
| `app/api/tracking/` | GPS-Tracking-Endpoints (Locations einloggen, abrufen) |
| `app/api/geofences/` | Geo-Fence-Verwaltung (erstellen, checken, Events) |
| `app/api/cron/` | Vercel-Cron-Endpoints (per `Authorization: Bearer CRON_SECRET`) |
| `components/` | Shared React-Komponenten (Map, LocationCard, GeofenceList, Sidebar) |
| `lib/supabase/` | Client-Wrapper: `admin.ts` (service-role, lazy), `server.ts` (SSR), `client.ts` (browser) |
| `lib/notifications/` | Web-Push-Abstraktion (`service.ts`, `web-push-provider.ts`, `types.ts`) |
| `lib/location/` | Location-Processing (distance calc, map utils) |
| `lib/` | Einzel-Utilities (`branding.ts`, `config.ts`) |
| `hooks/` | Custom Hooks (`useLocation.ts`, `useTracking.ts`, `usePushNotifications.ts`) |
| `proxy.ts` | Middleware für Supabase-SSR-Session-Refresh |
| `vercel.json` | Cron-Definitionen |

## Integrationen (Übersicht)

| Dienst | Wrapper / Eintrittspunkt | Details |
|---|---|---|
| Supabase Admin (service-role) | `lib/supabase/admin.ts` → `getServiceAdmin()` | `docs/integrations.md` |
| Supabase SSR (auth) | `lib/supabase/server.ts` → `createClient()` | |
| Supabase Browser | `lib/supabase/client.ts` → `createClient()` | |
| Vercel Crons | `app/api/cron/*` + `vercel.json` | `docs/integrations.md` |
| Maps / Geo | **geplant: Mapbox oder Leaflet** | `docs/integrations.md` |
| Web-Push | `lib/notifications/service.ts` → `NotificationService` | `docs/integrations.md` |
| Geolocation API | Browser `navigator.geolocation` | PWA-Standort in realtime |

## Pattern-Regeln (imperativ)

- **Admin-Client** immer via `getServiceAdmin()` aus `lib/supabase/admin.ts` instanziieren. Niemals `createClient()` auf Modul-Ebene aufrufen – bricht den Build.
- **In API-Routen**, die einen eingeloggten User brauchen: `createClient()` aus `lib/supabase/server.ts` → `supabase.auth.getUser()` → Profil-Lookup für `household_id`. Referenz: `app/api/tracking/route.ts` (TBD).
- **In Cron-Routen**: erste Zeile des Handlers muss `Authorization: Bearer ${process.env.CRON_SECRET}` prüfen und bei Mismatch `401` zurückgeben.
- **Push-Notifications** nur über `NotificationService.sendToUsers()` oder `sendToHousehold()` (`lib/notifications/service.ts`). Neue Event-Typen in `lib/notifications/types.ts` (`NotificationEvent`) ergänzen – kein `as any`.
- **Supabase-Writes** aus Server-Code: Admin-Client. Aus Browser-Code: niemals direkt, immer über eine API-Route mit User-Check.
- **Keine HTTP-Roundtrips** zwischen API-Routen (kein `fetch('/api/…')` aus einem Handler heraus). Statt dessen die Logik in `lib/` extrahieren.
- **Next.js 16**: App-Router, nicht Pages-Router. Siehe `AGENTS.md` – auf Breaking-Changes in `node_modules/next/dist/docs/` prüfen bevor neue APIs benutzt werden.
- **TypeScript strict**: kein `any` ohne ESLint-Disable-Kommentar mit Begründung.

## Referenz-Dateien pro Pattern

| Pattern | Referenz | Status |
|---|---|---|
| Cron-Handler mit Auth + Admin-Write | `app/api/cron/*/route.ts` | Noch zu erstellen |
| User-authentifizierte API-Route mit Household-Scope | `app/api/tracking/route.ts` | Noch zu erstellen |
| Push-Notification-Versand | `app/api/cron/geofence-alert/route.ts` | Noch zu erstellen |
| Supabase-SSR-Middleware | `proxy.ts` | 1:1 von FamilienOS |

## Tabellen-Konventionen

Jede Tabelle hat: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `household_id uuid NOT NULL`, und Zeitstempel `created_at timestamptz DEFAULT now()` bzw. `recorded_at timestamptz NOT NULL` für Messdaten.

- `locations` – aktueller GPS-Status pro User
- `location_history` – Archiv aller Positions-Updates
- `geofences` – definierte Zonen (Home, Work, Schulen, etc.)
- `geofence_events` – Eintritt/Austritt Logs

## ENV-Variablen (Namen)

Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_MANAGEMENT_TOKEN`
App: `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`
Push: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
Maps: `NEXT_PUBLIC_MAPBOX_TOKEN` (oder `NEXT_PUBLIC_LEAFLET_URL` je nach Wahl)

## Aktive Cron-Jobs (`vercel.json`)

| Pfad | Schedule | Zweck |
|---|---|---|
| `/api/cron/geofence-check` | `0 * * * *` | Stündlich: Geofence-Events prüfen & Benachrichtigungen senden |
| `/api/cron/location-cleanup` | `0 3 * * *` | Nightly: alte Location-History archivieren/löschen |

## Lokale Arbeitsschritte

- Dev-Server: `npm run dev` (Port 3000)
- Build-Check: `npm run build`
- Lint: `npm run lint`
- Kein Test-Runner konfiguriert

## Worktrees

Dieses Repo wird mit Git-Worktrees gearbeitet. Claude-Sessions laufen meist in `.claude/worktrees/<name>`. Der Haupt-Branch heißt `main`.

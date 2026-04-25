# Architektur – GPS-Tracker PWA

## Modulgrenzen

```mermaid
flowchart TB
    subgraph UI [UI Layer]
      Pages[app/dashboard/**]
      Components[components/**]
      Hooks[hooks/**]
    end

    subgraph API [API Layer]
      Handlers[app/api/**]
      Proxy[proxy.ts]
    end

    subgraph Lib [Domain & Wrappers]
      SupabaseWrappers[lib/supabase/*]
      Location[lib/location/*]
      Notifications[lib/notifications/*]
      Utils[lib/branding · config]
    end

    subgraph External [External / Out-of-Process]
      Vercel[Vercel Cron]
      Supabase[(Supabase)]
      WebPush[(Web-Push VAPID)]
      Maps[(Mapbox / Leaflet)]
    end

    Pages --> Components
    Pages --> Hooks
    Pages --> Handlers
    Components --> Hooks
    Components --> Lib
    Hooks --> Lib
    Handlers --> Lib
    Handlers --> Supabase
    Proxy --> SupabaseWrappers

    Vercel --> Handlers
    Notifications --> WebPush
    Notifications --> Supabase
```

## Erlaubte Abhängigkeiten

| Von ↓ / Darf importieren → | `lib/*` | `components/*` | `hooks/*` | `app/api/*` | `app/(pages)/*` |
|---|---|---|---|---|---|
| `lib/*` | ja | **nein** | **nein** | **nein** | **nein** |
| `components/*` | ja | ja | ja | **nein** | **nein** |
| `hooks/*` | ja | **nein** | ja | **nein** | **nein** |
| `app/api/*` | ja (alle) | **nein** | **nein** | **nein** (kein API→API via `fetch`) | **nein** |
| `app/(pages)/*` | ja | ja | ja | über `fetch('/api/…')` | eigene Sub-Seiten |

Nur Server-Code (`app/api`, `app/dashboard/**/page.tsx` als Server Component) darf `lib/supabase/admin` und `lib/supabase/server` importieren. Browser-Code (`'use client'`) ausschließlich `lib/supabase/client`.

## Datenfluss

### User-Request (authentifiziert) – Location einloggen

```
Browser (PWA) ──▶ proxy.ts (Session refresh)
              ──▶ app/api/tracking/route.ts
                  · createClient() → supabase.auth.getUser()
                  · Profil-Lookup (user_id, household_id)
                  · getServiceAdmin() → INSERT locations + location_history
              ──▶ JSON { success: true }
Browser ◀──
```

### Browser-Geolocation Hook

```
'use client' Hook (useLocation.ts)
  · navigator.geolocation.watchPosition()
  · Alle 10–30s: POST /api/tracking
    └─ Throttle: nur bei Distanz-Änderung >50m oder Timeout
```

### Cron → Geofence-Check → Push

```
Vercel ──▶ /api/cron/geofence-check/route.ts
         · assert Authorization: Bearer CRON_SECRET
         · getServiceAdmin() → query locations & geofences
         · distance calc für jeden User
         · bei Eintritt/Austritt:
           └─ INSERT geofence_events
           └─ NotificationService.sendToUsers() → WebPush VAPID
```

## ADR-ähnliche Kern-Entscheidungen

### ADR-01 – Supabase als einzige Datenbank

- **Status**: akzeptiert
- **Kontext**: kleines Team, managed Postgres + Auth gewünscht.
- **Konsequenz**: Keine separate Auth, DDL via `/migrate`-Routen.

### ADR-02 – App-Router statt Pages-Router

- **Status**: akzeptiert
- **Kontext**: Next.js 16; App-Router ist Default.
- **Konsequenz**: Server Components Standard; `'use client'` für interaktive UI.

### ADR-03 – Browser Geolocation + Server-Side Geofence-Check

- **Status**: akzeptiert
- **Kontext**: PWA mit Background-Sync; Geofence-Logik gehört auf den Server (konsistent, alle User).
- **Konsequenz**: Hook sendet rohe GPS-Daten; Server berechnet Eintritt/Austritt.

### ADR-04 – Web-Push via Provider-Pattern

- **Status**: akzeptiert
- **Kontext**: VAPID reicht aktuell; Wechsel zu OneSignal/FCM soll ohne Änderungen möglich sein.
- **Konsequenz**: `NotificationService` einzige Call-Site; neue Provider = neue Klasse.

### ADR-05 – Lazy Supabase-Admin-Client

- **Status**: akzeptiert
- **Kontext**: Next.js evaluiert Module zur Build-Zeit; ENV-Vars nicht garantiert.
- **Konsequenz**: Alle Service-Role-Zugriffe via `getServiceAdmin()`. Keine Module-Level-`createClient()`.

## Neue Integration hinzufügen (Leitfaden)

1. Wrapper in `lib/<dienst>/client.ts` anlegen.
2. Falls Server-Push: Event-Typ in `lib/notifications/types.ts` ergänzen.
3. API-Route(s) in `app/api/<feature>/` anlegen; Auth-Pattern von bestehenden kopieren.
4. ENV-Namen in `CLAUDE.md` + `docs/integrations.md` dokumentieren.
5. Cron-Job in `vercel.json` registrieren (falls nötig).
6. ADR hier ergänzen.

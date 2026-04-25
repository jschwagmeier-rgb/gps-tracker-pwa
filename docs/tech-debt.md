# Tech-Debt

Stand: 2026-04-25. Wird laufend aktualisiert.

Aufwand: S = <1 h · M = 1–4 h · L = halber Tag · XL = mehr.

## Kritisch

| ID | Datei(en) | Problem | Lösung | Aufwand |
|---|---|---|---|---|
| KRIT-1 | `/api/*/migrate/route.ts` (wenn vorhanden) | Migrate-Routen sind öffentlich aufrufbar; nutzen Service-Role-Token → Privileg-Eskalation. | Jeden Handler hinter `CRON_SECRET`-Check stellen oder nach einmaliger Nutzung löschen. | M |

## Wichtig

| ID | Datei(en) | Problem | Lösung | Aufwand |
|---|---|---|---|---|
| WICHTIG-1 | `app/api/tracking/route.ts`, `app/api/geofences/route.ts` (etc.) | Auth-Preamble (getUser + Profil-Lookup) wird kopiert. | Helper `lib/auth/require-user.ts` → `requireUser(): { user, householdId }`. Routes umstellen. | M |
| WICHTIG-2 | `app/api/cron/*.ts` | Cron-Secret-Check wird 2+ mal kopiert. | Helper `lib/cron/auth.ts` → `assertCronAuth(req): NextResponse \| null`. | S |
| WICHTIG-3 | `hooks/useLocation.ts` | Geofence-Berechnung soll nicht im Hook sein. | Hook nur GPS → POST, Server macht Distanz-Calc in Cron. | M |

## Nice-to-have

| ID | Datei(en) | Problem | Lösung | Aufwand |
|---|---|---|---|---|
| NICE-1 | `README.md` | Unveränderte Next.js-Boilerplate. | Durch Projekt-README ersetzen (2 Sätze, `npm run dev`, Links auf Doku). | S |
| NICE-2 | `app/dashboard/map/page.tsx` (TBD) | Keine Error-Handling bei GPS-Permission-Denial. | Fallback-UI + Erklär-Dialog. | M |

## Nicht aufgeführt (bewusste Entscheidungen)

- **Browser-Geofencing nicht ideal**: Geofence-Check auf dem Server ist sicherer und konsistenter. Client-Side Calc nur für UI-Feedback.

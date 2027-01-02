# Architecture decisions

> **Status:** Placeholder — use ADR-style entries as decisions are made.

## Template

```markdown
### ADR-NNN: Title

**Date:** YYYY-MM-DD  
**Status:** Proposed | Accepted | Superseded

**Context:** …

**Decision:** …

**Consequences:** …
```

## Log

| ID      | Title                                      | Status   |
| ------- | ------------------------------------------ | -------- |
| ADR-001 | Supabase data layer (repository + service) | Accepted |
| ADR-002 | The kiosk tablet is paired, never signed in | Accepted |

### ADR-001: Supabase data layer (repository + service)

**Date:** 2026-03-30  
**Status:** Accepted

**Context:** MVP needs typed Postgres access with business-level isolation and a strict UI → hooks → services → repository boundary.

**Decision:** Use `@supabase/supabase-js` + `@supabase/ssr` for clients; class-based repositories in `src/repository/`; Zod-validated services in `src/services/`; TanStack Query hooks in `src/hooks/queries/`. Schema in `supabase/migrations/` with `business_members` for RLS.

**Consequences:** Components must not import Supabase or repositories directly. Auth/onboarding must create or join `business_members` rows. Dashboard analytics computed in services in a later task.

### ADR-002: The kiosk tablet is paired, never signed in

**Date:** 2027-01-02  
**Status:** Accepted

**Context:** Customers use the kiosk on a shared tablet. Any shop login, even a staff one, can read the whole book.

**Decision:** The owner makes a one-time code in Settings. The tablet swaps it for a random token kept in an httpOnly cookie, which opens only the `kiosk_*` database functions. `/kiosk` skips the signed-in providers and refuses to start while a member is signed in on that browser. Customers only ask to pay; staff confirm the money on `/waiting`.

**Consequences:** Disconnecting a tablet in Settings stops it at once. Kiosk text lives in `src/features/kiosk/copy.ts` until the app has shared translations. The kiosk needs an internet connection.

# Architecture

```
src/
  lib/core/            Astronomy and arithmetic only: ephemeris, ayanamsa, houses, time, nakshatra tables
  lib/engines/
    vedic/             Parashari (chart, vargas, Shadbala, Ashtakavarga, yogas, transits, matching) and Jaimini
    kp/                Cusps, sub lords, significators, ruling planets, horary, event timing
    western/           Natal, aspects, transits, synastry, composite, progressions, solar return
    panchang/          Limbs, muhurtas, festivals by rule, month calendar
    numerology/
  lib/charts/          Charts as lists of vector shapes, used by both the web view and the PDF
  lib/server/          Database, sessions, API wrapper, geocoding, explanations, PDF
  lib/shared/          Validation schemas and settings used on both sides
  components/          Design system, interactive charts, forms, feature panels
  app/                 Pages and API routes
drizzle/               SQL migrations
scripts/               Migration, seeding, reference-data generators (Python, development only)
tests/                 unit, integration, e2e, fixtures
```

## Engine independence

An engine may import from `lib/core` and nowhere else. ESLint enforces this (`no-restricted-imports`), and `tests/unit/kp-western.test.ts` fails if it is broken. Each engine keeps its own sign rulers, dignities and interpreter, even where tables look alike. `lib/core/nakshatra.ts` holds only the 27 names and the Vimshottari proportions, because both sidereal engines need that arithmetic.

The user's settings have one block per system, so changing the Vedic ayanamsa cannot move a KP cusp.

## Adding a system

1. Create `lib/engines/<name>` with a `report(birth, now, settings)` function that returns `interpretations: Interpretation[]`.
2. Add a settings block in `lib/shared/settings.ts` and a cached wrapper in `lib/server/astro.ts`.
3. Add the name to `SYSTEMS` in `lib/shared/schemas.ts` and to the lists in `eslint.config.mjs` and the independence test.
4. Add a page. The `Reading`, `ChartFrame` and `Table` components work with any engine.

## Requests

Pages are server components. They read the session, load rows scoped to the user, and call the engines directly. Results are cached in memory, keyed by birth data, settings, engine version and time rounded to ten minutes. Each distinct calculation is recorded in `calculation_history` with its settings and engine version.

All writes go through API routes wrapped by `route()` in `lib/server/api.ts`, which applies, in order: origin check, session, rate limit, size limit, Zod validation, one error format and structured logging.

## API

| Route | Methods | Notes |
|---|---|---|
| `/api/auth/register`, `login`, `logout`, `guest`, `password` | POST | |
| `/api/auth/google`, `/callback` | GET | Off unless configured |
| `/api/account` | GET, DELETE | Export as JSON, delete everything |
| `/api/profiles`, `/[id]`, `/select`, `/samples` | GET, POST, PUT, DELETE | |
| `/api/calc/vedic`, `kp`, `western` | GET | `?profileId=`, full result with settings |
| `/api/kp/horary`, `/api/match`, `/api/explain` | POST | |
| `/api/panchang`, `/api/panchang/month` | GET | Public, `?date=&lat=&lon=&timezone=` |
| `/api/geocode` | GET | `?q=`, `&online=1`, or `?lat=&lon=` |
| `/api/charts`, `/api/interpretations`, `/api/reports` | POST, DELETE | Reports also list with GET |
| `/api/reports/[id]/pdf` | GET | Rebuilt on every request |
| `/api/settings`, `/api/health` | GET, PUT / GET | |

## Security

- Passwords: scrypt (N = 32768, 16-byte salt). Sessions: random 256-bit tokens, stored only as SHA-256 hashes, in an HttpOnly, SameSite=Lax cookie.
- Every query is filtered by user id. Tests check that another account gets 404.
- Rate limits live in PostgreSQL so they hold across serverless instances.
- Google accounts are never linked automatically to a password account with the same email, because that email was never verified.
- Content Security Policy, HSTS, `nosniff` and `frame-ancestors 'none'` are set in `next.config.ts`. Scripts allow `'unsafe-inline'`, which Next.js needs for static pages without nonces.
- AI requests contain computed placements and the typed question, not the name, date, time or place.

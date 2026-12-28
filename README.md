# Nakshatra Observatory

Vedic Jyotish, KP and Western astrology in one Next.js application, with Panchang, Kundli matching, numerology and PDF reports. The three astrology engines share astronomy only and never each other's rules.

## Run it locally

You need Node.js 20.9 or newer. Nothing else: no database server, no API key.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose **Explore as a guest with sample charts**. Data is stored in `./.data` by PGlite, which is PostgreSQL compiled to WebAssembly. Delete that folder to start again.

To use your own PostgreSQL instead:

```bash
cp .env.example .env.local      # set DATABASE_URL there
DATABASE_URL=postgres://... npm run db:migrate
npm run dev
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository. `vercel.json` already sets the framework and build command.
3. Create a PostgreSQL database. Neon and Supabase have free plans, and Vercel's Storage tab can add one. Use the **pooled** connection string.
4. Add these environment variables for Production (and Preview, with a separate database):
   - `DATABASE_URL`: the pooled connection string
   - `APP_URL`: the final address, such as `https://example.com`
   - `CONTACT_EMAIL`: your address, sent to OpenStreetMap as its policy asks
5. Deploy. The build applies migrations first, then builds.
6. Open `/api/health`. It should answer `{"ok":true,...,"database":"postgres"}`.

`vercel.json` runs functions in Mumbai (`bom1`). Change `regions` to the region nearest your database.

**Google sign-in (optional).** In Google Cloud, create an OAuth client of type *Web application* with the redirect URI `<APP_URL>/api/auth/google/callback`. Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

**AI wording (optional, paid).** Set `ANTHROPIC_API_KEY`. Without it, "Explain in full" uses the built-in rule engine and says so.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Development server, production build, production server |
| `npm run check` | Types, lint, unit and integration tests, then a production build |
| `npm test` | Unit and integration tests |
| `npm run test:e2e` | Browser tests against the last production build. First time: `npx playwright install chromium`, or set `CHROME_PATH` |
| `npm run db:generate` | Create a migration after editing `src/lib/server/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed -- email password` | Add a demo account to `DATABASE_URL` |

## Services used

| Need | Service | Cost and key |
|---|---|---|
| Planet positions | Astronomy Engine, inside the app | Free, none |
| City search | About 7,300 bundled cities (`city-timezones`) | Free, none |
| Smaller places | OpenStreetMap Nominatim, only when "Search map" is pressed | Free, none. One request a second, cached |
| Time zones | IANA rules in Node.js and `@photostructure/tz-lookup` | Free, none |
| Database | Any PostgreSQL, or PGlite locally | Free plans exist |
| AI wording | Anthropic API | Paid, optional |

No integration is mocked. The only invented data are the three sample people, labelled "Fictional sample" in the interface and in PDFs.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `DATABASE_URL is not set` on Vercel | Add it to the environment (Preview is separate) and redeploy |
| Build fails at `scripts/migrate.ts` | The build cannot reach the database. Check the string, `sslmode=require` and any IP allow-list |
| `too many connections` | Use the pooled connection string |
| PDF returns 500 | Fonts were not bundled. Keep `outputFileTracingIncludes` in `next.config.ts` |
| Local data looks broken | Stop the server and delete `.data`. Only one process can open it at a time |
| "Search map" says it cannot reach OpenStreetMap | The network blocks it, or the limit was reached. Pick a listed city or type coordinates |
| Google sign-in fails | `APP_URL` and the redirect URI must match exactly |

## More documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Calculation methods and conventions](docs/CALCULATIONS.md)
- [Test results and known limitations](docs/TEST_RESULTS.md)

Fonts: Eczar and Mukta (SIL OFL 1.1). Astronomy Engine: MIT. City list: `city-timezones` (MIT). Map search results: © OpenStreetMap contributors (ODbL). Swiss Ephemeris and PyJHora were used only to produce test reference numbers. They are not included, so their AGPL terms do not apply to this application.

# Test results and known limitations

Run on 25 December 2026 with Node.js 22.24, Next.js 16.5.3 and Chrome.

| Check | Result |
|---|---|
| TypeScript, strict | No errors |
| ESLint | No errors or warnings |
| Unit and integration tests (Vitest) | 109 of 109 passed |
| End-to-end tests (Playwright, desktop and Pixel 7) | 10 of 10 passed, on PGlite and on PostgreSQL 19 |
| `next build` | Passed |
| `vercel build --prod` in a clean copy after `npm ci` | Passed. PDF function 7.8 MB, fonts included |
| `npm audit --omit=dev` | 0 vulnerabilities |

**Not tested:** a live Vercel deployment, real Google sign-in, a real AI response and a live OpenStreetMap search. Those services could not be reached from the build environment. Their failure paths are tested, except for Google sign-in.

## Accuracy

Largest difference found, in arcseconds unless stated:

| Compared with | Items | Worst |
|---|---|---|
| NASA/JPL DE421, 24 dates, 1906-2044 | Sun, Moon, planets | 18 (Neptune) |
| Swiss Ephemeris, 3,300 dates, 1900-2056 | Sun, Moon, planets | 20 (Venus) |
| Swiss Ephemeris, 3,300 dates | True node | 53 |
| Swiss Ephemeris, 40 charts, up to latitude 60° | Placidus, Koch, Porphyry and Campanus cusps | under 1 |
| Swiss Ephemeris, 40 dates | Six ayanamsas | under 1 |
| Swiss Ephemeris, 12 place-dates | Sunrise, sunset, moonrise, moonset | 7 seconds of time |
| PyJHora, 6 births | 15 divisional charts, five Ashtakavarga tables, Sthana and Drik Bala | Match, apart from the moolatrikona degree rule and small Drik Bala differences on two planets (up to 7 virupas) |
| Published New Delhi calendars | 19 festival dates in 2025 and 2026 | All match |

Hora (D2), the Moon and Venus Ashtakavarga tables, and Kala, Dig and Cheshta Bala use different conventions in PyJHora, so they were not confirmed that way. They are covered by rule-based tests and by the conventions in [CALCULATIONS.md](CALCULATIONS.md). KP results were tested for internal consistency and known sub boundaries, not against another KP program.

## Known limitations

- A position within about 20 arcseconds of a boundary can fall on either side. This matters most for KP sub-sub lords.
- Dates from 1800 to 2100 are accepted. Accuracy was measured only from 1900 to 2056.
- Holika Dahan 2026 is given as 2 March. Several calendars print 3 March.
- Chiron, asteroids, Lajjitadi avasthas, Ashtakavarga reductions (shodhana) and rectification of birth time are not included.
- There is no email service, so addresses are not verified and a forgotten password cannot be reset by email.
- Guest accounts are ordinary rows and are not removed automatically.
- The interface is in English, with Sanskrit terms.
- `drizzle-kit`, a development tool, pulls in an old `esbuild` with a moderate advisory about its development server. It is not used at runtime.
- Interpretations are rule-based tradition. They have no demonstrated predictive validity.

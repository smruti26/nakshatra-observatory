# Calculation methods and conventions

Texts and schools disagree on many details. This file states each choice, so results can be reproduced and compared.

## Astronomy

- Apparent geocentric positions from Astronomy Engine: light time, aberration, true equinox of date.
- Sidereal longitude = apparent tropical longitude − nutation − mean ayanamsa, the Swiss Ephemeris convention.
- Ayanamsas are fixed at J2000 from their traditional epochs and carried with IAU 2006 precession. True Chitrapaksha follows Spica with proper motion. KP New is 22°22′15″ on 15 April 1900 + 50.2388475″t + 0.000111″t².
- Placidus and Koch do not exist inside the polar circles. Porphyry is used there and the page says so.
- Rise and set: upper limb, standard refraction, sea level.
- Civil time uses IANA history. A clock time that occurred twice takes the first occurrence, with a warning.

## Vedic, Parashari

| Topic | Choice |
|---|---|
| Houses | Whole sign. Bhava Chalit is shown separately, by Sripati |
| Aspects | Full aspects only: 7th for all; Mars 4, 8; Jupiter 5, 9; Saturn 3, 10; nodes 7th only |
| D2 | Parashara: Leo and Cancer only |
| D30 | Unequal parts 5, 5, 8, 7, 5 |
| Friendship | Compound (natural plus temporary) from D1 |
| Combustion | Moon 12°, Mars 17°, Mercury 14° (12° retrograde), Jupiter 11°, Venus 10° (8°), Saturn 15° |
| Functional nature | Laghu Parashari house lordship |
| Shadbala minimums | BPHS: 390, 360, 300, 420, 390, 330, 300 virupas, Sun to Saturn |
| Moolatrikona in Saptavargaja | Only within its own degrees |
| Year and month lords | Surya Siddhanta count from creation, in 360 and 30 day units |
| Hora lord | Twelve equal parts of the actual day and of the actual night |
| Cheshta Bala | From mean longitudes; Sun uses Ayana Bala, Moon uses Paksha Bala |
| Ashtakavarga | Varahamihira's tables. Rahu and Ketu excluded |
| Dasha year | 365.25 days by default; 365.2425 and 360 available |
| Transits | Phaladeepika's favourable houses from the Moon, with vedha |

**Yoga strength** (0-100): each planet starts at 50 and is adjusted for Shadbala, dignity in D1 and D9, vargottama, combustion, house, and benefic or malefic contact. The result is 60% mean and 40% minimum of the partners, less 8 for each unmet condition and 12 for each weakening factor. 62 and above is strong, 42 to 61 moderate.

**Reading scores**: each step has a weight from −2 to +2. The mean is mapped to 0-100 with 50 neutral. These weights are this application's own. They are not from a classical text and carry no statistical meaning.

## Vedic, Jaimini

Seven karakas (eight optional, Rahu measured from the end of its sign). Sign aspects. Arudhas with the 1st/7th exception. Chara dasha by K. N. Rao's method, with the stronger lord for Scorpio and Aquarius.

## KP

Placidus cusps, KP New ayanamsa and true node by default. Significators at four levels: A star of occupant, B occupant, C star of owner, D owner. Nodes act for planets within 3°20′ and for their sign lord. Promise is judged from the star lord and then the position of the cuspal sub lord. Timing lists Dasha-Bhukti-Antara periods whose lords together signify all required houses. The house groups are in `KP_EVENTS`. Some teachers use other groups.

## Western

Tropical. Orbs: conjunction and opposition 8°, square and trine 7°, sextile 5°, quincunx 2.5°; ×1.2 with Sun or Moon, ×0.6 with angles, nodes and Fortune. Composite by midpoints. Progressed Midheaven by solar arc in longitude.

## Panchang

Festivals are found by month, tithi and the part of the day at which that tithi must be present (sunrise, midday, afternoon, dusk, midnight, moonrise). Ekadashi uses the sunrise rule. The Vaishnava rule can give the next day. Bhadra is not used to move Holika Dahan or Raksha Bandhan.

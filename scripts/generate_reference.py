"""Development-only. Regenerates tests/fixtures/*.json from two independent sources:
  * Swiss Ephemeris (pyswisseph, built-in Moshier theory, no data files)
  * NASA/JPL DE421 read with Skyfield (astrometric -> apparent -> ecliptic of date)
Neither package is a runtime dependency of the application.
  pip install pyswisseph skyfield skyfield-data
"""
import json, random, warnings, os
warnings.filterwarnings("ignore")
import swisseph as swe
from skyfield.api import load, load_file
from skyfield_data import get_skyfield_data_path
from skyfield.framelib import ecliptic_frame
out = os.path.join(os.path.dirname(__file__), "..", "tests", "fixtures")
F = swe.FLG_MOSEPH | swe.FLG_SPEED
B = dict(Sun=0, Moon=1, Mercury=2, Venus=3, Mars=4, Jupiter=5, Saturn=6, Uranus=7, Neptune=8, Pluto=9, MeanNode=10, TrueNode=11)
AY = dict(fagan=0, lahiri=1, raman=3, krishnamurti=5, yukteshwar=7, true_chitra=27, kp_vp291=45)
random.seed(108)
cases = []
for i in range(40):
    y = 1905 + i * 3.6
    jd = swe.julday(int(y), random.randint(1, 12), random.randint(1, 28), random.random() * 24)
    lat, lon = (random.uniform(-58, 60), random.uniform(-179, 179)) if i % 2 else (random.uniform(8, 34), random.uniform(69, 95))
    c = dict(jd=jd, lat=lat, lon=lon, bodies={}, ayanamsa={}, houses={}, sidereal_lahiri={})
    for n, b in B.items():
        r, _ = swe.calc_ut(jd, b, F); c["bodies"][n] = [r[0], r[1], r[3]]
    for n, m in AY.items():
        swe.set_sid_mode(m); c["ayanamsa"][n] = swe.get_ayanamsa_ex_ut(jd, swe.FLG_MOSEPH | swe.FLG_NONUT)[1]
    swe.set_sid_mode(1)
    for n in ("Sun", "Moon", "Saturn"):
        c["sidereal_lahiri"][n] = swe.calc_ut(jd, B[n], F | swe.FLG_SIDEREAL)[0][0]
    for h in "PKOC":
        cusps, asc = swe.houses(jd, lat, lon, h.encode()); c["houses"][h] = list(cusps)
    c["asc"], c["mc"], c["armc"] = asc[0], asc[1], asc[2]
    cases.append(c)
json.dump(cases, open(f"{out}/swisseph.json", "w"))

ts = load.timescale(); eph = load_file(get_skyfield_data_path() + "/de421.bsp")
J = dict(Sun="sun", Moon="moon", Mercury="mercury", Venus="venus", Mars="mars", Jupiter="jupiter barycenter", Saturn="saturn barycenter",
         Uranus="uranus barycenter", Neptune="neptune barycenter", Pluto="pluto barycenter")
jc = []
for i in range(24):
    t = ts.utc(1906 + i * 6, random.randint(1, 12), random.randint(1, 28), random.randint(0, 23), random.randint(0, 59))
    d = dict(tt=t.tt, bodies={})
    for n, k in J.items():
        la, lo, _ = eph["earth"].at(t).observe(eph[k]).apparent().frame_latlon(ecliptic_frame); d["bodies"][n] = [lo.degrees, la.degrees]
    jc.append(d)
json.dump(jc, open(f"{out}/jpl_de421.json", "w"))

rs = []
for (n, la, lo) in [("Delhi", 28.6139, 77.209), ("Chennai", 13.0827, 80.2707), ("London", 51.5074, -0.1278), ("Sydney", -33.8688, 151.2093)]:
    for (y, m, d) in [(1990, 1, 15), (2024, 6, 21), (2026, 10, 2)]:
        # start at local midnight (approx, by longitude)
        jd0 = swe.julday(y, m, d, 0) - lo / 360
        r = dict(place=n, lat=la, lon=lo, jd0=jd0)
        for nm, b, f in [("sunrise", 0, swe.CALC_RISE), ("sunset", 0, swe.CALC_SET), ("moonrise", 1, swe.CALC_RISE), ("moonset", 1, swe.CALC_SET)]:
            r[nm] = swe.rise_trans(jd0, b, f, (lo, la, 0), 1013.25, 10.0, swe.FLG_MOSEPH)[1][0]
        rs.append(r)
json.dump(rs, open(f"{out}/riseset.json", "w"))
J2000 = 2451545.0
for n, m in AY.items():
    swe.set_sid_mode(m); print(n, [round(swe.get_ayanamsa_ex(j, swe.FLG_MOSEPH | swe.FLG_NONUT)[1], 8) for j in (2415020.0, J2000, 2469807.5)])

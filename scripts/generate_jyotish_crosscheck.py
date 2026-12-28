"""Development-only. Independent cross-check of vargas, Ashtakavarga and Shadbala parts with PyJHora (AGPL, not shipped).
Writes /tmp/jhora.json; tests/fixtures/jyotish_crosscheck.json keeps the fields that share a convention with this app.
  pip install PyJHora pyswisseph
"""
import json,warnings;warnings.filterwarnings("ignore")
from jhora import utils,const
from jhora.panchanga import drik
from jhora.horoscope.chart import charts,ashtakavarga,strength
import swisseph as swe
place=drik.Place("Delhi",28.6139,77.209,5.5)
out=[]
drik.set_ayanamsa_mode("LAHIRI")
for dob,tob in [((1990,8,15),(10,30,0)),((1975,3,2),(23,10,0)),((2001,11,20),(4,45,0)),((1962,6,9),(17,20,0)),((1984,1,28),(13,5,0)),((2010,9,30),(6,30,0))]:
    jd=utils.julian_day_number(dob,tob); r=dict(dob=dob,tob=tob,vargas={})
    for d in (1,2,3,4,7,9,10,12,16,20,24,27,30,40,45,60):
        pp=charts.divisional_chart(jd,place,divisional_chart_factor=d) if d>1 else charts.rasi_chart(jd,place)
        r["vargas"][d]=[x[1][0] for x in pp[:10]]
        if d==1: r["lon"]=[x[1][0]*30+x[1][1] for x in pp[:10]]
    h=utils.get_house_planet_list_from_planet_positions(charts.rasi_chart(jd,place)[:8])
    try:
        b,s,_=ashtakavarga.get_ashtaka_varga(h); r["bav"]=[list(map(int,x)) for x in b]; r["sav"]=list(map(int,s))
    except Exception as e: r["bav"]=str(e)
    try:
        r["shadbala"]=[[float(y) for y in x] for x in strength.shad_bala(jd,place)]
    except Exception as e: r["shadbala"]=repr(e)
    out.append(r)
json.dump(out,open("/tmp/jhora.json","w")); print(json.dumps(out[0])[:2500])

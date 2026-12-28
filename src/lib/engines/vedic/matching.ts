import { houseFrom } from "@/lib/core/angles";
import type { Graha } from "@/lib/core/nakshatra";
import { NAKSHATRAS } from "@/lib/core/nakshatra";
import { RASHIS } from "@/lib/core/zodiac";
import { naturalRelation, SIGN_LORD } from "./constants";
import type { VedicChart } from "./chart";

export interface Koota { name: string; max: number; score: number; a: string; b: string; tests: string; explanation: string; exception?: string }
export interface Manglik { present: boolean; from: { lagna: boolean; moon: boolean; venus: boolean }; house: number; cancellations: string[]; effective: boolean; text: string }
export interface MatchResult { kootas: Koota[]; total: number; adjustedTotal: number; manglik: { a: Manglik; b: Manglik; balanced: boolean; text: string }; factors: { name: string; text: string; tone: "good" | "mixed" | "care" }[]; summary: string; limitations: string[] }

const VARNA = ["Kshatriya", "Vaishya", "Shudra", "Brahmin"], VRANK: Record<string, number> = { Brahmin: 4, Kshatriya: 3, Vaishya: 2, Shudra: 1 };
const GANA = "DMRMDMDDRRMMDRDRDRRMMDRRMMD";
const GN: Record<string, string> = { D: "Deva", M: "Manushya", R: "Rakshasa" };
const YONI = ["Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat", "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer", "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant"];
const YORDER = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"];
const YM = [[4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1], [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2], [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4]];
const NADI = "AMEEMAAMEEMAAMEEMAAMEEMAAME";
const NN: Record<string, string> = { A: "Adi (Vata)", M: "Madhya (Pitta)", E: "Antya (Kapha)" };
export type VashyaGroup = "Chatushpada" | "Manava" | "Jalachara" | "Vanachara" | "Keeta";
export function vashya(sign: number, deg: number): VashyaGroup {
  if (sign === 8) return deg < 15 ? "Manava" : "Chatushpada";
  if (sign === 9) return deg < 15 ? "Chatushpada" : "Jalachara";
  return (["Chatushpada", "Chatushpada", "Manava", "Jalachara", "Vanachara", "Manava", "Manava", "Keeta", "", "", "Manava", "Jalachara"] as VashyaGroup[])[sign];
}
const VG: VashyaGroup[] = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"];
/** Rows: groom, columns: bride. */
const VT = [[2, 1, 1, 0.5, 1], [1, 2, 0.5, 0, 1], [1, 0.5, 2, 1, 1], [0, 0, 0, 2, 0], [1, 1, 1, 0, 2]];
const MAITRI = (a: Graha, b: Graha) => { const x = naturalRelation(a, b), y = naturalRelation(b, a), s = x + y; return a === b || s === 2 ? 5 : s === 1 ? 4 : x === 0 && y === 0 ? 3 : s === 0 ? 1 : s === -1 ? 0.5 : 0; };

/** `a` takes the traditional groom column and `b` the bride column; several kootas are directional. */
export function ashtakoota(a: VedicChart, b: VedicChart): Koota[] {
  const A = a.planets.Moon, B = b.planets.Moon, na = A.nakshatra, nb = B.nakshatra;
  const va = VARNA[A.sign % 4], vb = VARNA[B.sign % 4], gA = GANA[na], gB = GANA[nb];
  const wa = vashya(A.sign, A.degree), wb = vashya(B.sign, B.degree);
  const taraN = (f: number, t: number) => (((t - f + 27) % 27) % 9) + 1, tab = taraN(nb, na), tba = taraN(na, nb), okT = (t: number) => ![3, 5, 7].includes(t);
  const TN = ["", "Janma", "Sampat", "Vipat", "Kshema", "Pratyak", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"];
  const yo = YM[YORDER.indexOf(YONI[na])][YORDER.indexOf(YONI[nb])];
  const la = SIGN_LORD[A.sign], lb = SIGN_LORD[B.sign], maitri = MAITRI(la, lb);
  const gana = gA === gB ? 6 : gA + gB === "DM" ? 6 : gA + gB === "MD" ? 5 : gA + gB === "DR" ? 1 : gA + gB === "RD" ? 1 : 0;
  const h = houseFrom(A.sign, B.sign), pair = [Math.min(h, houseFrom(B.sign, A.sign)), Math.max(h, houseFrom(B.sign, A.sign))].join("/");
  const badBh = ["2/12", "5/9", "6/8"].includes(pair), bhEx = badBh && (la === lb || naturalRelation(la, lb) + naturalRelation(lb, la) === 2);
  const nadiBad = NADI[na] === NADI[nb];
  const nadiEx = nadiBad && ((A.sign === B.sign && na !== nb) || (na === nb && A.sign !== B.sign) || (na === nb && A.pada !== B.pada));
  return [
    { name: "Varna", max: 1, score: VRANK[va] >= VRANK[vb] ? 1 : 0, a: va, b: vb, tests: "Working temperament", explanation: "One point when the first person's varna by Moon sign is equal or higher. It is a classification of temperament, not of social standing." },
    { name: "Vashya", max: 2, score: VT[VG.indexOf(wa)][VG.indexOf(wb)], a: wa, b: wb, tests: "Mutual influence", explanation: "Compares the natural group of each Moon sign to judge responsiveness." },
    { name: "Tara", max: 3, score: (okT(tab) ? 1.5 : 0) + (okT(tba) ? 1.5 : 0), a: TN[tab], b: TN[tba], tests: "Well-being and timing", explanation: "Counts from one birth star to the other in both directions; Vipat, Pratyak and Naidhana give no points." },
    { name: "Yoni", max: 4, score: yo, a: YONI[na], b: YONI[nb], tests: "Physical affinity", explanation: yo === 0 ? "These animal symbols are traditional enemies." : yo === 4 ? "The same animal symbol gives full marks." : "Scored from the fourteen-animal affinity table." },
    { name: "Graha Maitri", max: 5, score: maitri, a: la, b: lb, tests: "Friendship of minds", explanation: "Uses the natural friendship of the two Moon-sign lords. Many astrologers give this koota extra weight." },
    { name: "Gana", max: 6, score: gana, a: GN[gA], b: GN[gB], tests: "Temperament", explanation: gA === gB ? "The same gana suggests similar reactions." : "Different ganas suggest different instincts under stress." },
    { name: "Bhakoot", max: 7, score: badBh ? 0 : 7, a: RASHIS[A.sign], b: RASHIS[B.sign], tests: "Shared direction, family and finances", explanation: badBh ? `The Moon signs stand in a ${pair} relationship, which scores zero.` : `The Moon signs stand in a ${pair} relationship, which is acceptable.`, exception: bhEx ? "Relieved: both Moon signs have the same lord, or lords who are mutual friends." : undefined },
    { name: "Nadi", max: 8, score: nadiBad ? 0 : 8, a: NN[NADI[na]], b: NN[NADI[nb]], tests: "Constitution and progeny", explanation: nadiBad ? "Both share the same nadi, which scores zero by tradition." : "Different nadis give full marks.", exception: nadiEx ? `Relieved: ${na === nb ? `both are born in ${NAKSHATRAS[na]} but differ by sign or pada` : "the Moon sign is the same but the birth stars differ"}.` : undefined },
  ];
}

export function manglik(c: VedicChart): Manglik {
  const M = c.planets.Mars, bad = [1, 2, 4, 7, 8, 12];
  const from = { lagna: bad.includes(M.house), moon: bad.includes(houseFrom(c.planets.Moon.sign, M.sign)), venus: bad.includes(houseFrom(c.planets.Venus.sign, M.sign)) };
  const x: string[] = [];
  if (["own", "exalted", "moolatrikona"].includes(M.dignity)) x.push(`Mars is ${M.dignity} in ${RASHIS[M.sign]}`);
  if (M.aspectedBy.includes("Jupiter") || M.conjunct.includes("Jupiter")) x.push("Jupiter joins or aspects Mars");
  if (M.house === 2 && [2, 5].includes(M.sign)) x.push("Mars in the 2nd in a sign of Mercury");
  if (M.house === 12 && [1, 6].includes(M.sign)) x.push("Mars in the 12th in a sign of Venus");
  if (M.house === 7 && [3, 9].includes(M.sign)) x.push("Mars in the 7th in Cancer or Capricorn");
  if (M.house === 8 && [8, 11].includes(M.sign)) x.push("Mars in the 8th in a sign of Jupiter");
  if ([3, 4].includes(c.asc.sign)) x.push("Mars is yogakaraka for this ascendant");
  const present = from.lagna || from.moon, effective = present && !x.length;
  return { present, from, house: M.house, cancellations: present ? x : [], effective, text: !present ? "Mars is not in a manglik position from the lagna or Moon." : effective ? "Mars is in a manglik position and none of the listed cancellations applies." : "Mars is in a manglik position, but classical cancellations apply." };
}

export function matchCharts(a: VedicChart, b: VedicChart, names: [string, string] = ["First person", "Second person"]): MatchResult {
  const kootas = ashtakoota(a, b), total = kootas.reduce((s, k) => s + k.score, 0), adjustedTotal = kootas.reduce((s, k) => s + (k.exception ? k.max : k.score), 0);
  const ma = manglik(a), mb = manglik(b), balanced = ma.effective === mb.effective;
  const factors: MatchResult["factors"] = [];
  for (const [c, n] of [[a, names[0]], [b, names[1]]] as [VedicChart, string][]) {
    const l7 = c.lordOfHouse[7], p = c.planets[l7], v = c.planets.Venus, good = ["exalted", "moolatrikona", "own", "great friend", "friend"].includes(p.dignity) && ![6, 8, 12].includes(p.house);
    factors.push({ name: `${n}: 7th lord`, tone: good ? "good" : ["debilitated", "great enemy"].includes(p.dignity) || p.combust ? "care" : "mixed", text: `${l7} rules partnership and is ${p.dignity} in ${RASHIS[p.sign]}, house ${p.house}${p.combust ? ", combust" : ""}.` });
    factors.push({ name: `${n}: Venus`, tone: v.combust || v.dignity === "debilitated" ? "care" : ["exalted", "own", "moolatrikona", "great friend"].includes(v.dignity) ? "good" : "mixed", text: `Venus is ${v.dignity} in the rashi chart and ${v.navamsaDignity} in navamsa${v.combust ? ", combust" : ""}.` });
  }
  const lag = houseFrom(a.asc.sign, b.asc.sign);
  factors.push({ name: "Ascendants together", tone: [6, 8].includes(lag) || [6, 8].includes(houseFrom(b.asc.sign, a.asc.sign)) ? "care" : [1, 5, 7, 9].includes(lag) ? "good" : "mixed", text: `${RASHIS[a.asc.sign]} and ${RASHIS[b.asc.sign]} rising stand ${lag} and ${houseFrom(b.asc.sign, a.asc.sign)} from each other.` });
  const nav = houseFrom(a.asc.vargas[9], b.asc.vargas[9]);
  factors.push({ name: "Navamsa ascendants", tone: [6, 8, 12, 2].includes(nav) ? "mixed" : "good", text: `Navamsa rises in ${RASHIS[a.asc.vargas[9]]} and ${RASHIS[b.asc.vargas[9]]}, ${nav} apart.` });
  const low = kootas.filter((k) => k.score / k.max < 0.35 && !k.exception).map((k) => k.name);
  return { kootas, total, adjustedTotal, manglik: { a: ma, b: mb, balanced, text: balanced ? "Both charts carry a similar Mars influence, which tradition treats as balanced." : "Only one chart carries an uncancelled Mars influence. Tradition advises looking closely at the whole of both charts." }, factors,
    summary: `${total} of 36 points by the plain table${adjustedTotal !== total ? `, or ${adjustedTotal} when the listed exceptions are allowed` : ""}. Tradition regards 18 as the lower limit for comfort. ${low.length ? `The areas to talk about are ${low.join(", ")}.` : "No koota is especially low."}`,
    limitations: ["The score uses only the two Moons. It ignores the ascendants, the 7th houses, Venus and running dashas.", "Published tables differ slightly for Vashya, Yoni and Gana, so other software may differ by a point or two.", "No controlled study shows that guna scores predict marital success. Treat the score as a prompt for conversation, never as a verdict.", "Nadi and Bhakoot carry traditional claims about health and children. These are beliefs, not medical advice."] };
}

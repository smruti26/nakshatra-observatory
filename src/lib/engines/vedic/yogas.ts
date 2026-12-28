import type { Graha } from "@/lib/core/nakshatra";
import { houseFrom, separation, signOf } from "@/lib/core/angles";
import { RASHIS, listAnd, ordinal } from "@/lib/core/zodiac";
import { DUSTHANA, EXALT, GRAHA_THEME, KENDRA, SEVEN, SIGN_LORD, TRIKONA, UPACHAYA } from "./constants";
import { inDusthana, inKendra, isStrongDignity, isWeakDignity, type VedicChart } from "./chart";
import type { BalaRow } from "./shadbala";

export interface Check { text: string; met: boolean }
export interface YogaResult {
  id: string; name: string; category: "Raja" | "Dhana" | "Mahapurusha" | "Lunar" | "Solar" | "Relief" | "Exchange" | "Challenging" | "Pattern";
  planets: Graha[]; houses: number[]; conditions: Check[]; /** Factors that cancel or weaken. met = the factor applies. */ cancellations: Check[];
  strength: number; verdict: "strong" | "moderate" | "weak" | "cancelled"; context: string[]; interpretation: string; source: string;
}
type Draft = Omit<YogaResult, "strength" | "verdict" | "context"> & { cancelled?: boolean; adjust?: number };

/** Strength of one participant, 0..100, with the reasons. */
function capacity(c: VedicChart, bala: BalaRow[], g: Graha): { value: number; notes: string[] } {
  const p = c.planets[g], notes: string[] = [];
  let v = 50;
  const add = (n: number, t: string) => { v += n; notes.push(`${g}: ${t} (${n > 0 ? "+" : ""}${n})`); };
  const r = bala.find((b) => b.planet === g);
  if (r) { const n = Math.round(Math.max(-15, Math.min(15, (r.ratio - 1) * 40))); if (n) add(n, `Shadbala ${Math.round(r.ratio * 100)}% of requirement`); }
  if (isStrongDignity(p.dignity)) add(15, p.dignity + " in the rashi chart"); else if (isWeakDignity(p.dignity)) add(-15, p.dignity + " in the rashi chart");
  if (isStrongDignity(p.navamsaDignity)) add(8, p.navamsaDignity + " in navamsa"); else if (p.navamsaDignity === "debilitated") add(-10, "debilitated in navamsa");
  if (p.vargottama) add(6, "vargottama");
  if (p.combust) add(-15, "combust");
  if (inKendra(p.house) || TRIKONA.includes(p.house)) add(8, `placed in the ${ordinal(p.house)}, an angle or trine`); else if (inDusthana(p.house)) add(-10, `placed in the ${ordinal(p.house)}, a dusthana`);
  const mal = [...p.aspectedBy, ...p.conjunct].filter((o) => ["Saturn", "Mars", "Rahu", "Ketu"].includes(o)), ben = [...p.aspectedBy, ...p.conjunct].filter((o) => ["Jupiter", "Venus"].includes(o));
  if (ben.length) add(5 * ben.length, `supported by ${listAnd(ben)}`);
  if (mal.length) add(-4 * mal.length, `pressed by ${listAnd(mal)}`);
  return { value: Math.max(5, Math.min(98, v)), notes };
}

/** Association in the classical sense: conjunction, mutual aspect or exchange of signs. */
export function association(c: VedicChart, a: Graha, b: Graha): string | null {
  if (a === b) return null;
  const A = c.planets[a], B = c.planets[b];
  if (A.sign === B.sign) return "are conjunct";
  if (SIGN_LORD[A.sign] === b && SIGN_LORD[B.sign] === a) return "exchange signs";
  if (A.aspectedBy.includes(b) && B.aspectedBy.includes(a)) return "aspect each other";
  return null;
}

export function detectYogas(c: VedicChart, bala: BalaRow[]): YogaResult[] {
  const P = c.planets, L = c.lordOfHouse, out: Draft[] = [];
  const fromMoon = (g: Graha) => houseFrom(P.Moon.sign, P[g].sign);
  const push = (d: Draft) => out.push(d);

  // Gaja Kesari
  if (KENDRA.includes(fromMoon("Jupiter"))) push({ id: "gaja-kesari", name: "Gaja Kesari Yoga", category: "Lunar", planets: ["Jupiter", "Moon"], houses: [P.Jupiter.house, P.Moon.house], source: "BPHS, Phaladeepika",
    conditions: [{ text: `Jupiter is in the ${ordinal(fromMoon("Jupiter"))} from the Moon (an angle)`, met: true }, { text: "Jupiter is not combust, debilitated or in an enemy sign", met: !P.Jupiter.combust && !isWeakDignity(P.Jupiter.dignity) }, { text: "The Moon is waxing or otherwise strong", met: P.Moon.naturalBenefic || isStrongDignity(P.Moon.dignity) }],
    cancellations: [{ text: "Jupiter is combust", met: P.Jupiter.combust }, { text: "Jupiter is debilitated", met: P.Jupiter.dignity === "debilitated" }, { text: "The Moon joins Rahu or Ketu", met: P.Moon.conjunct.some((g) => g === "Rahu" || g === "Ketu") }],
    interpretation: "Associated with sound judgement, good reputation and the respect of others. It forms in roughly a third of charts, so its strength matters far more than its presence." });
  // Budha Aditya
  if (P.Sun.sign === P.Mercury.sign) push({ id: "budha-aditya", name: "Budha Aditya Yoga", category: "Solar", planets: ["Sun", "Mercury"], houses: [P.Sun.house], source: "Traditional",
    conditions: [{ text: "Sun and Mercury share a sign", met: true }, { text: `Mercury is clear of combustion (separation ${P.Mercury.sunDistance.toFixed(1)}°)`, met: !P.Mercury.combust }],
    cancellations: [{ text: "Mercury is combust, which weakens the result", met: P.Mercury.combust }], interpretation: `Links intellect with authority in matters of the ${ordinal(P.Sun.house)} house. Mercury is never far from the Sun, so the yoga is common and only notable when Mercury is clear and well placed.` });
  // Pancha Mahapurusha
  for (const [g, n, t] of [["Mars", "Ruchaka", "courage, leadership and physical drive"], ["Mercury", "Bhadra", "articulate intellect and commercial skill"], ["Jupiter", "Hamsa", "wisdom, ethics and respect"], ["Venus", "Malavya", "refinement, comfort and charm"], ["Saturn", "Shasha", "authority earned through discipline and organisation"]] as [Graha, string, string][])
    if (["exalted", "own", "moolatrikona"].includes(P[g].dignity) && inKendra(P[g].house)) push({ id: n.toLowerCase(), name: `${n} Yoga (Pancha Mahapurusha)`, category: "Mahapurusha", planets: [g], houses: [P[g].house], source: "BPHS, Phaladeepika",
      conditions: [{ text: `${g} is ${P[g].dignity} in ${RASHIS[P[g].sign]}`, met: true }, { text: `${g} is in an angle (${ordinal(P[g].house)} house)`, met: true }], cancellations: [{ text: `${g} is combust`, met: P[g].combust }, { text: `${g} joins the Sun or Moon, which classical authors say dilutes it`, met: P[g].conjunct.some((x) => x === "Sun" || x === "Moon") }],
      interpretation: `Marks a personality shaped by ${t}. Results are clearest during the periods of ${g}.` });
  // Neecha Bhanga
  for (const g of SEVEN) if (P[g].dignity === "debilitated") {
    const disp = SIGN_LORD[P[g].sign], exLord = SIGN_LORD[signOf(EXALT[g])], exaltedThere = SEVEN.find((x) => signOf(EXALT[x]) === P[g].sign);
    const ang = (x: Graha) => inKendra(P[x].house) || KENDRA.includes(fromMoon(x));
    const conds: Check[] = [{ text: `${disp}, lord of the debilitation sign, is in an angle from the lagna or Moon`, met: ang(disp) }, { text: `${exLord}, lord of ${g}'s exaltation sign, is in an angle from the lagna or Moon`, met: ang(exLord) },
      { text: exaltedThere ? `${exaltedThere}, which is exalted in ${RASHIS[P[g].sign]}, is in an angle from the lagna or Moon` : `No planet is exalted in ${RASHIS[P[g].sign]}`, met: !!exaltedThere && ang(exaltedThere) },
      { text: `${g} is aspected by or joined with its dispositor ${disp}`, met: P[g].aspectedBy.includes(disp) || P[g].conjunct.includes(disp) }, { text: `${g} is exalted in navamsa`, met: P[g].navamsaDignity === "exalted" }];
    const n = conds.filter((x) => x.met).length;
    if (n) push({ id: `neecha-bhanga-${g}`, name: `Neecha Bhanga Raja Yoga (${g})`, category: "Relief", planets: [...new Set([g, disp])], houses: [P[g].house], source: "Phaladeepika", conditions: conds, adjust: (n - 2) * 8,
      cancellations: [{ text: `${g} is also combust`, met: P[g].combust }, { text: `${g} is in a dusthana`, met: inDusthana(P[g].house) }], interpretation: `The debility of ${g} is relieved by ${n} of 5 classical conditions. The usual reading is early difficulty with ${GRAHA_THEME[g]}, followed by strength built through effort. One condition reduces the debility; two or more are needed before calling it a raja yoga.` });
  }
  // Vipareeta
  for (const [h, n, t] of [[6, "Harsha", "overcoming opponents, illness and debt"], [8, "Sarala", "steadiness in crises and longevity"], [12, "Vimala", "independence and careful use of money"]] as [number, string, string][]) {
    const l = L[h];
    if (inDusthana(P[l].house)) { const mixed = P[l].conjunct.filter((g) => c.planets[g].owns.some((x) => !DUSTHANA.includes(x)) && c.planets[g].owns.length > 0);
      push({ id: n.toLowerCase(), name: `${n} (Vipareeta Raja Yoga)`, category: "Raja", planets: [l], houses: [h, P[l].house], source: "Uttara Kalamrita, Phaladeepika", conditions: [{ text: `${l}, lord of the ${ordinal(h)}, is in the ${ordinal(P[l].house)}, another difficult house`, met: true }, { text: "It is not joined by lords of good houses", met: !mixed.length }],
        cancellations: [{ text: mixed.length ? `${listAnd(mixed)} bring${mixed.length > 1 ? "" : "s"} good-house lordship into the combination` : "Good-house lords join the combination", met: mixed.length > 0 }, { text: `${l} is also the lagna lord, whose placement in a dusthana costs vitality`, met: L[1] === l }],
        interpretation: `Gain that comes through adversity: ${t}. It rarely shows without the difficulty that comes first.` }); }
  }
  // Raja yogas: angle lord with trine lord
  const seen = new Set<string>();
  for (const k of KENDRA) for (const t of [5, 9]) {
    const a = L[k], b = L[t], how = association(c, a, b);
    if (!how) continue;
    const dk = (k === 10 && t === 9), key = [a, b].sort().join();
    if (dk) push({ id: "dharma-karmadhipati", name: "Dharma Karmadhipati Yoga", category: "Raja", planets: [b, a], houses: [9, 10], source: "BPHS, Laghu Parashari", adjust: 6, conditions: [{ text: `${b} (9th lord) and ${a} (10th lord) ${how}`, met: true }, { text: "Neither also rules the 8th or 11th", met: ![a, b].some((g) => P[g].owns.some((h) => h === 8 || h === 11)) }],
      cancellations: [{ text: "One of the pair rules the 8th or 11th, which Laghu Parashari counts as a flaw", met: [a, b].some((g) => P[g].owns.some((h) => h === 8 || h === 11)) }, { text: "The pair meets in a dusthana", met: inDusthana(P[a].house) || inDusthana(P[b].house) }], interpretation: "Purpose and profession work together. One of the strongest combinations for meaningful work, provided both planets are strong." });
    else if (!seen.has(key)) { seen.add(key); push({ id: `raja-${k}-${t}`, name: `Raja Yoga (${ordinal(k)} and ${ordinal(t)} lords)`, category: "Raja", planets: [a, b], houses: [k, t], source: "BPHS", conditions: [{ text: `${a}, lord of the ${ordinal(k)}, and ${b}, lord of the ${ordinal(t)}, ${how}`, met: true }, { text: "The combination avoids houses 6, 8 and 12", met: !inDusthana(P[a].house) && !inDusthana(P[b].house) }],
      cancellations: [{ text: "One of the lords is combust", met: P[a].combust || P[b].combust }, { text: "The combination falls in a dusthana", met: inDusthana(P[a].house) || inDusthana(P[b].house) }], interpretation: `Joins initiative (${ordinal(k)}) with good fortune (${ordinal(t)}). Expect results mainly in the periods of ${a} and ${b}.` }); }
  }
  for (const g of SEVEN) if (P[g].functional === "yogakaraka") push({ id: `yogakaraka-${g}`, name: `Yogakaraka ${g}`, category: "Raja", planets: [g], houses: P[g].owns, source: "Laghu Parashari", conditions: [{ text: `${g} rules houses ${P[g].owns.join(" and ")}, an angle and a trine`, met: true }], cancellations: [{ text: `${g} is debilitated`, met: P[g].dignity === "debilitated" }, { text: `${g} is combust`, met: P[g].combust }], interpretation: `${g} is the most helpful planet for this ascendant. How much it delivers depends on its strength in this chart.` });
  // Dhana yogas
  const dh = [2, 5, 9, 11], dseen = new Set<string>();
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = L[dh[i]], b = L[dh[j]], how = association(c, a, b), key = [a, b].sort().join();
    if (how && !dseen.has(key)) { dseen.add(key); push({ id: `dhana-${dh[i]}-${dh[j]}`, name: `Dhana Yoga (${ordinal(dh[i])} and ${ordinal(dh[j])} lords)`, category: "Dhana", planets: [a, b], houses: [dh[i], dh[j]], source: "BPHS", conditions: [{ text: `${a} (${ordinal(dh[i])}) and ${b} (${ordinal(dh[j])}) ${how}`, met: true }, { text: "Both are free of combustion and debility", met: ![a, b].some((g) => P[g].combust || P[g].dignity === "debilitated") }],
      cancellations: [{ text: "The pair falls in the 6th, 8th or 12th", met: inDusthana(P[a].house) || inDusthana(P[b].house) }], interpretation: "Supports the ability to earn and accumulate. It describes capacity, not a sum of money." }); } }
  // Chandra Mangala
  const cm = association(c, "Moon", "Mars");
  if (cm && cm !== "exchange signs") push({ id: "chandra-mangala", name: "Chandra Mangala Yoga", category: "Dhana", planets: ["Moon", "Mars"], houses: [P.Moon.house, P.Mars.house], source: "Traditional", conditions: [{ text: `Moon and Mars ${cm}`, met: true }], cancellations: [{ text: "The Moon is debilitated", met: P.Moon.dignity === "debilitated" }, { text: "Mars is debilitated", met: P.Mars.dignity === "debilitated" }], interpretation: "Enterprise and emotional energy combine, often giving commercial drive. When afflicted it can show as impatience." });
  // Parivartana
  for (let i = 1; i <= 12; i++) for (let j = i + 1; j <= 12; j++) { const a = L[i], b = L[j];
    if (a !== b && P[a].house === j && P[b].house === i) { const type = [i, j].some((h) => DUSTHANA.includes(h)) ? "Dainya" : [i, j].includes(3) ? "Khala" : "Maha";
      push({ id: `parivartana-${i}-${j}`, name: `${type} Parivartana Yoga`, category: "Exchange", planets: [a, b], houses: [i, j], source: "Phaladeepika", adjust: type === "Maha" ? 8 : type === "Khala" ? -5 : -15, conditions: [{ text: `${a} (${ordinal(i)} lord) and ${b} (${ordinal(j)} lord) occupy each other's signs`, met: true }, { text: "Neither house is 6, 8 or 12", met: type !== "Dainya" }], cancellations: [{ text: "Houses 6, 8 or 12 are involved, giving uneven results", met: type === "Dainya" }], interpretation: `The affairs of houses ${i} and ${j} become tied together. ${type === "Maha" ? "This is the favourable kind." : type === "Khala" ? "Results fluctuate with effort." : "Benefit tends to arrive with a cost."}` }); } }
  // Lunar yogas
  const others = (["Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as Graha[]);
  const second = others.filter((g) => fromMoon(g) === 2), twelfth = others.filter((g) => fromMoon(g) === 12);
  const lunar = (id: string, name: string, pl: Graha[], text: string, cond: string) => push({ id, name, category: "Lunar", planets: ["Moon", ...pl], houses: [...new Set(pl.map((g) => P[g].house))], source: "BPHS, Brihat Jataka", conditions: [{ text: cond, met: true }], cancellations: [], interpretation: text });
  if (second.length && twelfth.length) lunar("durudhara", "Durudhara Yoga", [...second, ...twelfth], "The Moon is supported on both sides: traditionally resources, helpers and stability of mind.", `${listAnd(second)} in the 2nd and ${listAnd(twelfth)} in the 12th from the Moon`);
  else if (second.length) lunar("sunapha", "Sunapha Yoga", second, "Traditionally self-earned standing and practical intelligence.", `${listAnd(second)} in the 2nd from the Moon`);
  else if (twelfth.length) lunar("anapha", "Anapha Yoga", twelfth, "Traditionally good bearing, health and ease of manner.", `${listAnd(twelfth)} in the 12th from the Moon`);
  else { const inA = others.filter((g) => inKendra(P[g].house)), withM = others.filter((g) => P[g].sign === P.Moon.sign), fromMk = others.filter((g) => KENDRA.includes(fromMoon(g))), jup = P.Moon.aspectedBy.includes("Jupiter");
    const canc: Check[] = [{ text: `Planets in an angle from the lagna${inA.length ? `: ${listAnd(inA)}` : ""}`, met: inA.length > 0 }, { text: `Planets in an angle from the Moon${fromMk.length ? `: ${listAnd(fromMk)}` : ""}`, met: fromMk.length > 0 || withM.length > 0 }, { text: "Jupiter aspects the Moon", met: jup }];
    push({ id: "kemadruma", name: "Kemadruma Yoga", category: "Challenging", planets: ["Moon"], houses: [P.Moon.house], source: "BPHS, Brihat Jataka", conditions: [{ text: "No planet (other than the Sun or nodes) in the 2nd or 12th from the Moon", met: true }], cancellations: canc, cancelled: canc.some((x) => x.met), interpretation: "An unsupported Moon can feel alone with its worries. In most charts, as the cancellation list shows, other factors remove it." }); }
  // Solar yogas
  const fs = (g: Graha) => houseFrom(P.Sun.sign, P[g].sign), s2 = others.filter((g) => fs(g) === 2), s12 = others.filter((g) => fs(g) === 12);
  if (s2.length || s12.length) push({ id: "solar-flank", name: s2.length && s12.length ? "Ubhayachari Yoga" : s2.length ? "Veshi Yoga" : "Vashi Yoga", category: "Solar", planets: ["Sun", ...s2, ...s12], houses: [P.Sun.house], source: "BPHS", conditions: [{ text: [s2.length ? `${listAnd(s2)} in the 2nd from the Sun` : "", s12.length ? `${listAnd(s12)} in the 12th from the Sun` : ""].filter(Boolean).join("; "), met: true }], cancellations: [{ text: "Only malefics flank the Sun", met: [...s2, ...s12].every((g) => !P[g].naturalBenefic) }], interpretation: "Planets beside the Sun colour one's public bearing and how authority is exercised." });
  // Amala
  const tenB = SEVEN.filter((g) => g !== "Moon" && P[g].naturalBenefic && (P[g].house === 10 || fromMoon(g) === 10));
  if (tenB.length) push({ id: "amala", name: "Amala Yoga", category: "Raja", planets: tenB, houses: [10], source: "Phaladeepika", conditions: [{ text: `${listAnd(tenB)}, a natural benefic, is in the 10th from the lagna or Moon`, met: true }], cancellations: [{ text: "Joined by a malefic", met: tenB.some((g) => P[g].conjunct.some((x) => !P[x].naturalBenefic)) }], interpretation: "A clean professional reputation and work that helps others." });
  // Adhi
  const adhi = (["Mercury", "Jupiter", "Venus"] as Graha[]).filter((g) => [6, 7, 8].includes(fromMoon(g)));
  if (adhi.length >= 2) push({ id: "adhi", name: adhi.length === 3 ? "Adhi Yoga" : "Adhi Yoga (partial)", category: "Raja", planets: adhi, houses: adhi.map((g) => P[g].house), source: "Brihat Jataka", adjust: adhi.length === 3 ? 8 : -8, conditions: [{ text: `${listAnd(adhi)} in the 6th, 7th or 8th from the Moon`, met: true }, { text: "All three benefics take part", met: adhi.length === 3 }], cancellations: [{ text: "One of them is combust", met: adhi.some((g) => P[g].combust) }], interpretation: "Capacity for trusted leadership and administration." });
  // Saraswati
  const good = [1, 2, 4, 5, 7, 9, 10];
  if ((["Mercury", "Jupiter", "Venus"] as Graha[]).every((g) => good.includes(P[g].house))) push({ id: "saraswati", name: "Saraswati Yoga", category: "Raja", planets: ["Mercury", "Jupiter", "Venus"], houses: ["Mercury", "Jupiter", "Venus"].map((g) => P[g as Graha].house), source: "Phaladeepika", conditions: [{ text: "Mercury, Jupiter and Venus all in angles, trines or the 2nd", met: true }, { text: "Jupiter in own, friendly or exaltation sign", met: isStrongDignity(P.Jupiter.dignity) || P.Jupiter.dignity === "friend" }], cancellations: [{ text: "Jupiter is weak by sign", met: isWeakDignity(P.Jupiter.dignity) }], interpretation: "Learning, writing and the arts are favoured." });
  // Lakshmi
  if (["exalted", "own", "moolatrikona"].includes(P[L[9]].dignity) && [1, 4, 5, 7, 9, 10].includes(P[L[9]].house)) push({ id: "lakshmi", name: "Lakshmi Yoga", category: "Dhana", planets: [...new Set([L[9], L[1]])], houses: [P[L[9]].house], source: "Phaladeepika", conditions: [{ text: `${L[9]}, the 9th lord, is ${P[L[9]].dignity} in an angle or trine`, met: true }, { text: `The lagna lord ${L[1]} is strong`, met: (bala.find((b) => b.planet === L[1])?.ratio ?? 1) >= 1 }], cancellations: [{ text: "The lagna lord is below its required Shadbala", met: (bala.find((b) => b.planet === L[1])?.ratio ?? 1) < 1 }], interpretation: "Fortune supported by good conduct; ease in receiving help." });
  // Vasumati
  const vas = SEVEN.filter((g) => g !== "Moon" && P[g].naturalBenefic);
  if (vas.length >= 2 && vas.every((g) => UPACHAYA.includes(houseFrom(P.Moon.sign, P[g].sign)))) push({ id: "vasumati", name: "Vasumati Yoga", category: "Dhana", planets: vas, houses: vas.map((g) => P[g].house), source: "Phaladeepika", conditions: [{ text: "All natural benefics in houses 3, 6, 10 or 11 from the Moon", met: true }], cancellations: [], interpretation: "Resources that grow steadily with time." });
  // Challenging
  if ([6, 8, 12].includes(houseFrom(P.Jupiter.sign, P.Moon.sign))) push({ id: "shakata", name: "Shakata Yoga", category: "Challenging", planets: ["Moon", "Jupiter"], houses: [P.Moon.house, P.Jupiter.house], source: "Phaladeepika", conditions: [{ text: `The Moon is ${ordinal(houseFrom(P.Jupiter.sign, P.Moon.sign))} from Jupiter`, met: true }], cancellations: [{ text: "The Moon is in an angle from the lagna", met: inKendra(P.Moon.house) }], cancelled: inKendra(P.Moon.house), interpretation: "Fortune that turns like a wheel, with recoveries after setbacks." });
  if (P.Jupiter.conjunct.includes("Rahu")) push({ id: "guru-chandala", name: "Guru Chandala Yoga", category: "Challenging", planets: ["Jupiter", "Rahu"], houses: [P.Jupiter.house], source: "Later tradition", conditions: [{ text: "Jupiter and Rahu share a sign", met: true }, { text: `They are within 10° (${separation(P.Jupiter.lon, P.Rahu.lon).toFixed(1)}°)`, met: separation(P.Jupiter.lon, P.Rahu.lon) <= 10 }], cancellations: [{ text: "Jupiter is strong by sign", met: isStrongDignity(P.Jupiter.dignity) }], cancelled: isStrongDignity(P.Jupiter.dignity) && separation(P.Jupiter.lon, P.Rahu.lon) > 10, interpretation: "Questions inherited beliefs. Can mean poor counsel, or an original thinker when Jupiter is strong." });
  const arc = SEVEN.map((g) => (P[g].lon - P.Rahu.lon + 360) % 360);
  if (arc.every((x) => x < 180) || arc.every((x) => x > 180)) push({ id: "kala-sarpa", name: "Kala Sarpa Yoga", category: "Pattern", planets: ["Rahu", "Ketu"], houses: [P.Rahu.house, P.Ketu.house], source: "Modern tradition; not found in BPHS", conditions: [{ text: "All seven planets lie on one side of the nodal axis", met: true }], cancellations: [{ text: "A planet joins a node by sign", met: P.Rahu.conjunct.length + P.Ketu.conjunct.length > 0 }], adjust: -10, interpretation: "A concentrated life with strong swings of focus. The classical texts do not describe it, so it deserves less weight than its popularity suggests." });
  // Nabhasa Sankhya
  const n = new Set(SEVEN.map((g) => P[g].sign)).size;
  const nb = ["", "Gola", "Yuga", "Shula", "Kedara", "Pasha", "Dama", "Vallaki (Veena)"][n];
  push({ id: "sankhya", name: `${nb} Yoga (Nabhasa)`, category: "Pattern", planets: [], houses: [], source: "Brihat Jataka", conditions: [{ text: `The seven planets occupy ${n} sign${n > 1 ? "s" : ""}`, met: true }], cancellations: [], interpretation: ["", "Energy gathered at a single point; rare and extreme.", "Two poles dominate; life leans to one side.", "Three concentrated areas, sharp and determined.", "Four fields to cultivate; steady and useful to others.", "Many ties and responsibilities; skilled at managing them.", "Generous and resourceful, with varied means.", "Wide interests, sociable and fond of the arts."][n] });

  return out.map((d) => {
    const { cancelled, adjust = 0, ...rest } = d;
    const caps = d.planets.length ? d.planets.map((g) => capacity(c, bala, g)) : [{ value: 50, notes: ["Descriptive pattern: not graded by planetary strength"] }];
    // The weakest partner limits a combination, so blend mean and minimum.
    const mean = caps.reduce((a, x) => a + x.value, 0) / caps.length, min = Math.min(...caps.map((x) => x.value));
    const unmet = d.conditions.filter((x) => !x.met).length * (d.id.startsWith("neecha") ? 0 : 8), flaws = d.category === "Challenging" ? 0 : d.cancellations.filter((x) => x.met).length * 12;
    const strength = Math.round(Math.max(3, Math.min(97, mean * 0.6 + min * 0.4 + adjust - unmet - flaws)));
    return { ...rest, strength, context: caps.flatMap((x) => x.notes), verdict: cancelled ? "cancelled" as const : strength >= 62 ? "strong" as const : strength >= 42 ? "moderate" as const : "weak" as const };
  }).sort((a, b) => (a.verdict === "cancelled" ? 1 : 0) - (b.verdict === "cancelled" ? 1 : 0) || b.strength - a.strength);
}

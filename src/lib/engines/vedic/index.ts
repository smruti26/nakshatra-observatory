import { ashtakavarga } from "./ashtakavarga";
import { computeVedicChart, DEFAULT_VEDIC, type VedicSettings } from "./chart";
import { interpretAll, lifePeriods, vedicDashas, type VedicContext } from "./interpret";
import { jaimini } from "./jaimini";
import { shadbala } from "./shadbala";
import { gochara } from "./transits";
import { detectYogas } from "./yogas";
import { runningPeriods } from "@/lib/core/nakshatra";

/** Full Jyotish calculation. `now` is explicit so results are reproducible. */
export function vedicReport(birth: { jd: number; lat: number; lon: number }, now: number, settings: VedicSettings = DEFAULT_VEDIC) {
  const chart = computeVedicChart(birth, settings), bala = shadbala(chart), av = ashtakavarga(chart), yogas = detectYogas(chart, bala), dashas = vedicDashas(chart);
  const running = runningPeriods(dashas, now), transits = gochara(chart.planets.Moon.sign, chart.asc.sign, now, settings, av);
  const ctx: VedicContext = { chart, bala, av, yogas, dashas, running, transits, now };
  return { ...ctx, jaimini: jaimini(chart), interpretations: interpretAll(ctx), life: lifePeriods(ctx) };
}
export type VedicReport = ReturnType<typeof vedicReport>;
export { DEFAULT_VEDIC, computeVedicChart };
export type { VedicSettings };

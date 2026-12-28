import { norm360 } from "@/lib/core/angles";

/**
 * Charts are described once as a list of vector shapes, then drawn by the interactive web component and by the PDF renderer.
 * `role` picks the colour, `key` ("house:4", "planet:Mars") makes a shape interactive on the web.
 */
export type Role = "frame" | "rule" | "faint" | "ink" | "muted" | "accent" | "cell" | "good" | "tense";
export type Shape =
  | { t: "poly"; pts: [number, number][]; role: Role; fill?: boolean; key?: string; w?: number } | { t: "line"; a: [number, number]; b: [number, number]; role: Role; w?: number; key?: string; dash?: boolean }
  | { t: "circle"; c: [number, number]; r: number; role: Role; w?: number; fill?: boolean } | { t: "text"; x: number; y: number; s: string; size: number; role: Role; anchor?: "start" | "middle" | "end"; bold?: boolean; key?: string }
  | { t: "glyph"; set: "planet" | "sign"; id: string | number; x: number; y: number; size: number; role: Role; key?: string };
export interface Scene { size: number; shapes: Shape[]; label: string }
export interface ChartBody { id: string; sign: number; degree: number | null; retrograde?: boolean }
export type KundliStyle = "north" | "south" | "east";
export const ABBR: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Ascendant: "As" };
export const SIGN_ABBR = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];

interface Cell { pts: [number, number][]; c: [number, number]; cols: number; label: [number, number] }
const T: [number, number] = [200, 0], R: [number, number] = [400, 200], B: [number, number] = [200, 400], L: [number, number] = [0, 200], O: [number, number] = [200, 200], A: [number, number] = [0, 0], TR: [number, number] = [400, 0], BR: [number, number] = [400, 400], BL: [number, number] = [0, 400];
const P1: [number, number] = [100, 100], P2: [number, number] = [300, 100], P3: [number, number] = [300, 300], P4: [number, number] = [100, 300];
/** North Indian: houses are fixed, house 1 is the top diamond, counted anticlockwise. */
export const NORTH: Cell[] = [
  { pts: [T, P2, O, P1], c: [200, 88], cols: 2, label: [200, 178] }, { pts: [A, T, P1], c: [100, 30], cols: 3, label: [100, 84] }, { pts: [A, P1, L], c: [35, 100], cols: 1, label: [82, 104] }, { pts: [L, P1, O, P4], c: [92, 200], cols: 2, label: [176, 204] },
  { pts: [L, P4, BL], c: [35, 300], cols: 1, label: [82, 304] }, { pts: [BL, P4, B], c: [100, 371], cols: 3, label: [100, 324] }, { pts: [B, P4, O, P3], c: [200, 314], cols: 2, label: [200, 230] }, { pts: [B, P3, BR], c: [300, 371], cols: 3, label: [300, 324] },
  { pts: [BR, P3, R], c: [365, 300], cols: 1, label: [318, 304] }, { pts: [R, P3, O, P2], c: [308, 200], cols: 2, label: [224, 204] }, { pts: [R, P2, TR], c: [365, 100], cols: 1, label: [318, 104] }, { pts: [TR, P2, T], c: [300, 30], cols: 3, label: [300, 84] } ];
const sq = (x: number, y: number, s: number): [number, number][] => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
/** South Indian: signs are fixed, Aries second from the left on top, counted clockwise. */
export const SOUTH: Cell[] = ([[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]] as [number, number][]).map(([x, y]) => ({ pts: sq(x * 100, y * 100, 100), c: [x * 100 + 50, y * 100 + 58], cols: 2, label: [x * 100 + 86, y * 100 + 16] }));
const S = 400 / 3;
/** East Indian: signs are fixed, Aries top centre, counted anticlockwise, corners split diagonally. */
export const EAST: Cell[] = (() => { const a = 0, b = S, c = 2 * S, d = 400, tri = (pts: [number, number][], ce: [number, number], la: [number, number]): Cell => ({ pts, c: ce, cols: 1, label: la }), box = (x: number, y: number): Cell => ({ pts: sq(x, y, S), c: [x + S / 2, y + S / 2 + 6], cols: 2, label: [x + S - 16, y + 16] });
  return [box(b, a), tri([[a, a], [b, a], [b, b]], [90, 36], [46, 16]), tri([[a, a], [b, b], [a, b]], [42, 92], [16, 46]), box(a, b), tri([[a, c], [b, c], [a, d]], [42, 306], [16, 360]), tri([[b, c], [b, d], [a, d]], [92, 364], [46, 392]), box(b, c),
    tri([[c, c], [d, d], [c, d]], [310, 364], [354, 392]), tri([[c, c], [d, c], [d, d]], [358, 306], [384, 360]), box(c, b), tri([[d, a], [d, b], [c, b]], [358, 92], [384, 46]), tri([[c, a], [d, a], [c, b]], [310, 36], [354, 16])]; })();

export interface KundliInput { style: KundliStyle; lagna: number; bodies: ChartBody[]; title: string; degrees: boolean; signs: boolean; lords?: string[]; highlight?: { houses: number[] }; /** Replaces the sign numbers, used by KP where a cell is a cusp and not a sign. */ labels?: string[] }
export const cellFor = (style: KundliStyle, lagna: number, sign: number) => (style === "north" ? (sign - lagna + 12) % 12 : sign);
export function kundliScene(k: KundliInput): Scene {
  const cells = k.style === "north" ? NORTH : k.style === "south" ? SOUTH : EAST, shapes: Shape[] = [];
  cells.forEach((cell, i) => { const sign = k.style === "north" ? (k.lagna + i) % 12 : i, house = ((sign - k.lagna + 12) % 12) + 1;
    shapes.push({ t: "poly", pts: cell.pts, role: k.highlight?.houses.includes(house) ? "accent" : "cell", fill: true, key: `house:${house}`, w: 1 });
    // North charts carry the sign number, sign-fixed charts carry the house number.
    shapes.push({ t: "text", x: cell.label[0], y: cell.label[1], s: k.labels ? k.labels[i] : k.style === "north" ? (k.signs ? `${sign + 1}` : "") : `${house}`, size: 12, role: "muted", anchor: "middle", key: `house:${house}` });
    if (k.style !== "north" && k.signs) { const g = k.style === "south" ? [cell.pts[0][0] + 14, cell.pts[0][1] + 14] : cell.cols === 2 ? [cell.pts[0][0] + 14, cell.pts[0][1] + 14] : null; if (g) shapes.push({ t: "glyph", set: "sign", id: sign, x: g[0], y: g[1], size: 13, role: "muted" }); }
    if (k.lords) shapes.push({ t: "text", x: cell.label[0], y: cell.label[1] + (k.style === "north" && [1, 11].includes(i) ? 0 : 12), s: ABBR[k.lords[house]] ?? "", size: 9, role: "accent", anchor: "middle" });
    const here = [...(k.style === "north" ? [] : k.lagna === sign ? [{ id: "Ascendant", sign, degree: null } as ChartBody] : []), ...k.bodies.filter((b) => b.sign === sign)], n = here.length; if (!n) return;
    const cols = Math.min(cell.cols, n), rows = Math.ceil(n / cols), size = n > 6 ? 10.5 : n > 4 ? 12 : 14, lh = size * 1.22, cw = k.degrees ? size * 3.1 : size * 2;
    here.forEach((b, j) => { const r = Math.floor(j / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = cell.c[0] + ((j % cols) - (inRow - 1) / 2) * cw, y = cell.c[1] + (r - (rows - 1) / 2) * lh + size * 0.35;
      shapes.push({ t: "text", x, y, s: `${ABBR[b.id]}${k.degrees && b.degree !== null ? ` ${Math.floor(b.degree)}°` : ""}${b.retrograde && b.id !== "Rahu" && b.id !== "Ketu" ? "(r)" : ""}`, size, role: b.id === "Ascendant" ? "accent" : "ink", anchor: "middle", bold: true, key: b.id === "Ascendant" ? "house:1" : `planet:${b.id}` }); });
  });
  shapes.push({ t: "poly", pts: [A, TR, BR, BL], role: "frame", w: 2 });
  if (k.style === "south") shapes.push({ t: "poly", pts: sq(100, 100, 200), role: "frame", w: 1 }, { t: "text", x: 200, y: 204, s: k.title, size: 15, role: "muted", anchor: "middle" });
  if (k.style === "east") shapes.push({ t: "text", x: 200, y: 204, s: k.title, size: 13, role: "muted", anchor: "middle" });
  return { size: 400, shapes, label: k.title };
}

export interface WheelInput { title: string; asc: number; mc: number; cusps: number[]; bodies: { id: string; lon: number; retrograde?: boolean }[]; aspects: { a: string; b: string; nature: number; strength: number }[]; outer?: { id: string; lon: number }[]; degrees: boolean; focus?: string | null }
/** Spreads crowded markers so labels do not overlap, keeping their order. */
function spread(xs: number[], gap: number): number[] {
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x), v = order.map((o) => o.x), n = v.length; if (n < 2) return xs;
  for (let k = 0; k < 60; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, d = norm360(v[j] - v[i]); if (d < gap || d > 359.9) { const m = ((gap - (d > 359.9 ? 0 : d)) / 2) * 0.6; v[i] = norm360(v[i] - m); v[j] = norm360(v[j] + m); } }
  const out: number[] = []; order.forEach((o, k) => (out[o.i] = v[k])); return out;
}
/** Circular chart with the ascendant at the left and longitudes running anticlockwise. */
export function wheelScene(w: WheelInput): Scene {
  const S0 = 600, C = S0 / 2, R1 = w.outer ? 236 : 268, R2 = R1 - 34, Rh = R2 - 72, sh: Shape[] = [], pt = (lon: number, r: number): [number, number] => { const a = ((180 + lon - w.asc) * Math.PI) / 180; return [C + r * Math.cos(a), C - r * Math.sin(a)]; };
  // House sectors sit under everything else, as the click and keyboard target of each house.
  w.cusps.forEach((c, i) => { const span = norm360(w.cusps[(i + 1) % 12] - c), n = Math.max(2, Math.ceil(span / 4)), arc = (r: number) => Array.from({ length: n + 1 }, (_, k) => pt(c + (span * k) / n, r)); sh.push({ t: "poly", pts: [...arc(R2), ...arc(Rh).reverse()], role: "cell", fill: true, w: 0, key: `house:${i + 1}` }); });
  for (const [r, wd] of [[R1, 1.6], [R2, 1], [Rh, 1]] as [number, number][]) sh.push({ t: "circle", c: [C, C], r, role: r === R1 ? "frame" : "rule", w: wd });
  for (let i = 0; i < 12; i++) { sh.push({ t: "line", a: pt(i * 30, R1), b: pt(i * 30, R2), role: "rule", w: 1 }); const [x, y] = pt(i * 30 + 15, (R1 + R2) / 2); sh.push({ t: "glyph", set: "sign", id: i, x, y, size: 20, role: "accent" }); }
  for (let d = 0; d < 360; d += 5) if (d % 30) sh.push({ t: "line", a: pt(d, R2), b: pt(d, R2 + (d % 10 ? 3 : 6)), role: "rule", w: 0.6 });
  w.cusps.forEach((c, i) => { const ang = i % 3 === 0; sh.push({ t: "line", a: pt(c, R2), b: pt(c, Rh), role: ang ? "frame" : "faint", w: ang ? 1.6 : 1, dash: !ang }); const mid = c + norm360(w.cusps[(i + 1) % 12] - c) / 2, [x, y] = pt(mid, Rh + 11); sh.push({ t: "text", x, y: y + 4, s: `${i + 1}`, size: 11, role: "muted", anchor: "middle", key: `house:${i + 1}` }); });
  const lonOf = new Map(w.bodies.map((b) => [b.id, b.lon])); lonOf.set("Ascendant", w.asc); lonOf.set("Midheaven", w.mc);
  for (const a of w.aspects) { const x = lonOf.get(a.a), y = lonOf.get(a.b); if (x === undefined || y === undefined) continue; const on = !w.focus || a.a === w.focus || a.b === w.focus; if (on) sh.push({ t: "line", a: pt(x, Rh - 4), b: pt(y, Rh - 4), role: a.nature > 0 ? "good" : a.nature < 0 ? "tense" : "accent", w: 0.6 + a.strength / 70 }); }
  const ring = (bodies: { id: string; lon: number; retrograde?: boolean }[], r: number, tick: [number, number], inner: boolean) => { const pos = spread(bodies.map((b) => b.lon), inner ? 8 : 7.5); bodies.forEach((b, i) => { sh.push({ t: "line", a: pt(b.lon, tick[0]), b: pt(b.lon, tick[1]), role: "ink", w: 1.2 }); const [x, y] = pt(pos[i], r); sh.push({ t: "glyph", set: "planet", id: b.id, x, y, size: inner ? 20 : 17, role: inner ? "ink" : "accent", key: inner ? `planet:${b.id}` : undefined });
    if (inner && w.degrees) { const [p, q] = pt(pos[i], r - 21); sh.push({ t: "text", x: p, y: q + 3.5, s: `${Math.floor(b.lon % 30)}°${b.retrograde ? "r" : ""}`, size: 10, role: "muted", anchor: "middle" }); } }); };
  ring(w.bodies, R2 - 20, [R2, R2 - 6], true); if (w.outer) ring(w.outer, R1 + 24, [R1, R1 + 7], false);
  for (const [lon, s] of [[w.asc, "AC"], [w.mc, "MC"]] as [number, string][]) { const [x, y] = pt(lon, w.outer ? Rh - 14 : R1 + 15); sh.push({ t: "text", x: Math.max(12, Math.min(S0 - 12, x)), y: Math.max(12, Math.min(S0 - 4, y + 4)), s, size: 11, role: "ink", anchor: "middle", bold: true }); }
  return { size: S0, shapes: sh, label: w.title };
}

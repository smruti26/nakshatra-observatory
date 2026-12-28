/** Numerology: Pythagorean and Chaldean letter values, core numbers, cycles and the Lo Shu grid. */
const CH: Record<string, number> = { A: 1, I: 1, J: 1, Q: 1, Y: 1, B: 2, K: 2, R: 2, C: 3, G: 3, L: 3, S: 3, D: 4, M: 4, T: 4, E: 5, H: 5, N: 5, X: 5, U: 6, V: 6, W: 6, O: 7, Z: 7, F: 8, P: 8 };
export type LetterSystem = "pythagorean" | "chaldean";
const val = (c: string, s: LetterSystem) => (s === "chaldean" ? CH[c] : ((c.charCodeAt(0) - 65) % 9) + 1);
const digits = (n: number) => String(n).split("").reduce((a, d) => a + Number(d), 0);
export function reduce(n: number, masters = true): number { while (n > 9 && !(masters && [11, 22, 33].includes(n))) n = digits(n); return n; }
export const MEANING: Record<number, [string, string]> = { 1: ["Initiator", "independent, original and self-directed; learns to include others"], 2: ["Partner", "tactful, patient and perceptive; learns to hold its own ground"], 3: ["Communicator", "expressive, sociable and imaginative; learns to finish"], 4: ["Builder", "orderly, loyal and practical; learns to bend"], 5: ["Explorer", "adaptable, curious and free; learns commitment"],
  6: ["Caretaker", "responsible, warm and aesthetic; learns not to over-give"], 7: ["Seeker", "analytical, private and reflective; learns to trust"], 8: ["Organiser", "capable, ambitious and worldly; learns the right use of power"], 9: ["Humanitarian", "generous, broad-minded and idealistic; learns to let go"], 11: ["Inspirer (master number)", "intuitive and high-strung, with the lessons of 2"], 22: ["Master builder (master number)", "large practical vision, with the lessons of 4"], 33: ["Teacher (master number)", "service through care, with the lessons of 6"] };
const YEAR = ["", "beginnings and new direction", "patience, partnership and slow growth", "expression, friends and creativity", "work, order and foundations", "change, travel and freedom", "home, duty and relationships", "study, rest and reflection", "achievement, money and authority", "completion and release"];
export function numerology(name: string, date: string, today: string, system: LetterSystem = "pythagorean") {
  const letters = name.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "").split(""), [y, m, d] = date.split("-").map(Number), [ty, tm, td] = today.split("-").map(Number);
  // Y counts as a vowel only when it has no vowel beside it.
  const vowel = (i: number) => "AEIOU".includes(letters[i]) || (letters[i] === "Y" && !"AEIOU".includes(letters[i - 1] ?? "") && !"AEIOU".includes(letters[i + 1] ?? ""));
  const sum = (f: (i: number) => boolean) => letters.reduce((a, c, i) => a + (f(i) ? val(c, system) : 0), 0);
  const item = (id: string, label: string, raw: number, how: string) => { const n = reduce(raw); return { id, label, raw, value: n, title: MEANING[n]?.[0] ?? "", text: MEANING[n]?.[1] ?? "", how }; };
  const life = reduce(m) + reduce(d) + reduce(y), nameOk = letters.length > 0;
  const core = [item("life", "Life path", life, `${reduce(m)} (month) + ${reduce(d)} (day) + ${reduce(y)} (year)`), item("birthday", "Birthday", d, `Day ${d}`), ...(nameOk ? [item("destiny", "Destiny", sum(() => true), "All letters of the full name"), item("soul", "Soul urge", sum(vowel), "Vowels of the full name"), item("personality", "Personality", sum((i) => !vowel(i)), "Consonants of the full name")] : [])];
  const py = reduce(reduce(m, false) + reduce(d, false) + reduce(ty, false), false), pm = reduce(py + tm, false), pd = reduce(pm + td, false);
  const grid: Record<number, number> = {}; for (const c of date.replace(/\D/g, "")) if (c !== "0") grid[Number(c)] = (grid[Number(c)] ?? 0) + 1;
  const lines: [string, number[]][] = [["Thought (4, 9, 2)", [4, 9, 2]], ["Feeling (3, 5, 7)", [3, 5, 7]], ["Action (8, 1, 6)", [8, 1, 6]], ["Planning (4, 3, 8)", [4, 3, 8]], ["Will (9, 5, 1)", [9, 5, 1]], ["Practicality (2, 7, 6)", [2, 7, 6]], ["Determination (4, 5, 6)", [4, 5, 6]], ["Sensitivity (2, 5, 8)", [2, 5, 8]]];
  return { system, core, cycles: { year: py, month: pm, day: pd, yearText: YEAR[py] }, loShu: { grid, order: [4, 9, 2, 3, 5, 7, 8, 1, 6], full: lines.filter(([, l]) => l.every((n) => grid[n])).map(([n]) => n), empty: lines.filter(([, l]) => l.every((n) => !grid[n])).map(([n]) => n), missing: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !grid[n]) } };
}

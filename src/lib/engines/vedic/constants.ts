import type { Graha } from "@/lib/core/nakshatra";

export type Varga = 1 | 2 | 3 | 4 | 7 | 9 | 10 | 12 | 16 | 20 | 24 | 27 | 30 | 40 | 45 | 60;
export const SEVEN: Graha[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
export const SIGN_LORD: Graha[] = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
/** Deep exaltation as absolute sidereal longitude. Nodes follow the common Taurus/Scorpio convention. */
export const EXALT: Record<Graha, number> = { Sun: 10, Moon: 33, Mars: 298, Mercury: 165, Jupiter: 95, Venus: 357, Saturn: 200, Rahu: 50, Ketu: 230 };
export const MOOLATRIKONA: Partial<Record<Graha, [sign: number, from: number, to: number]>> = {
  Sun: [4, 0, 20], Moon: [1, 3, 30], Mars: [0, 0, 12], Mercury: [5, 15, 20], Jupiter: [8, 0, 10], Venus: [6, 0, 15], Saturn: [10, 0, 20],
};
export const OWN: Record<Graha, number[]> = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10], Rahu: [], Ketu: [] };
/** Naisargika maitri (Parashara): 1 friend, 0 neutral, -1 enemy. */
const F = (friends: Graha[], enemies: Graha[]) => ({ friends, enemies });
const NATURAL: Record<Graha, { friends: Graha[]; enemies: Graha[] }> = {
  Sun: F(["Moon", "Mars", "Jupiter"], ["Venus", "Saturn"]), Moon: F(["Sun", "Mercury"], []), Mars: F(["Sun", "Moon", "Jupiter"], ["Mercury"]),
  Mercury: F(["Sun", "Venus"], ["Moon"]), Jupiter: F(["Sun", "Moon", "Mars"], ["Mercury", "Venus"]), Venus: F(["Mercury", "Saturn"], ["Sun", "Moon"]),
  Saturn: F(["Mercury", "Venus"], ["Sun", "Moon", "Mars"]), Rahu: F(["Mercury", "Venus", "Saturn"], ["Sun", "Moon", "Mars"]), Ketu: F(["Mars", "Venus", "Saturn"], ["Sun", "Moon"]),
};
export const naturalRelation = (a: Graha, b: Graha): -1 | 0 | 1 => (NATURAL[a].friends.includes(b) ? 1 : NATURAL[a].enemies.includes(b) ? -1 : 0);
/** Full Parashari aspects, counted in signs inclusive of the starting sign. Nodes are given the 7th only. */
export const ASPECTS: Record<Graha, number[]> = { Sun: [7], Moon: [7], Mercury: [7], Venus: [7], Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10], Rahu: [7], Ketu: [7] };
/** Combustion orbs in degrees (Surya Siddhanta); second value when retrograde. */
export const COMBUST: Partial<Record<Graha, [number, number]>> = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
export const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12], UPACHAYA = [3, 6, 10, 11];

export const HOUSE_THEME: string[] = ["", "self, body and vitality", "wealth, speech and family", "courage, siblings and skill", "home, mother and property", "intellect, children and creativity",
  "service, debt and competition", "partnership and marriage", "longevity, crisis and hidden matters", "dharma, teachers and fortune", "work, status and action", "gains, networks and ambitions", "loss, distance and release"];
export const HOUSE_NAME = ["", "Tanu", "Dhana", "Sahaja", "Sukha", "Putra", "Ari", "Yuvati", "Randhra", "Dharma", "Karma", "Labha", "Vyaya"];
export const GRAHA_THEME: Record<Graha, string> = { Sun: "authority, vitality and purpose", Moon: "mind, feeling and nourishment", Mars: "drive, courage and technical skill", Mercury: "intellect, trade and speech",
  Jupiter: "wisdom, growth and counsel", Venus: "affection, art and comfort", Saturn: "discipline, endurance and responsibility", Rahu: "unconventional ambition and the foreign", Ketu: "detachment, insight and specialisation" };
export const SANSKRIT: Record<Graha, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangala", Mercury: "Budha", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };

export const LAGNA_TEXT = [
  "direct, quick to begin and happiest with a clear challenge", "steady, sensory and loyal, slow to move but hard to turn aside", "curious, verbal and many-sided, needing variety to stay engaged",
  "protective, intuitive and responsive to the mood of a room", "warm, proud and naturally visible, with a need for meaningful recognition", "precise, observant and useful, inclined to improve whatever is in front of them",
  "diplomatic, fair-minded and attentive to form, sometimes slow to decide", "intense, private and strategic, with strong staying power", "candid, principled and expansive, drawn to teaching and travel",
  "patient, pragmatic and ambitious, taking the long road deliberately", "independent, systematic and socially minded, at ease with unusual ideas", "imaginative, compassionate and porous to atmosphere, needing quiet to recover"];
export const NAK_TEXT = ["swift, pioneering and healing", "intense, creative and able to carry burdens", "sharp, purifying and critical", "fertile, attractive and growth-oriented", "searching, gentle and restless",
  "stormy, analytical and renewing", "hopeful, restoring and philosophical", "nourishing, dutiful and devoted", "penetrating, shrewd and hypnotic", "dignified, ancestral and commanding", "pleasure-loving, artistic and relaxed",
  "dependable, generous and contractual", "skilful, dexterous and witty", "design-minded, brilliant and individual", "independent, adaptable and diplomatic", "goal-driven, competitive and determined",
  "friendly, devoted and organised", "senior, protective and resourceful", "root-seeking, investigative and unsparing", "persuasive, invigorating and proud", "principled, enduring and victorious", "attentive, learned and well-connected",
  "rhythmic, prosperous and bold", "solitary, scientific and healing", "fiery, idealistic and two-sided", "deep, restrained and wise", "kind, protective and completing"];

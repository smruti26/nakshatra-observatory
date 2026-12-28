/** Names only. Rulerships and dignities belong to each tradition's own engine. */
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;
export const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"] as const;
export const ELEMENTS = ["Fire", "Earth", "Air", "Water"] as const;
export const MODALITIES = ["Movable", "Fixed", "Dual"] as const;
export const elementOf = (s: number) => ELEMENTS[s % 4];
export const modalityOf = (s: number) => MODALITIES[s % 3];
export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
export const listAnd = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

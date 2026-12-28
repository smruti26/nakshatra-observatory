import { norm360, signOf } from "@/lib/core/angles";
import type { Varga } from "./constants";

export const VARGAS: { d: Varga; name: string; area: string; method: string }[] = [
  { d: 1, name: "Rashi", area: "Body, life as a whole", method: "The sidereal sign itself." },
  { d: 2, name: "Hora", area: "Wealth", method: "Odd signs: first 15° Leo, then Cancer. Even signs: the reverse." },
  { d: 3, name: "Drekkana", area: "Siblings, courage", method: "Each 10° falls in the sign itself, the 5th and the 9th." },
  { d: 4, name: "Chaturthamsa", area: "Property, fortune", method: "Each 7°30′ falls in the sign itself, the 4th, 7th and 10th." },
  { d: 7, name: "Saptamsa", area: "Children", method: "Odd signs count from the sign itself, even signs from the 7th." },
  { d: 9, name: "Navamsa", area: "Marriage, inner strength", method: "3°20′ parts. Movable signs start from themselves, fixed from the 9th, dual from the 5th." },
  { d: 10, name: "Dasamsa", area: "Career, public life", method: "Odd signs count from the sign itself, even signs from the 9th." },
  { d: 12, name: "Dwadasamsa", area: "Parents", method: "2°30′ parts counted from the sign itself." },
  { d: 16, name: "Shodasamsa", area: "Vehicles, comforts", method: "Movable signs start from Aries, fixed from Leo, dual from Sagittarius." },
  { d: 20, name: "Vimsamsa", area: "Spiritual practice", method: "Movable signs start from Aries, fixed from Sagittarius, dual from Leo." },
  { d: 24, name: "Chaturvimsamsa", area: "Education", method: "Odd signs start from Leo, even signs from Cancer." },
  { d: 27, name: "Bhamsa", area: "Strengths and weaknesses", method: "Fire signs start from Aries, earth Cancer, air Libra, water Capricorn." },
  { d: 30, name: "Trimsamsa", area: "Adversity", method: "Unequal parts of 5, 5, 8, 7, 5° ruled by Mars, Saturn, Jupiter, Mercury, Venus in odd signs; reversed in even signs." },
  { d: 40, name: "Khavedamsa", area: "Maternal legacy", method: "Odd signs start from Aries, even signs from Libra." },
  { d: 45, name: "Akshavedamsa", area: "Paternal legacy", method: "Movable signs start from Aries, fixed from Leo, dual from Sagittarius." },
  { d: 60, name: "Shashtiamsa", area: "Past karma, fine detail", method: "Half-degree parts counted from the sign itself." },
];

/** Sign index (0..11) in the given Parashari division. */
export function vargaSign(lon: number, d: Varga): number {
  const L = norm360(lon), s = signOf(L), deg = L - s * 30, odd = s % 2 === 0;
  const part = Math.min(d - 1, Math.floor((deg * d) / 30 + 1e-10));
  const mod = s % 3; // 0 movable, 1 fixed, 2 dual
  switch (d) {
    case 1: return s;
    case 2: return odd === (part === 0) ? 4 : 3;
    case 3: return (s + part * 4) % 12;
    case 4: return (s + part * 3) % 12;
    case 7: return (s + (odd ? 0 : 6) + part) % 12;
    case 9: return ([s, s + 8, s + 4][mod] + part) % 12;
    case 10: return (s + (odd ? 0 : 8) + part) % 12;
    case 12: return (s + part) % 12;
    case 16: case 45: return ([0, 4, 8][mod] + part) % 12;
    case 20: return ([0, 8, 4][mod] + part) % 12;
    case 24: return ((odd ? 4 : 3) + part) % 12;
    case 27: return ([0, 3, 6, 9][s % 4] + part) % 12;
    case 30: {
      const table: [number, number][] = odd ? [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]] : [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]];
      return table.find(([end]) => deg < end)![1];
    }
    case 40: return ((odd ? 0 : 6) + part) % 12;
    case 60: return (s + part) % 12;
  }
}
/** Degrees inside the varga sign, by proportional expansion of the division (not defined for D30, whose parts are unequal). */
export const vargaDegree = (lon: number, d: Varga) => (d === 30 ? null : ((norm360(lon) % 30) * d) % 30);

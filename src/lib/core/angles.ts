/** Pure angle helpers. No astrology in here. */
export const DEG = Math.PI / 180;
export const norm360 = (x: number) => ((x % 360) + 360) % 360;
/** Signed difference a-b in (-180, 180]. */
export const diff180 = (a: number, b: number) => {
  const d = norm360(a - b);
  return d > 180 ? d - 360 : d;
};
export const separation = (a: number, b: number) => Math.abs(diff180(a, b));
export const sind = (d: number) => Math.sin(d * DEG);
export const cosd = (d: number) => Math.cos(d * DEG);
export const tand = (d: number) => Math.tan(d * DEG);
export const asind = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) / DEG;
export const atan2d = (y: number, x: number) => Math.atan2(y, x) / DEG;
export const signOf = (lon: number) => Math.floor(norm360(lon) / 30) % 12;
export const degInSign = (lon: number) => norm360(lon) % 30;
/** Forward (zodiacal) house count from one sign to another, 1..12. */
export const houseFrom = (fromSign: number, toSign: number) => ((toSign - fromSign + 12) % 12) + 1;

export function dms(value: number, seconds = true): string {
  const total = Math.floor(value * 3600 + 1e-6);
  const d = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return seconds ? `${p(d)}°${p(m)}'${p(s)}"` : `${p(d)}°${p(m)}'`;
}

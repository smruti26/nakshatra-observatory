import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const engines = ["vedic", "kp", "western", "panchang", "numerology"];
const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "drizzle/**", "test-results/**", "playwright-report/**"] }, ...next, ...ts,
  // Astrology engines may use lib/core only, never one another.
  ...engines.map((e) => ({ files: [`src/lib/engines/${e}/**/*.ts`], rules: { "no-restricted-imports": ["error", { patterns: [{ group: engines.filter((x) => x !== e).map((x) => `@/lib/engines/${x}*`), message: "Engines must stay independent. Move shared arithmetic to lib/core." }] }] } })),
];
export default config;

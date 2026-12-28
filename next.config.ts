import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", `connect-src 'self'${dev ? " ws:" : ""}`, "object-src 'none'", "base-uri 'self'", "form-action 'self' https://accounts.google.com", "frame-ancestors 'none'"].join("; ");
const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "@react-pdf/renderer"],
  // Files read at runtime must be traced into the serverless functions that need them.
  outputFileTracingIncludes: { "/api/reports/[id]/pdf": ["./assets/fonts/*.ttf"], "/*": ["./drizzle/**/*"] },
  // PGlite is a local-development database, so its 20 MB of WebAssembly stays out of the Vercel functions.
  outputFileTracingExcludes: process.env.VERCEL ? { "/*": ["./node_modules/@electric-sql/pglite/**/*", "./.data/**/*"] } : { "/*": ["./.data/**/*"] },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" }, { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] }];
  },
};
export default config;

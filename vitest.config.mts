import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src"), "server-only": path.resolve(import.meta.dirname, "tests/helpers/empty.ts") } },
  test: { include: ["tests/unit/**/*.test.{ts,tsx}", "tests/integration/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 60_000 },
});

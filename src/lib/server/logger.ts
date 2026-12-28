type Fields = Record<string, unknown>;
const write = (level: "info" | "warn" | "error", at: string, f: Fields) => (level === "info" ? console.log : console[level])(JSON.stringify({ level, at, time: new Date().toISOString(), ...f }));
/** One JSON object per line, which Vercel and most log drains index as fields. Never pass birth data or credentials. */
export const log = { info: (at: string, f: Fields = {}) => write("info", at, f), warn: (at: string, f: Fields = {}) => write("warn", at, f),
  error: (at: string, e: unknown, f: Fields = {}) => write("error", at, { ...f, message: e instanceof Error ? e.message : String(e), stack: e instanceof Error ? e.stack : undefined, cause: e instanceof Error && e.cause ? String(e.cause) : undefined }) };

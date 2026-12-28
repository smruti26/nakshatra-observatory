"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export class RequestError extends Error { constructor(m: string, public fields?: Record<string, string>) { super(m); } }
/** JSON request helper with one error shape for every form. */
export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined }); } catch { throw new RequestError("The server could not be reached. Check your connection and try again."); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new RequestError(j.error ?? "The request failed.", j.fields); return j as T;
}
export function Tabs({ tabs, initial = 0 }: { tabs: { label: string; content: ReactNode }[]; initial?: number }) {
  const [i, set] = useState(initial), id = useId(), refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; set(n); refs.current[n]?.focus(); };
  return <div className="min-w-0"><div role="tablist" onKeyDown={key} className="mb-6 flex gap-x-6 overflow-x-auto border-b border-rule-strong">{tabs.map((t, k) => <button key={t.label} ref={(el) => { refs.current[k] = el; }} role="tab" id={`${id}t${k}`} aria-selected={i === k} aria-controls={`${id}p${k}`} tabIndex={i === k ? 0 : -1} onClick={() => set(k)} className={`-mb-px min-h-11 whitespace-nowrap border-b-[3px] py-2 font-semibold ${i === k ? "border-gold text-ink" : "border-transparent text-muted hover:text-ink"}`}>{t.label}</button>)}</div>
    <div role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} key={i}>{tabs[i].content}</div></div>;
}
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return <div role="group" aria-label={label} className="inline-flex flex-wrap border border-rule-strong">{options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={`min-h-9 px-3 text-sm font-semibold ${o.value === value ? "bg-night-2 text-on-night" : "text-muted hover:bg-leaf-2 hover:text-ink"}`}>{o.label}</button>)}</div>;
}
export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--gold)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
export function Field({ label, hint, error, children, id }: { label: string; hint?: string; error?: string; id: string; children: ReactNode }) { return <div className="min-w-0"><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>{children}{error ? <p id={`${id}-err`} className="mt-1 text-sm text-madder">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}</div>; }
export const ErrorText = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="border-l-[3px] border-madder bg-madder-soft px-3 py-2 text-sm">{children}</p> : null);
/** Button that performs one request, shows progress and errors, then refreshes the page data. */
export function ActionButton({ url, method = "POST", body, children, className = "btn btn-quiet", confirm, done, to, label }: { url: string; method?: string; body?: unknown; children: ReactNode; className?: string; confirm?: { title: string; text: string; action: string }; done?: string; to?: string; label?: string }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<string | null>(null), [err, setErr] = useState(false), r = useRouter(), dlg = useRef<HTMLDialogElement>(null);
  const go = async () => { dlg.current?.close(); setBusy(true); setMsg(null); setErr(false); try { await api(url, method, body); if (done) setMsg(done); if (to) r.push(to); r.refresh(); } catch (e) { setErr(true); setMsg((e as Error).message); } finally { setBusy(false); } };
  return <span className="inline-flex flex-col items-start gap-1"><button type="button" aria-label={label} className={className} disabled={busy} onClick={() => (confirm ? dlg.current?.showModal() : go())}>{busy ? "Working…" : children}</button>{msg ? <span role={err ? "alert" : "status"} className={`text-xs ${err ? "text-madder" : "text-verdigris"}`}>{msg}</span> : null}
    {confirm ? <dialog ref={dlg} className="m-auto w-[min(26rem,92vw)] border border-rule-strong bg-leaf p-6 text-ink backdrop:bg-night/60"><h2>{confirm.title}</h2><p className="mt-2 text-muted">{confirm.text}</p><div className="mt-5 flex justify-end gap-2"><button type="button" className="btn btn-quiet" onClick={() => dlg.current?.close()}>Keep it</button><button type="button" className="btn btn-danger" onClick={go}>{confirm.action}</button></div></dialog> : null}</span>;
}

"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { ProfileInput } from "@/lib/shared/schemas";
import { api, ErrorText, Field, RequestError } from "@/components/ui/client";
import { PlacePicker, type PlaceValue } from "./place-picker";

type Initial = Partial<ProfileInput> & { id?: string };
const toOffset = (s: string): number | null | undefined => { if (!s.trim()) return null; const m = /^([+-]?)(\d{1,2}):?([0-5]\d)$/.exec(s.trim()); return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : undefined; };
const showOffset = (n?: number | null) => (n === null || n === undefined ? "" : `${n < 0 ? "-" : "+"}${String(Math.floor(Math.abs(n) / 60)).padStart(2, "0")}:${String(Math.abs(n) % 60).padStart(2, "0")}`);
export function ProfileForm({ initial = {}, next = "/vedic" }: { initial?: Initial; next?: string }) {
  const [f, set] = useState({ name: initial.name ?? "", date: initial.date ?? "", time: initial.time ?? "", gender: initial.gender ?? "", timeAccuracy: initial.timeAccuracy ?? "exact", notes: initial.notes ?? "", isDefault: initial.isDefault ?? false, offset: showOffset(initial.utcOffsetMinutes) });
  const [place, setPlace] = useState<PlaceValue>({ name: initial.place ?? "", lat: initial.lat ?? null, lon: initial.lon ?? null, timezone: initial.timezone ?? "" }), [err, setErr] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), r = useRouter();
  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault(); const off = toOffset(f.offset), er: Record<string, string> = {};
    if (!f.name.trim()) er.name = "Enter a name."; if (!f.date) er.date = "Enter the date of birth."; if (!f.time) er.time = "Enter the time. If it is unknown, use 12:00 and set accuracy to unknown."; if (place.lat === null || place.lon === null) er.place = "Choose a place from the list, or type its coordinates."; if (!place.timezone) er.timezone = "Choose a time zone."; if (off === undefined) er.offset = "Use the form +05:30.";
    setErr(er); if (Object.keys(er).length) { setMsg("Some details are missing. They are marked below."); return; }
    setBusy(true); setMsg("");
    try { const body = { name: f.name, date: f.date, time: f.time, place: place.name, lat: place.lat, lon: place.lon, timezone: place.timezone, utcOffsetMinutes: off, gender: f.gender || null, timeAccuracy: f.timeAccuracy, notes: f.notes, isDefault: f.isDefault };
      const x = await api<{ profile: { id: string } }>(initial.id ? `/api/profiles/${initial.id}` : "/api/profiles", initial.id ? "PUT" : "POST", body); await api("/api/profiles/select", "POST", { id: x.profile.id }); r.push(next); r.refresh();
    } catch (x) { setMsg((x as Error).message); setErr((x as RequestError).fields ?? {}); setBusy(false); }
  };
  return <form onSubmit={submit} noValidate className="space-y-6"><ErrorText>{msg}</ErrorText>
    <Field label="Full name" id="name" error={err.name}><input id="name" className="control" autoComplete="off" value={f.name} onChange={up("name")} aria-invalid={!!err.name} /></Field>
    <div className="grid gap-4 sm:grid-cols-3"><Field label="Date of birth" id="date" error={err.date}><input id="date" type="date" min="1800-01-01" max="2100-12-31" className="control" value={f.date} onChange={up("date")} aria-invalid={!!err.date} /></Field><Field label="Time of birth" id="time" error={err.time} hint="Seconds are optional"><input id="time" type="time" step={1} className="control" value={f.time} onChange={up("time")} aria-invalid={!!err.time} /></Field>
      <Field label="Time accuracy" id="acc" hint="Four minutes move the ascendant about 1°"><select id="acc" className="control" value={f.timeAccuracy} onChange={up("timeAccuracy")}><option value="exact">Exact, from a record</option><option value="approximate">Approximate</option><option value="unknown">Unknown</option></select></Field></div>
    <PlacePicker value={place} onChange={setPlace} errors={err} />
    <details className="border-t border-rule pt-4"><summary className="font-semibold">Corrections and notes</summary><div className="mt-4 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field label="UTC offset on the birth record" id="off" error={err.offset} hint="Leave empty to use historical time-zone rules, including daylight saving"><input id="off" className="control num" placeholder="+05:30" value={f.offset} onChange={up("offset")} /></Field><Field label="Gender (optional)" id="gender"><select id="gender" className="control" value={f.gender} onChange={up("gender")}><option value="">Not stated</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></Field></div>
      <Field label="Notes" id="notes"><textarea id="notes" className="control" rows={3} value={f.notes} onChange={up("notes")} /></Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--gold)]" checked={f.isDefault} onChange={(e) => set({ ...f, isDefault: e.target.checked })} />Open this profile first</label></div></details>
    <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : initial.id ? "Save changes" : "Generate Kundli"}</button></form>;
}

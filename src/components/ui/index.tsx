import Link from "next/link";
import type { ReactNode } from "react";

export function PageHead({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div className="max-w-[68ch]"><h1>{title}</h1>{children ? <div className="mt-2 text-muted">{children}</div> : null}</div>{actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}</div>;
}
export function Panel({ title, note, children, className = "", actions, id }: { title?: string; note?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode; id?: string }) {
  return <section id={id} className={`panel min-w-0 p-5 sm:p-6 ${className}`}>{title ? <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><div><h2>{title}</h2>{note ? <p className="mt-1 max-w-[68ch] text-sm text-muted">{note}</p> : null}</div>{actions}</div> : null}{children}</section>;
}
export type Tone = "good" | "mixed" | "care" | "plain";
const TONES: Record<Tone, string> = { good: "bg-verdigris-soft text-verdigris", mixed: "bg-gold-soft text-gold", care: "bg-madder-soft text-madder", plain: "bg-leaf-2 text-muted" };
export const Tag = ({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) => <span className={`inline-block whitespace-nowrap rounded-[2px] px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
export const toneFor = (t: string): Tone => (["supportive", "strong", "promised", "good", "benefic", "yogakaraka"].includes(t) ? "good" : ["demanding", "cancelled", "not promised", "care", "avoid", "malefic", "weak"].includes(t) ? "care" : "mixed");
export const Notice = ({ children, tone = "mixed" }: { children: ReactNode; tone?: Tone }) => <div role="note" className={`border-l-[3px] px-4 py-3 text-sm ${tone === "care" ? "border-madder bg-madder-soft" : tone === "good" ? "border-verdigris bg-verdigris-soft" : "border-gold bg-gold-soft"}`}>{children}</div>;
export const Empty = ({ title, children, href, action }: { title: string; children: ReactNode; href?: string; action?: string }) => <div className="border border-dashed border-rule-strong px-6 py-10 text-center"><h3>{title}</h3><p className="mx-auto mt-1 max-w-[48ch] text-muted">{children}</p>{href && action ? <Link href={href} className="btn btn-primary mt-5">{action}</Link> : null}</div>;
export const Facts = ({ items }: { items: [string, ReactNode][] }) => <dl className="grid grid-cols-[auto_1fr] content-start gap-x-5 gap-y-2 text-sm">{items.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="num min-w-0">{v}</dd></div>)}</dl>;
export function Meter({ value, tone, label }: { value: number; tone: Tone; label: string }) { const c = { good: "bg-verdigris", mixed: "bg-gold", care: "bg-madder", plain: "bg-muted" }[tone]; return <div className="flex items-center gap-3"><div role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="relative h-1.5 w-full bg-leaf-2"><div className={`h-full ${c}`} style={{ width: `${value}%` }} /><div className="absolute top-[-3px] left-1/2 h-3 w-px bg-rule-strong" /></div><span className="num w-8 text-right text-sm font-semibold">{value}</span></div>; }
export { default as Table } from "./table";

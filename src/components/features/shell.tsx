"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { BookOpen, CalendarDays, Compass, FileText, Grid3x3, Hash, Heart, Home, LayoutDashboard, LogOut, Menu, Orbit, PenLine, Save, Settings, Sigma, Sparkles, Split, Users, Waypoints, X } from "lucide-react";
import { api } from "@/components/ui/client";

const NAV: { group: string; items: [href: string, label: string, icon: typeof Home][] }[] = [
  { group: "Overview", items: [["/", "Home", Home], ["/dashboard", "Dashboard", LayoutDashboard], ["/profiles", "Birth profiles", Users], ["/generate", "Generate Kundli", PenLine]] },
  { group: "Astrology systems", items: [["/vedic", "Vedic astrology", Compass], ["/kp", "KP astrology", Split], ["/western", "Western astrology", Orbit], ["/compare", "Compare systems", Sigma]] },
  { group: "Charts and timing", items: [["/divisional", "Divisional charts", Grid3x3], ["/dasha", "Dasha analysis", Waypoints], ["/transits", "Planetary transits", Sparkles], ["/panchang", "Panchang", CalendarDays]] },
  { group: "Tools", items: [["/matching", "Kundli matching", Heart], ["/numerology", "Numerology", Hash], ["/reports", "Reports", FileText], ["/saved", "Saved charts", Save]] },
  { group: "More", items: [["/settings", "Settings", Settings], ["/learn", "Learning centre", BookOpen]] } ];

export function Shell({ children, user, profiles, activeId, theme }: { children: ReactNode; user: { name: string; isGuest: boolean } | null; profiles: { id: string; name: string }[]; activeId: string | null; theme: "light" | "dark" }) {
  const path = usePathname(), r = useRouter(), [open, setOpen] = useState(false), [busy, start] = useTransition(), menu = useRef<HTMLButtonElement>(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (!open) return; const f = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); menu.current?.focus(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [open]);
  const select = (id: string) => start(async () => { await api("/api/profiles/select", "POST", { id }); r.refresh(); });
  const out = async () => { await api("/api/auth/logout", "POST"); r.push("/"); r.refresh(); };
  return <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-leaf focus:px-4 focus:py-2">Skip to content</a>
    {open ? <button aria-label="Close menu" className="fixed inset-0 z-30 bg-night/60 lg:hidden" onClick={() => setOpen(false)} /> : null}
    <aside className={`fixed inset-y-0 left-0 z-40 w-[15.5rem] flex-col overflow-y-auto bg-night text-on-night lg:sticky lg:top-0 lg:flex lg:h-dvh ${open ? "flex" : "hidden"}`}>
      <div className="flex items-center justify-between px-5 pt-5 pb-3"><Link href="/" prefetch={false} className="font-display text-lg leading-tight font-semibold" onClick={() => setOpen(false)}>Nakshatra<br /><span className="text-gilt">Observatory</span></Link><button className="p-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button></div>
      <nav aria-label="Main" className="flex-1 px-2 pb-6">{NAV.map((g) => <div key={g.group} className="mt-3"><p className="px-3 pb-1 text-xs text-on-night-muted">{g.group}</p><ul>{g.items.map(([href, label, Icon]) => { const on = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`); return <li key={href}><Link href={href} prefetch={href === "/" ? false : undefined} aria-current={on ? "page" : undefined} onClick={() => setOpen(false)} className={`flex min-h-10 items-center gap-3 border-l-[3px] px-3 text-sm focus-visible:outline-gilt ${on ? "border-gilt bg-night-2 font-semibold" : "border-transparent text-on-night/85 hover:bg-night-2"}`}><Icon size={17} strokeWidth={1.6} className={on ? "text-gilt" : "text-on-night-muted"} />{label}</Link></li>; })}</ul></div>)}</nav>
    </aside>
    <div className="min-w-0"><header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-rule bg-page px-4 sm:px-8"><button ref={menu} className="-ml-2 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu size={22} /></button>
      {user && profiles.length ? <label className="flex min-w-0 items-center gap-2 text-sm"><span className="hidden text-muted sm:inline">Viewing</span><select aria-label="Birth profile being viewed" className="control !min-h-10 max-w-[14rem] font-semibold" value={activeId ?? ""} disabled={busy} onChange={(e) => select(e.target.value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label> : null}
      <div className="ml-auto flex items-center gap-2 text-sm">{user ? <>{user.isGuest ? <Link href="/login?mode=register" className="btn btn-quiet btn-small !hidden sm:!inline-flex">Create account</Link> : <span className="hidden max-w-[12rem] truncate text-muted sm:inline">{user.name}</span>}<button onClick={out} className="p-2 text-muted hover:text-ink" aria-label="Sign out" title="Sign out"><LogOut size={18} /></button></> : <Link href="/login" className="btn btn-primary btn-small">Sign in</Link>}</div></header>
      <main id="main" className="mx-auto max-w-[78rem] px-4 py-8 sm:px-8" aria-busy={busy}>{children}</main></div></div>;
}

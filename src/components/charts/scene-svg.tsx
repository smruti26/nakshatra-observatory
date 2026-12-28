"use client";
import { forwardRef, type KeyboardEvent } from "react";
import { PLANET_GLYPHS, SIGN_GLYPHS } from "@/lib/charts/glyphs";
import type { Role, Scene } from "@/lib/charts/scene";

const COLOR: Record<Role, string> = { frame: "var(--ink)", rule: "var(--rule-strong)", faint: "var(--rule)", ink: "var(--ink)", muted: "var(--muted)", accent: "var(--gold)", cell: "var(--rule-strong)", good: "var(--verdigris)", tense: "var(--madder)" };
export function GlyphPath({ set, id, stroke = "currentColor", w = 1.7 }: { set: "planet" | "sign"; id: string | number; stroke?: string; w?: number }) { const g = set === "planet" ? PLANET_GLYPHS[id] : SIGN_GLYPHS[id as number]; return g ? <>{g.d ? <path d={g.d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /> : null}{g.c?.map((c, i) => <circle key={i} cx={c[0]} cy={c[1]} r={c[2]} fill="none" stroke={stroke} strokeWidth={w} />)}{g.dot ? <circle cx={g.dot[0]} cy={g.dot[1]} r={g.dot[2]} fill={stroke} /> : null}</> : null; }
export const Glyph = ({ set = "planet", id, size = 20, className = "" }: { set?: "planet" | "sign"; id: string | number; size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={`inline-block shrink-0 ${className}`}><GlyphPath set={set} id={id} /></svg>;

interface Props { scene: Scene; onSelect?: (key: string) => void; selected?: string | null; names?: Record<string, string>; className?: string }
/** Draws a scene as SVG. Shapes with a key respond to click, Enter and Space. */
export const SceneSvg = forwardRef<SVGSVGElement, Props>(function SceneSvg({ scene, onSelect, selected, names = {}, className }, ref) {
  const seen = new Set<string>();
  const act = (key?: string, strong = false) => { if (!key || !onSelect) return {}; const base = { onClick: () => onSelect(key), style: { cursor: "pointer" } }; if (!strong || seen.has(key)) return base; seen.add(key); return { ...base, role: "button", tabIndex: 0, "aria-label": names[key] ?? key.replace(":", " "), "aria-pressed": selected === key, onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(key); } } }; };
  return <svg ref={ref} viewBox={`-3 -3 ${scene.size + 6} ${scene.size + 6}`} role={onSelect ? "group" : "img"} aria-label={scene.label} className={className} xmlns="http://www.w3.org/2000/svg" fontFamily="Mukta, sans-serif">{scene.shapes.map((s, i) => { const c = COLOR[s.role], on = "key" in s && !!s.key && s.key === selected;
    switch (s.t) {
      case "poly": return <polygon key={i} points={s.pts.map((p) => p.join(",")).join(" ")} fill={s.fill ? (on ? "var(--gold-soft)" : s.role === "accent" ? "var(--verdigris-soft)" : "var(--leaf)") : "none"} stroke={s.w === 0 ? "none" : s.role === "accent" ? COLOR.cell : c} strokeWidth={s.w ?? 1} {...act(s.key, true)} />;
      case "line": return <line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={c} strokeWidth={s.w ?? 1} strokeDasharray={s.dash ? "3 3" : undefined} />;
      case "circle": return <circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.r} fill="none" stroke={c} strokeWidth={s.w ?? 1} />;
      case "text": return s.s ? <text key={i} x={s.x} y={s.y} fontSize={s.size} fill={c} textAnchor={s.anchor} fontWeight={s.bold ? 600 : 400} textDecoration={on && s.key?.startsWith("planet") ? "underline" : undefined} {...act(s.key, s.key?.startsWith("planet"))}>{s.s}</text> : null;
      case "glyph": return <g key={i} transform={`translate(${s.x - s.size / 2} ${s.y - s.size / 2}) scale(${s.size / 24})`} {...act(s.key, true)}>{s.key ? <rect x={-3} y={-3} width={30} height={30} fill={on ? "var(--gold-soft)" : "transparent"} /> : null}<GlyphPath set={s.set} id={s.id} stroke={c} /></g>;
    } })}</svg>;
});
/** Saves an SVG element as a standalone SVG or a PNG, with the theme colours written in. */
export async function downloadSvg(el: SVGSVGElement, name: string, kind: "svg" | "png") {
  const css = getComputedStyle(document.documentElement), src = new XMLSerializer().serializeToString(el).replace(/var\((--[\w-]+)\)/g, (_, v) => css.getPropertyValue(v).trim()), box = el.viewBox.baseVal, bg = css.getPropertyValue("--leaf").trim();
  const full = src.replace(/(<svg[^>]*>)/, `$1<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${bg}"/>`).replace("<svg ", `<svg width="${box.width}" height="${box.height}" `), blob = new Blob([full], { type: "image/svg+xml" });
  const save = (b: Blob) => { const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = `${name.replace(/[^\w -]+/g, "").trim()}.${kind}`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  if (kind === "svg") return save(blob);
  const img = new Image(), u = URL.createObjectURL(blob); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = u; }); const cv = document.createElement("canvas"); cv.width = 1600; cv.height = 1600; cv.getContext("2d")!.drawImage(img, 0, 0, 1600, 1600); URL.revokeObjectURL(u); cv.toBlob((b) => b && save(b), "image/png");
}

"use client";
import { Download, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { downloadSvg } from "./scene-svg";
/** Zoom, pan by scrolling, and export: shared by every chart. */
export function ChartFrame({ name, svg, children, tools }: { name: string; svg: RefObject<SVGSVGElement | null>; children: ReactNode; tools?: ReactNode }) {
  const [z, setZ] = useState(1), box = useRef<HTMLDivElement>(null), step = (d: number) => setZ((x) => Math.max(1, Math.min(2.5, Math.round((x + d) * 4) / 4)));
  return <div className="min-w-0">{tools ? <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">{tools}</div> : null}<div className="plate m-1"><div ref={box} className="overflow-auto" style={{ maxHeight: z > 1 ? "80vh" : undefined }}><div style={{ width: `${z * 100}%` }}>{children}</div></div></div>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn btn-quiet btn-small" onClick={() => step(-0.5)} disabled={z <= 1} aria-label="Zoom out"><ZoomOut size={16} /></button><button type="button" className="btn btn-quiet btn-small" onClick={() => step(0.5)} disabled={z >= 2.5} aria-label="Zoom in"><ZoomIn size={16} /></button><button type="button" className="btn btn-quiet btn-small" onClick={() => svg.current && downloadSvg(svg.current, name, "svg")}><Download size={15} />SVG</button><button type="button" className="btn btn-quiet btn-small" onClick={() => svg.current && downloadSvg(svg.current, name, "png")}><Download size={15} />PNG</button></div></div>;
}

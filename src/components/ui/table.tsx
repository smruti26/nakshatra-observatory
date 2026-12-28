import type { ReactNode } from "react";
export default function Table({ head, rows, caption, right = [] }: { head: ReactNode[]; rows: ReactNode[][]; caption: string; right?: number[] }) {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}><table className="data"><caption className="sr-only">{caption}</caption><thead><tr>{head.map((h, i) => <th key={i} scope="col" className={right.includes(i) ? "r" : ""}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={right.includes(j) ? "r" : ""}>{c}</td>)}</tr>)}</tbody></table></div>;
}

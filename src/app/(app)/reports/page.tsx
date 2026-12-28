import type { Metadata } from "next";
import { chartContext, listReports } from "@/lib/server/data";
import { REPORT_SECTIONS } from "@/lib/shared/schemas";
import { PageHead, Panel } from "@/components/ui";
import { ActionButton } from "@/components/ui/client";
import { ReportBuilder } from "@/components/features/tools";
export const metadata: Metadata = { title: "Reports" };
export default async function Page() { const { user, profiles, active } = await chartContext("/reports"), list = await listReports(user.id);
  return <><PageHead title="Astrology reports">Choose the systems and sections, then download a paginated PDF. Reports are rebuilt from their settings each time, so an edited birth time is always reflected.</PageHead><div className="space-y-7"><Panel title="New report"><ReportBuilder profiles={profiles.map((p) => ({ id: p.id, name: p.name }))} activeId={active.id} /></Panel><Panel title="Your reports">{list.length ? <ul className="divide-y divide-rule">{list.map(({ report: r, profile }) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{r.title}</p><p className="text-sm text-muted">{profile}, {r.createdAt.toISOString().slice(0, 10)}. {r.config.sections.length} sections: {r.config.sections.map((x) => REPORT_SECTIONS.find((q) => q.id === x)?.label).join(", ")}.</p></div><div className="flex gap-2"><a className="btn btn-quiet btn-small" href={`/api/reports/${r.id}/pdf`}>Download PDF</a><ActionButton url={`/api/reports/${r.id}`} method="DELETE" className="btn btn-danger btn-small" label={`Delete ${r.title}`}>Delete</ActionButton></div></li>)}</ul> : <p className="text-muted">No reports yet.</p>}</Panel></div></>; }

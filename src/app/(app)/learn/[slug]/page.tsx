import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES } from "@/content/learn";
type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { slug } = await params, b = ARTICLES.find((x) => x.slug === slug); return { title: b?.title, description: b?.summary }; }
export default async function Page({ params }: P) { const { slug } = await params, i = ARTICLES.findIndex((a) => a.slug === slug); if (i < 0) notFound(); const a = ARTICLES[i], n = ARTICLES[(i + 1) % ARTICLES.length]; return <article className="max-w-[68ch]"><Link href="/learn" className="link text-sm">Learning centre</Link><h1 className="mt-3">{a.title}</h1><p className="mt-2 text-lg text-muted">{a.summary}</p>{a.body.map((s) => <section key={s.h} className="mt-8"><h2>{s.h}</h2>{s.p.map((x) => <p key={x} className="mt-3">{x}</p>)}{s.list ? <ul className="mt-3 list-disc space-y-1.5 pl-5">{s.list.map((x) => <li key={x}>{x}</li>)}</ul> : null}</section>)}<p className="mt-10 border-t border-rule-strong pt-4">Next: <Link className="link" href={`/learn/${n.slug}`}>{n.title}</Link></p></article>; }

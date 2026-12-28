import Link from "next/link";
export default function NotFound() { return <main className="mx-auto max-w-xl px-6 py-24"><h1>There is no page here</h1><p className="mt-3 text-muted">The address may be mistyped, or the item was deleted.</p><Link href="/dashboard" className="btn btn-primary mt-6">Open the dashboard</Link></main>; }

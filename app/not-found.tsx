import Link from "next/link";
export default function NotFound() {
  return <section className="wrap tall stack"><h1>That page isn&apos;t here</h1><p className="soft">The link may be old. Everything we sell is on one page.</p><Link className="btn" href="/shop">See all products</Link></section>;
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { bagLines, categories } from "@/lib/shop";
import { useStore } from "@/lib/store";

export function Header() {
  const path = usePathname();
  const { cat, bag, ready } = useStore();
  const portal = path.startsWith("/portal") || path.startsWith("/reset-password");
  const count = bagLines(bag, cat.products).reduce((a, l) => a + l.qty, 0);
  const types = categories(cat.products).slice(0, 5);
  return (
    <>
      {ready && cat.settings.test_mode && !portal && <div className="strip">Test store: these are sample products, not for sale yet.</div>}
      <header className="top">
        <div className="wrap bar">
          <Link className="logo" href={portal ? "/portal" : "/"}>Outfitsing</Link>
          {portal ? <Link href="/" style={{ padding: "10px 0" }}>View store</Link> : (
            <>
              <nav aria-label="Types">
                {types.map((c) => <Link key={c} href={`/shop?cat=${encodeURIComponent(c)}`}>{c}</Link>)}
                {cat.products.some((p) => p.was_price) && <Link href="/shop?cat=Sale">Sale</Link>}
              </nav>
              <Link className="ico" href="/shop" aria-label="Search products">
                <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
              </Link>
              <Link className="ico" href="/bag" aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`}>
                <svg viewBox="0 0 24 24" aria-hidden><path d="M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2" /></svg>
                {count > 0 && <span className="badge">{count}</span>}
              </Link>
            </>
          )}
        </div>
      </header>
    </>
  );
}

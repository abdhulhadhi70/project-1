"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Grid } from "@/components/ProductCard";
import { categories, filterProducts, type Filters } from "@/lib/shop";
import { useStore } from "@/lib/store";

export function ShopView() {
  const params = useSearchParams(), router = useRouter();
  const { products } = useStore().cat;
  const f: Filters = { cat: params.get("cat") ?? "", size: params.get("size") ?? "", q: params.get("q") ?? "", sort: params.get("sort") ?? "" };
  const [q, setQ] = useState(f.q);
  useEffect(() => setQ(f.q), [f.q]);

  // The address holds the filters, so a filtered list can be shared.
  const go = (patch: Partial<Filters>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, q, ...patch })) if (v) u.set(k, v);
    router.replace(`/shop${u.size ? `?${u}` : ""}`, { scroll: false });
  };
  useEffect(() => {
    if (q === f.q) return;
    const t = setTimeout(() => go({ q }), 300);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only typing should start this
  }, [q]);

  const list = filterProducts(products, { ...f, q });
  const chips = ["", ...categories(products), ...(products.some((p) => p.was_price) ? ["Sale"] : [])];
  const sizes = [...new Set(products.flatMap((p) => p.stock.map((s) => s.size)))].filter((s) => s !== "One size");
  return (
    <section className="wrap tall">
      <h1>{f.cat || "All products"}</h1>
      <div className="filters">
        <input type="search" aria-label="Search products" placeholder="Search by name or code" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="two">
          <select aria-label="Size" value={f.size} onChange={(e) => go({ size: e.target.value })}><option value="">Any size</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select>
          <select aria-label="Sort" value={f.sort} onChange={(e) => go({ sort: e.target.value })}><option value="">Newest</option><option value="low">Price: low first</option><option value="high">Price: high first</option></select>
        </div>
        <div className="chips">{chips.map((c) => <button key={c} className={c === f.cat ? "chip on" : "chip"} aria-pressed={c === f.cat} onClick={() => go({ cat: c })}>{c || "All"}</button>)}</div>
      </div>
      <p className="soft" role="status" style={{ marginBottom: 14 }}>{list.length} product{list.length === 1 ? "" : "s"}</p>
      {list.length ? <Grid list={list} /> : <div className="stack"><p>Nothing matches. Try another size or type.</p><button className="btn line" onClick={() => { setQ(""); router.replace("/shop"); }}>Show everything</button></div>}
    </section>
  );
}

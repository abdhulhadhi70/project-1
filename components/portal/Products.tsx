"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { inStock, photoUrl, productPath, rupees } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";
import { copy } from "./Orders";

export function Products({ products, done, onEdit, onAdd }: { products: Product[]; done: (t: string) => Promise<void>; onEdit: (p: Product) => void; onAdd: () => void }) {
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const toggle = async (p: Product) => {
    const { error } = await getSupabase().from("store_products").update({ hidden: !p.hidden }).eq("id", p.id);
    setErr(error?.message ?? "");
    if (!error) await done(p.hidden ? "Back in the store" : "Hidden from the store");
  };
  const list = products.filter((p) => `${p.code} ${p.name} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  if (!products.length) return <div className="stack"><p>No products yet.</p><button className="btn" onClick={onAdd}>Add your first product</button></div>;
  return (
    <div>
      <input aria-label="Find a product" placeholder="Find by name, code or category" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p className="err" role="alert">{err}</p>}
      {list.map((p) => (
        <div className={p.hidden ? "item off" : "item"} key={p.id}>
          <img src={photoUrl(p.photos[0], true)} alt="" width={56} height={70} loading="lazy" />
          <div><b>{p.name}</b> <span className="soft">{p.code}{p.hidden && ", hidden"}</span><br />{rupees(p.price)} <span className={inStock(p) <= 5 ? "low" : "soft"}>{inStock(p)} in stock</span><br /><span className="soft">{p.stock.map((s) => `${s.size}: ${s.qty}`).join(", ")}</span></div>
          <div className="act"><button className="btn dark" aria-label={`Edit ${p.name}`} onClick={() => onEdit(p)}>Edit</button><button className="btn line" onClick={() => copy(location.origin + productPath(p.code), "Link copied")}>Copy link</button><button className="more" onClick={() => toggle(p)}>{p.hidden ? "Show in store" : "Hide"}</button></div>
        </div>))}
      {!list.length && <p style={{ padding: "18px 0" }}>No products match.</p>}
    </div>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Grid, Price } from "@/components/ProductCard";
import { toast } from "@/components/Toast";
import { bagLines, inStock, photoUrl, qtyOf, rupees } from "@/lib/shop";
import { sendOrder } from "@/lib/send-order";
import { addToBag, useStore } from "@/lib/store";

export function ProductView() {
  const code = (useSearchParams().get("c") ?? "").toUpperCase();
  const { cat: { products, settings: s }, ready } = useStore();
  const p = products.find((x) => x.code.toUpperCase() === code);
  const [picked, setPicked] = useState("");
  useEffect(() => setPicked(""), [code]);
  useEffect(() => { if (p) document.title = `${p.name}, Outfitsing`; }, [p]);

  if (!p) return ready ? (
    <section className="wrap tall stack"><h1>This product is no longer here</h1><p className="soft">It may have sold out. Have a look at what is in now.</p><Link className="btn" href="/shop">See all products</Link></section>
  ) : <div className="load">Loading…</div>;

  const size = qtyOf(p, picked) ? picked : p.stock.length === 1 && p.stock[0].qty ? p.stock[0].size : "";
  const left = qtyOf(p, size), none = !inStock(p);
  const need = () => { if (!size) toast("Choose a size first"); return !!size; };
  const similar = [...products.filter((o) => o.category !== p.category), ...products.filter((o) => o.category === p.category)].filter((o) => o.code !== p.code && inStock(o)).slice(0, 4);
  return (
    <>
      <div className="wrap pdp">
        <div className="shots" tabIndex={p.photos.length > 1 ? 0 : undefined} aria-label="Photos">
          {(p.photos.length ? p.photos : [""]).map((x, i) => <img key={x} src={photoUrl(x)} alt={i ? `${p.name}, photo ${i + 1}` : p.name} loading={i ? "lazy" : "eager"} width={896} height={1120} />)}
        </div>
        <div className="info" style={{ paddingTop: 8 }}>
          <div className="actrow" style={{ justifyContent: "space-between" }}>
            <Link className="more" href={`/shop?cat=${encodeURIComponent(p.category)}`}>{p.category}</Link>
            {p.photos.length > 1 && <span className="soft" style={{ padding: "10px 0" }}>{p.photos.length} photos</span>}
          </div>
          <h1 style={{ fontSize: "clamp(29px,4vw,40px)" }}>{p.name}</h1>
          <div style={{ fontSize: 21 }}><Price p={p} /></div>
          {p.description && <p style={{ whiteSpace: "pre-line" }}>{p.description}</p>}
          <span className="soft">Product code {p.code}</span>
          <div role="group" aria-label="Size"><b>Size</b>
            <div className="sizes" style={{ marginTop: 8 }}>{p.stock.map((x) => <button key={x.size} disabled={!x.qty} aria-pressed={x.size === size} className={x.size === size ? "on" : ""} onClick={() => setPicked(x.size)}>{x.size}</button>)}</div>
            {size && left <= 3 && <p className="low" style={{ marginTop: 8 }}>Only {left} left</p>}
          </div>
          <div className="stick">
            {none ? <button className="btn" disabled style={{ gridColumn: "1/-1" }}>Sold out</button> : <>
              <button className="btn line" onClick={() => { if (need()) toast(addToBag(p.code, size, left) ? "Added to your bag" : "That is all we have in this size"); }}>Add to bag</button>
              <button className="btn wa" onClick={() => { if (need()) sendOrder(bagLines([{ code: p.code, size, qty: 1 }], products), s); }}>Order on WhatsApp</button>
            </>}
          </div>
          <div className="list">
            {p.care && <details open><summary>Fabric and care</summary><p>{p.care}</p></details>}
            <details><summary>Delivery and returns</summary><p>{s.free_over ? `Delivery is ${rupees(s.delivery_fee)}, or free over ${rupees(s.free_over)}.` : "Delivery is free."} {s.returns}</p></details>
            <details><summary>How ordering works</summary><p>Tap Order on WhatsApp. Your message is already written with the code, size and price. We confirm stock, then you pay by UPI.</p></details>
          </div>
        </div>
      </div>
      {similar.length > 0 && <section className="wrap" style={{ paddingTop: 20 }}><div className="head"><h2>More to look at</h2></div><Grid list={similar} /></section>}
    </>
  );
}

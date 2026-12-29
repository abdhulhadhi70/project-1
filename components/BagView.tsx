"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { bagLines, photoUrl, productPath, qtyOf, rupees, totals } from "@/lib/shop";
import { sendOrder } from "@/lib/send-order";
import { setBag, useStore } from "@/lib/store";
import { toast } from "@/components/Toast";

export function BagView() {
  const { cat: { products, settings: s }, bag, ready } = useStore();
  if (!ready) return <div className="load">Loading…</div>;
  const lines = bagLines(bag, products), t = totals(lines, s), more = s.free_over - t.items;
  const change = (i: number, d: number) => {
    const l = lines[i];
    if (d > 0 && l.qty >= Math.min(qtyOf(l.product, l.size), 10)) return toast("That is all we have in this size");
    setBag(lines.map(({ code, size, qty }, n) => ({ code, size, qty: n === i ? qty + d : qty })).filter((x) => x.qty > 0));
  };
  if (!lines.length) return <section className="wrap tall stack"><h1>Your bag is empty</h1><p className="soft">{bag.length ? "What you added has sold out." : "Add something you like and it will wait here."}</p><Link className="btn" href="/shop">Browse products</Link></section>;
  return (
    <section className="wrap tall">
      <h1>Your bag</h1>
      {lines.reduce((a, l) => a + l.qty, 0) < bag.reduce((a, l) => a + l.qty, 0) && <p className="low" style={{ marginTop: 10 }}>Some items sold out, so we updated your bag.</p>}
      <div className="split" style={{ marginTop: 18 }}>
        <div>{lines.map((l, i) => (
          <div className="row" key={l.code + l.size}>
            <Link href={productPath(l.code)}><img src={photoUrl(l.product.photos[0], true)} alt="" width={84} height={105} /></Link>
            <div><h3><Link href={productPath(l.code)}>{l.product.name}</Link></h3><span className="soft">Size {l.size}</span><br />
              <span className="qty"><button onClick={() => change(i, -1)} aria-label={`One fewer ${l.product.name}`}>−</button><b>{l.qty}</b><button onClick={() => change(i, 1)} aria-label={`One more ${l.product.name}`}>+</button></span></div>
            <b>{rupees(l.amount)}</b>
          </div>))}
        </div>
        <div className="box">
          <h3>Summary</h3>
          {s.free_over > 0 && <><span>{more > 0 ? `Add ${rupees(more)} more for free delivery` : "You have free delivery"}</span><div className="prog"><i style={{ width: `${Math.min(100, (t.items / s.free_over) * 100)}%` }} /></div></>}
          <div className="sum"><span>Items</span><span>{rupees(t.items)}</span></div>
          <div className="sum"><span>Delivery</span><span>{t.delivery ? rupees(t.delivery) : "Free"}</span></div>
          <div className="sum t"><span>Total</span><span>{rupees(t.total)}</span></div>
          <button className="btn full wa" onClick={() => sendOrder(lines, s)}>Order on WhatsApp</button>
          <span className="soft">Opens a private chat with this list already written. You pay by UPI once we confirm stock.</span>
          <Link className="more" href="/shop">Keep shopping</Link>
        </div>
      </div>
    </section>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Grid } from "@/components/ProductCard";
import { categories, inStock, photoUrl, rupees } from "@/lib/shop";
import { useStore } from "@/lib/store";

export default function Home() {
  const { products, settings: s } = useStore().cat;
  const types = categories(products).slice(0, 4);
  const newest = products.slice(0, 4), sale = products.filter((p) => p.was_price && inStock(p)).slice(0, 4);
  return (
    <>
      <div className="hero"><div className="wrap">
        <img src={photoUrl(s.hero_photo)} alt="" fetchPriority="high" width={896} height={1120} />
        <div className="words"><h1>{s.headline}</h1><p>{s.intro}</p><Link className="btn" href="/shop">Shop the collection</Link></div>
      </div></div>
      <div className="facts"><div className="wrap">
        <div><b>Free delivery</b>{s.free_over ? `over ${rupees(s.free_over)}` : "on every order"}</div>
        <div><b>Order on WhatsApp</b>no account needed</div>
        <div><b>Pay by UPI</b>after we confirm stock</div>
      </div></div>
      {types.length > 1 && (
        <section className="wrap"><div className="head"><h2>Shop by type</h2></div>
          <div className="cats">{types.map((c) => (
            <Link key={c} href={`/shop?cat=${encodeURIComponent(c)}`}><img src={photoUrl(products.find((p) => p.category === c && p.photos.length)?.photos[0], true)} alt="" loading="lazy" width={480} height={480} /><span>{c}</span></Link>
          ))}</div>
        </section>
      )}
      {newest.length > 0 && <section className="wrap" style={{ paddingTop: types.length > 1 ? 0 : undefined }}><div className="head"><h2>Just in</h2><Link className="more" href="/shop">See everything</Link></div><Grid list={newest} /></section>}
      {sale.length > 0 && <section className="wrap" style={{ paddingTop: 0 }}><div className="head"><h2>On sale</h2><Link className="more" href="/shop?cat=Sale">See all offers</Link></div><Grid list={sale} /></section>}
      {!products.length && <section className="wrap"><h2>New stock is on its way</h2><p className="soft">Check back soon, or message us to hear first.</p></section>}
    </>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element -- static site, photos are already resized */
import Link from "next/link";
import { discount, inStock, isNew, photoUrl, productPath, rupees } from "@/lib/shop";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

export function Price({ p }: { p: Pick<Product, "price" | "was_price"> }) {
  return <div className="price">{rupees(p.price)}{p.was_price ? <s aria-label={`was ${rupees(p.was_price)}`}>{rupees(p.was_price)}</s> : null}</div>;
}

export function ProductCard({ p }: { p: Product }) {
  const { ready } = useStore();
  const sizes = p.stock.filter((s) => s.qty > 0).map((s) => s.size);
  return (
    <Link className="card" href={productPath(p.code)}>
      <span className="ph">
        <img src={photoUrl(p.photos[0], true)} alt={p.name} loading="lazy" width={480} height={600} />
        {!inStock(p) ? <span className="tag">Sold out</span> : p.was_price ? <span className="tag sale">{discount(p)}% off</span> : ready && isNew(p) ? <span className="tag">New</span> : null}
      </span>
      <h3>{p.name}</h3>
      <Price p={p} />
      <div className="sz">{sizes.map((s) => <span key={s} style={{ marginRight: 9 }}>{s}</span>)}</div>
    </Link>
  );
}
export const Grid = ({ list }: { list: Product[] }) => <div className="grid">{list.map((p) => <ProductCard key={p.code} p={p} />)}</div>;

import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductView } from "@/components/ProductView";

export const metadata: Metadata = { title: "Product" };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><ProductView /></Suspense>;
}

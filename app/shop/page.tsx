import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopView } from "@/components/ShopView";

export const metadata: Metadata = { title: "All products" };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><ShopView /></Suspense>;
}

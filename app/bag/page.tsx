import type { Metadata } from "next";
import { Suspense } from "react";
import { BagView } from "@/components/BagView";

export const metadata: Metadata = { title: "Your bag" };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><BagView /></Suspense>;
}

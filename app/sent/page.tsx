import type { Metadata } from "next";
import { Suspense } from "react";
import { SentView } from "@/components/SentView";

export const metadata: Metadata = { title: "Order sent", robots: { index: false } };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><SentView /></Suspense>;
}

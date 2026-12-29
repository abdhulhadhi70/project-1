import type { Metadata } from "next";
import { Suspense } from "react";
import { Portal } from "@/components/portal/Portal";

export const metadata: Metadata = { title: "Your portal", robots: { index: false } };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><Portal /></Suspense>;
}

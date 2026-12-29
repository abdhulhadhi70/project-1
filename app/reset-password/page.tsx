import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPassword } from "@/components/portal/ResetPassword";

export const metadata: Metadata = { title: "New password", robots: { index: false } };
export default function Page() {
  return <Suspense fallback={<div className="load">Loading…</div>}><ResetPassword /></Suspense>;
}

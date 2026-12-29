"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authMessage, getSupabase } from "@/lib/supabase";

// Reached from the emailed link, which signs the owner in for this one job.
export function ResetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<"wait" | "yes" | "no">("wait");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_e, session) => { if (session) setReady("yes"); });
    const t = setTimeout(() => setReady((r) => (r === "wait" ? "no" : r)), 4000);
    return () => { data.subscription.unsubscribe(); clearTimeout(t); };
  }, []);
  return (
    <section className="wrap tall"><div style={{ maxWidth: 420, margin: "auto" }} className="stack">
      <h1>Choose a new password</h1>
      {ready === "wait" ? <p>Checking your link…</p> : ready === "no" ? <p>This link has expired or was already used. <Link className="more" href="/portal">Ask for a new one</Link></p> : (
        <form style={{ width: "100%" }} onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const { error } = await getSupabase().auth.updateUser({ password: String(new FormData(e.currentTarget).get("password")) });
          setBusy(false);
          if (error) setErr(authMessage(error)); else router.replace("/portal");
        }}>
          {err && <p className="err" role="alert">{err}</p>}
          <label>New password, at least 8 characters<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
          <button className="btn full" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
        </form>)}
    </div></section>
  );
}

"use client";
import { useState } from "react";
import { authMessage, getSupabase } from "@/lib/supabase";

export function Login() {
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  return (
    <section className="wrap tall">
      <form style={{ maxWidth: 420, margin: "auto" }} onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget), email = String(f.get("email")).trim(), sb = getSupabase();
        setBusy(true); setMsg(null);
        const { error } = forgot
          ? await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` })
          : await sb.auth.signInWithPassword({ email, password: String(f.get("password")) });
        setBusy(false);
        if (error) setMsg({ text: authMessage(error), bad: true });
        else if (forgot) setMsg({ text: `If ${email} has an account, a reset link is on its way.`, bad: false });
      }}>
        <h1>{forgot ? "Reset your password" : "Sign in"}</h1>
        <p className="soft">{forgot ? "We will email you a link to choose a new one." : "For the store owner. Customers don't need an account."}</p>
        {msg && <p className={msg.bad ? "err" : "note"} role={msg.bad ? "alert" : "status"}>{msg.text}</p>}
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        {!forgot && <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>}
        <button className="btn full" disabled={busy}>{busy ? "One moment…" : forgot ? "Send reset link" : "Sign in"}</button>
        <button type="button" className="more" onClick={() => { setForgot(!forgot); setMsg(null); }}>{forgot ? "Back to sign in" : "Forgot your password?"}</button>
      </form>
    </section>
  );
}

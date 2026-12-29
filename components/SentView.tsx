"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SENT } from "@/lib/send-order";
import { setBag, useStore } from "@/lib/store";

export function SentView() {
  const { bag } = useStore();
  const [sent, setSent] = useState<{ ref: string; link: string } | null>(null);
  useEffect(() => { try { setSent(JSON.parse(sessionStorage.getItem(SENT) ?? "null")); } catch { /* private window */ } }, []);
  return (
    <section className="wrap tall stack">
      <h1>{sent ? "Did you press send in WhatsApp?" : "Nothing sent yet"}</h1>
      {sent ? <>
        <p>We only get your order once you send the message. Your reference is <b>{sent.ref}</b>.</p>
        <p className="soft">We will reply to confirm stock and send the UPI details.</p>
        <a className="btn wa" href={sent.link}>Open WhatsApp again</a>
        {bag.length > 0 && <button className="btn line" onClick={() => setBag([])}>I sent it, empty my bag</button>}
      </> : <p className="soft">Choose a product and tap Order on WhatsApp.</p>}
      <Link className="more" href="/shop">Keep shopping</Link>
    </section>
  );
}

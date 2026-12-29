"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { toast } from "@/components/Toast";
import { paymentMessage, photoUrl, rupees } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";
import type { Order, Status } from "@/lib/types";
import type { PortalData } from "./Portal";

const NEXT: Partial<Record<Status, { to: Status; label: string }>> = {
  enquiry: { to: "paid", label: "Mark paid" }, paid: { to: "shipped", label: "Mark shipped" }, shipped: { to: "delivered", label: "Mark delivered" },
};
const BACK: Partial<Record<Status, Status>> = { paid: "enquiry", shipped: "paid", delivered: "shipped", cancelled: "enquiry" };
const NAME: Record<Status, string> = { enquiry: "Enquiry", paid: "Paid", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export async function copy(text: string, ok: string) {
  try { await navigator.clipboard.writeText(text); toast(ok); } catch { window.prompt("Copy this:", text); }
}

export function Orders({ data, done }: { data: PortalData; done: (t: string) => Promise<void> }) {
  const [show, setShow] = useState<Status | "">("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState({ id: "", text: "" });
  const move = async (o: Order, to: Status, text: string) => {
    setBusy(o.id); setErr({ id: "", text: "" });
    const { error } = await getSupabase().rpc("store_set_status", { p_id: o.id, p_status: to });
    if (error) setErr({ id: o.id, text: error.message }); else await done(text);
    setBusy("");
  };
  const note = async (o: Order, v: string) => {
    if (v === o.note) return;
    const { error } = await getSupabase().from("store_orders").update({ note: v }).eq("id", o.id);
    if (error) setErr({ id: o.id, text: "The note wasn't saved. " + error.message }); else await done("Note saved");
  };
  const list = data.orders.filter((o) => (!show || o.status === show) && `${o.ref} ${o.note}`.toLowerCase().includes(q.trim().toLowerCase()));
  if (!data.orders.length) return <p className="note">No orders yet. When a customer taps Order on WhatsApp, it is saved here with the same reference as in their message.</p>;
  return (
    <div>
      <div className="two"><input aria-label="Find an order" placeholder="Find by ref or note" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value as Status | "")}><option value="">All orders</option>{Object.entries(NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      {list.map((o) => {
        const n = NEXT[o.status], b = BACK[o.status], off = busy === o.id;
        return (
          <div className="item" key={o.id} style={{ gridTemplateColumns: "56px 1fr" }}>
            <img src={photoUrl(o.items[0]?.photo, true)} alt="" width={56} height={70} />
            <div><b>{o.ref}</b> <span className={`st ${o.status}`}>{NAME[o.status]}</span><br /><span className="soft">{when(o.created_at)}</span><br />
              {o.items.map((i) => <div key={i.code + i.size}>{i.qty} × {i.name}, size {i.size} <span className="soft">{i.code}</span></div>)}<b>{rupees(o.total)}</b></div>
            <div className="act" style={{ gridColumn: "1/-1" }}>
              {n && <button className="btn dark" disabled={off} onClick={() => move(o, n.to, n.to === "paid" ? "Marked paid, stock reduced" : `Marked ${n.to}`)}>{n.label}</button>}
              {o.status === "enquiry" && <><button className="btn line" onClick={() => copy(paymentMessage(o, data.upi), "Copied. Paste it in WhatsApp")}>Copy payment message</button><button className="more" disabled={off} onClick={() => move(o, "cancelled", "Order cancelled")}>Cancel</button></>}
              {b && <button className="more" disabled={off} onClick={() => move(o, b, `Back to ${NAME[b].toLowerCase()}`)}>Undo</button>}
              <input aria-label={`Note for ${o.ref}`} placeholder="Note: customer name, courier number" defaultValue={o.note} maxLength={500} onBlur={(e) => note(o, e.target.value.trim())} style={{ flex: "1 1 220px" }} />
              {err.id === o.id && <p className="err" role="alert" style={{ flexBasis: "100%" }}>{err.text}</p>}
            </div>
          </div>);
      })}
      {!list.length && <p style={{ padding: "18px 0" }}>No orders match.</p>}
    </div>
  );
}

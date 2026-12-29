"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/Toast";
import { PRODUCT_COLUMNS, SETTINGS_COLUMNS, inStock, rupees } from "@/lib/shop";
import { authMessage, getSupabase } from "@/lib/supabase";
import type { Order, Product, Settings } from "@/lib/types";
import { Login } from "./Login";
import { Orders } from "./Orders";
import { ProductForm } from "./ProductForm";
import { Products } from "./Products";
import { SettingsForm } from "./SettingsForm";

export type PortalData = { products: Product[]; orders: Order[]; settings: Settings; upi: string };
type Who = "loading" | "out" | "stranger" | "owner" | "offline";
const TABS = ["Orders", "Products", "Add product", "Settings"] as const;
export type Tab = (typeof TABS)[number];

export function Portal() {
  const [who, setWho] = useState<Who>("loading");
  const [data, setData] = useState<PortalData | null>(null);
  const [tab, setTab] = useState<Tab>("Orders");
  const [editing, setEditing] = useState<Product | null>(null);
  const [failed, setFailed] = useState("");

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [p, o, s, u] = await Promise.all([
      sb.from("store_products").select(PRODUCT_COLUMNS).order("created_at", { ascending: false }),
      sb.from("store_orders").select("*").order("created_at", { ascending: false }).limit(300),
      sb.from("store_settings").select(SETTINGS_COLUMNS).single(),
      sb.rpc("store_upi"),
    ]);
    const err = p.error ?? o.error ?? s.error ?? u.error;
    if (err) return setFailed(authMessage(err));
    setFailed("");
    setData({ products: p.data as Product[], orders: o.data as Order[], settings: s.data as unknown as Settings, upi: (u.data as string | null) ?? "" });
  }, []);

  useEffect(() => {
    const sb = getSupabase();
    let on = true;
    const check = async (signedIn: boolean) => {
      if (!signedIn) { setData(null); return setWho("out"); }
      const { data: ok, error } = await sb.rpc("store_is_owner");
      if (!on) return;
      if (error) { setFailed(/store_is_owner/.test(error.message) ? "The database is awake, but the store's tables are not set up yet. Run the setup SQL once." : authMessage(error)); return setWho("offline"); }
      setWho(ok ? "owner" : "stranger");
      if (ok) void load();
    };
    // Supabase asks that its own calls are not made inside this callback.
    const { data: sub } = sb.auth.onAuthStateChange((e, session) => { if (e !== "TOKEN_REFRESHED") setTimeout(() => void check(!!session), 0); });
    return () => { on = false; sub.subscription.unsubscribe(); };
  }, [load]);

  // New WhatsApp enquiries show up when the owner comes back to this page.
  useEffect(() => {
    if (who !== "owner") return;
    const f = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [who, load]);

  const signOut = () => void getSupabase().auth.signOut();
  if (who === "loading") return <div className="load">Loading…</div>;
  if (who === "out") return <Login />;
  if (who === "stranger") return <section className="wrap tall stack"><h1>This account can&apos;t manage the store</h1><p className="soft">Sign in with the owner&apos;s email.</p><button className="btn" onClick={signOut}>Sign out</button></section>;
  if (who === "offline" || (failed && !data)) return <section className="wrap tall stack"><h1>Can&apos;t open the portal</h1><p>{failed}</p><button className="btn" onClick={() => location.reload()}>Try again</button><button className="more" onClick={signOut}>Sign out</button></section>;
  if (!data) return <div className="load">Loading your shop…</div>;

  const { products, orders, settings } = data;
  const paid = orders.filter((o) => ["paid", "shipped", "delivered"].includes(o.status));
  const go = (t: Tab) => { setEditing(null); setTab(t); };
  const done = async (text: string) => { await load(); toast(text); };
  return (
    <div className="wrap seller tall">
      <div className="head" style={{ margin: 0 }}><h1>Your shop</h1><button className="more" onClick={signOut}>Sign out</button></div>
      {failed && <p className="err" role="alert">{failed}</p>}
      {!settings.whatsapp && <p className="note"><b>Add your WhatsApp number.</b> Until then, customers have to choose who to send their order to. <button className="more" onClick={() => go("Settings")}>Open settings</button></p>}
      <div className="stats">
        <div className="hot"><b>{orders.filter((o) => o.status === "enquiry").length}</b><span>enquiries to answer</span></div>
        <div><b>{rupees(paid.reduce((a, o) => a + o.total, 0))}</b><span className="soft">paid sales{orders.length === 300 ? ", last 300 orders" : ""}</span></div>
        <div><b>{products.filter((p) => !p.hidden).length}</b><span className="soft">products live</span></div>
        <div><b>{products.filter((p) => !p.hidden && inStock(p) <= 5).length}</b><span className="soft">running low</span></div>
      </div>
      <div className="chips">{TABS.map((t) => <button key={t} className={t === tab ? "chip on" : "chip"} aria-pressed={t === tab} onClick={() => go(t)}>{t}</button>)}</div>
      {editing || tab === "Add product"
        ? <ProductForm key={editing?.id ?? "new"} product={editing} products={products} onCancel={() => go("Products")} onSaved={async (t) => { await done(t); go("Products"); }} />
        : tab === "Orders" ? <Orders data={data} done={done} />
        : tab === "Products" ? <Products products={products} done={done} onEdit={(p) => { setEditing(p); scrollTo(0, 0); }} onAdd={() => go("Add product")} />
        : <SettingsForm data={data} done={done} />}
    </div>
  );
}

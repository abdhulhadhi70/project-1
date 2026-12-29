"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { cleanPhone, photoUrl, shopifyCsv } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";
import { removePhotos, uploadPhoto } from "@/lib/upload";
import type { PortalData } from "./Portal";

export function SettingsForm({ data, done }: { data: PortalData; done: (t: string) => Promise<void> }) {
  const s = data.settings;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const save = async (f: FormData) => {
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const whatsapp = cleanPhone(text("whatsapp"));
    if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) return setErr("Check the WhatsApp number. It should have 10 digits, or start with a country code.");
    const instagram = text("instagram").replace(/^.*instagram\.com\//, "").replace(/^@/, "").replace(/[/?].*$/, "");
    if (!/^[A-Za-z0-9._]{0,30}$/.test(instagram)) return setErr("Check the Instagram name.");
    setBusy(true); setErr("");
    try {
      const file = f.get("hero") as File | null;
      const hero_photo = file?.size ? await uploadPhoto(file) : s.hero_photo;
      const { data: row, error } = await getSupabase().from("store_settings").update({
        whatsapp, instagram, upi_id: text("upi"), headline: text("headline"), intro: text("intro"), hero_photo,
        free_over: Number(text("free_over") || 0), delivery_fee: Number(text("delivery_fee") || 0), returns: text("returns"), test_mode: f.get("test_mode") === "on",
      }).eq("id", true).select("whatsapp").single();
      if (error || !row) throw new Error(error?.message ?? "Nothing was saved.");
      if (hero_photo !== s.hero_photo) await removePhotos([s.hero_photo]).catch(() => {});
      await done("Settings saved");
    } catch (e) { setErr(e instanceof Error ? e.message : "It wasn't saved. Try again."); }
    setBusy(false);
  };
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([shopifyCsv(data.products, location.origin)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "outfitsing-shopify.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <form style={{ maxWidth: 620 }} onSubmit={(e) => { e.preventDefault(); void save(new FormData(e.currentTarget)); }}>
      <h2>Settings</h2>
      <label>WhatsApp number for orders<input name="whatsapp" type="tel" defaultValue={s.whatsapp && "+" + s.whatsapp} placeholder="98765 43210" /></label>
      <label>UPI ID<input name="upi" defaultValue={data.upi} maxLength={80} placeholder="name@bank" autoCapitalize="none" /></label>
      <span className="soft">Customers can&apos;t see this on the website. It goes into the payment message you copy.</span>
      <label>Instagram name<input name="instagram" defaultValue={s.instagram} placeholder="outfitsing" autoCapitalize="none" /></label>
      <div className="two"><label>Delivery charge (₹)<input name="delivery_fee" type="number" min={0} max={100000} defaultValue={s.delivery_fee} /></label><label>Free delivery over (₹)<input name="free_over" type="number" min={0} max={1000000} defaultValue={s.free_over} /></label></div>
      <label>Returns, shown to customers<textarea name="returns" maxLength={500} defaultValue={s.returns} /></label>
      <h3>Front page</h3>
      <label>Headline<input name="headline" required maxLength={120} defaultValue={s.headline} /></label>
      <label>Line below it<input name="intro" maxLength={240} defaultValue={s.intro} /></label>
      <div style={{ width: 110 }}><img src={photoUrl(s.hero_photo, true)} alt="Front page photo now" /></div>
      <label>Change front page photo<input name="hero" type="file" accept="image/*" style={{ paddingTop: 10 }} /></label>
      <label className="check"><input name="test_mode" type="checkbox" defaultChecked={s.test_mode} />Show the &quot;Test store&quot; strip. Untick it when your own products are in.</label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy} style={{ justifySelf: "start" }}>{busy ? "Saving…" : "Save settings"}</button>
      <h3>Moving to Shopify</h3>
      <p className="soft">Download every product, size, price, quantity and photo link as one file. In Shopify, open Products, then Import.</p>
      <button type="button" className="btn line" style={{ justifySelf: "start" }} onClick={exportCsv}>Download Shopify file</button>
    </form>
  );
}

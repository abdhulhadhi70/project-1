"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { categories, photoUrl } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";
import { removePhotos, uploadPhoto } from "@/lib/upload";

type Photo = { key: string; path?: string; file?: File; url: string };
type Row = { key: number; size: string; qty: string };
let n = 0;
const rowsFrom = (s: { size: string; qty: number | string }[]): Row[] => s.map((x) => ({ key: n++, size: x.size, qty: String(x.qty) }));
const usual = (cat: string) => (/watch|wallet|belt|cap|perfume|bag/i.test(cat) ? ["One size"] : /trouser|jean|pant|chino|short(?!s? sleeve)/i.test(cat) ? ["30", "32", "34", "36"] : ["S", "M", "L", "XL"]);

export function ProductForm({ product: p, products, onSaved, onCancel }: { product: Product | null; products: Product[]; onSaved: (t: string) => Promise<void>; onCancel: () => void }) {
  const [photos, setPhotos] = useState<Photo[]>(() => (p?.photos ?? []).map((path) => ({ key: path, path, url: photoUrl(path, true) })));
  const [rows, setRows] = useState<Row[]>(() => rowsFrom(p?.stock ?? usual("").map((size) => ({ size, qty: "" }))));
  const [touched, setTouched] = useState(!!p);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [sure, setSure] = useState(false);
  useEffect(() => { if (err) document.getElementById("form-error")?.scrollIntoView({ block: "center" }); }, [err]);
  const setRow = (k: number, patch: Partial<Row>) => { setTouched(true); setRows((r) => r.map((x) => (x.key === k ? { ...x, ...patch } : x))); };

  const save = async (f: FormData) => {
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const price = Number(text("price")), was = Number(text("was")) || null;
    const stock = rows.map((r) => ({ size: r.size.trim(), qty: Number(r.qty || 0) })).filter((r) => r.size);
    if (!stock.length) return setErr("Add at least one size.");
    if (new Set(stock.map((s) => s.size.toLowerCase())).size < stock.length) return setErr("Two sizes have the same name.");
    if (was && was <= price) return setErr("The old price must be higher than the price now. Leave it empty if there is no offer.");
    setErr("");
    const added: string[] = [];
    try {
      const paths: string[] = [];
      for (const [i, x] of photos.entries()) {
        if (x.file) { setBusy(`Uploading photo ${i + 1} of ${photos.length}…`); const u = await uploadPhoto(x.file); added.push(u); paths.push(u); } else paths.push(x.path!);
      }
      setBusy("Saving…");
      const v = { name: text("name"), category: text("category"), price, was_price: was, description: text("description"), care: text("care"), stock, photos: paths };
      const t = getSupabase().from("store_products");
      const { error } = p ? await t.update(v).eq("id", p.id).select("id").single() : await t.insert(v).select("id").single();
      if (error) throw new Error(error.message);
      if (p) await removePhotos(p.photos.filter((x) => !paths.includes(x))).catch(() => {});
      await onSaved(p ? "Changes saved" : "Product is in the store");
    } catch (e) {
      if (added.length) await removePhotos(added).catch(() => {});
      setErr(e instanceof Error ? e.message : "It wasn't saved. Try again.");
      setBusy("");
    }
  };
  const remove = async () => {
    setBusy("Deleting…");
    const { error } = await getSupabase().from("store_products").delete().eq("id", p!.id);
    if (error) { setErr(error.message); return setBusy(""); }
    await removePhotos(p!.photos).catch(() => {});
    await onSaved("Product deleted");
  };

  return (
    <form style={{ maxWidth: 620 }} onSubmit={(e) => { e.preventDefault(); void save(new FormData(e.currentTarget)); }}>
      <h2>{p ? `Edit ${p.name}` : "Add a product"}</h2>
      {err && <p className="err" role="alert" id="form-error">{err}</p>}
      <fieldset><legend>Photos, up to 6. The first one is the cover.</legend>
        {photos.length > 0 && <div className="thumbs" style={{ marginBottom: 10 }}>{photos.map((x, i) => (
          <figure key={x.key}><img src={x.url} alt={`Photo ${i + 1}`} />
            {i > 0 && <button type="button" onClick={() => setPhotos([x, ...photos.filter((y) => y !== x)])}>Cover</button>}
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter((y) => y !== x))}>Remove</button></figure>))}</div>}
        {photos.length < 6 && <input type="file" accept="image/*" multiple aria-label="Add photos" style={{ paddingTop: 10 }} onChange={(e) => {
          const files = [...(e.target.files ?? [])].map((file) => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) }));
          setPhotos((x) => [...x, ...files].slice(0, 6));
          e.target.value = "";
        }} />}
      </fieldset>
      <label>Name<input name="name" required maxLength={120} defaultValue={p?.name} placeholder="White cotton shirt" /></label>
      <label>Category<input name="category" required maxLength={40} list="cats" defaultValue={p?.category} placeholder="Shirts" autoComplete="off" onChange={(e) => { if (!touched) setRows(rowsFrom(usual(e.target.value).map((size) => ({ size, qty: "" })))); }} />
        <datalist id="cats">{categories(products).map((c) => <option key={c} value={c} />)}</datalist></label>
      <span className="soft">Pick one, or type a new category and it appears in the store by itself.</span>
      <div className="two"><label>Price (₹)<input name="price" type="number" inputMode="numeric" required min={1} max={1000000} defaultValue={p?.price} /></label>
        <label>Old price (₹), optional<input name="was" type="number" inputMode="numeric" min={1} max={1000000} defaultValue={p?.was_price ?? ""} /></label></div>
      <fieldset><legend>Sizes and quantity</legend>
        {rows.map((r) => <div className="szrow" key={r.key}><input aria-label="Size" placeholder="Size" maxLength={20} value={r.size} onChange={(e) => setRow(r.key, { size: e.target.value })} />
          <input aria-label={`Quantity in ${r.size || "this size"}`} placeholder="Quantity" type="number" inputMode="numeric" min={0} max={99999} step={1} value={r.qty} onChange={(e) => setRow(r.key, { qty: e.target.value })} />
          <button type="button" aria-label={`Remove size ${r.size}`} onClick={() => { setTouched(true); setRows(rows.filter((x) => x !== r)); }}>×</button></div>)}
        {rows.length < 20 && <button type="button" className="more" onClick={() => { setTouched(true); setRows([...rows, ...rowsFrom([{ size: "", qty: "" }])]); }}>Add a size</button>}
      </fieldset>
      <label>Description<textarea name="description" maxLength={2000} defaultValue={p?.description} /></label>
      <label>Fabric and care<input name="care" maxLength={500} defaultValue={p?.care} placeholder="100% cotton. Machine wash cold." /></label>
      <div className="actrow"><button className="btn" disabled={!!busy}>{busy || (p ? "Save changes" : "Put in the store")}</button><button type="button" className="btn line" disabled={!!busy} onClick={onCancel}>Back</button></div>
      {p && (sure ? <div className="note stack"><p>Delete {p.name} and its photos for good? Past orders keep its name.</p><div className="actrow"><button type="button" className="btn" disabled={!!busy} onClick={remove}>Delete it</button><button type="button" className="btn line" onClick={() => setSure(false)}>Keep it</button></div></div>
        : <button type="button" className="more" style={{ justifySelf: "start" }} onClick={() => setSure(true)}>Delete this product</button>)}
    </form>
  );
}

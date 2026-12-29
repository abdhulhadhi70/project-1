// The store's rules, with no browser or database in sight, so they can be tested.
import type { BagLine, Catalogue, Order, Product, Settings } from "./types";

export const PRODUCT_COLUMNS = "id, code, name, category, price, was_price, description, care, stock, photos, hidden, created_at";
export const SETTINGS_COLUMNS = "headline, intro, hero_photo, whatsapp, instagram, free_over, delivery_fee, returns, test_mode";

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
export const inStock = (p: Product) => p.stock.reduce((a, s) => a + s.qty, 0);
export const qtyOf = (p: Product, size: string) => p.stock.find((s) => s.size === size)?.qty ?? 0;
export const isNew = (p: Product, now = Date.now()) => now - Date.parse(p.created_at) < 30 * 864e5;
export const discount = (p: Product) => (p.was_price ? Math.round(100 - (p.price / p.was_price) * 100) : 0);
export const categories = (ps: Product[]) => [...new Set(ps.map((p) => p.category))];
export const productPath = (code: string) => `/product?c=${encodeURIComponent(code)}`;

/** Photos are stored as "name.webp" with a small "name-s.webp" beside them. */
export function photoUrl(path: string | undefined, small = false): string {
  const p = path || "/img/blank.svg";
  const sized = small ? p.replace(/(\.(?:webp|jpg|png))$/, "-s$1") : p;
  return p.startsWith("/") ? sized : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/store/${sized}`;
}

export type Filters = { cat: string; size: string; q: string; sort: string };
export function filterProducts(ps: Product[], f: Filters): Product[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const r = ps.filter((p) => {
    const text = `${p.code} ${p.name} ${p.category} ${p.description}`.toLowerCase();
    return (!f.cat || (f.cat === "Sale" ? !!p.was_price : p.category === f.cat))
      && (!f.size || qtyOf(p, f.size) > 0) && words.every((w) => text.includes(w));
  });
  if (f.sort === "low") r.sort((a, b) => a.price - b.price);
  if (f.sort === "high") r.sort((a, b) => b.price - a.price);
  return r;
}

export type Line = BagLine & { product: Product; amount: number };
/** Matches the bag to today's products: drops what's gone, lowers what's short. */
export function bagLines(bag: BagLine[], ps: Product[]): Line[] {
  return bag.flatMap((l) => {
    const product = ps.find((p) => p.code === l.code);
    const qty = product ? Math.min(l.qty, qtyOf(product, l.size), 10) : 0;
    return product && qty > 0 ? [{ ...l, qty, product, amount: product.price * qty }] : [];
  });
}
export function totals(lines: Line[], s: Settings) {
  const items = lines.reduce((a, l) => a + l.amount, 0);
  const delivery = !lines.length || items >= s.free_over ? 0 : s.delivery_fee;
  return { items, delivery, total: items + delivery };
}

/** Five characters with no look-alikes, so it can be read out loud. */
export function newRef(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return [...random(5)].map((b) => abc[b % abc.length]).join("");
}

export function orderMessage(ref: string, lines: Line[], s: Settings, origin: string): string {
  const t = totals(lines, s);
  return [
    `Hi Outfitsing, I want to order (ref ${ref}):`,
    ...lines.map((l) => `${l.product.code} ${l.product.name}\nSize ${l.size}, qty ${l.qty}, ${rupees(l.amount)}\n${origin}${productPath(l.code)}`),
    `${t.delivery ? `Delivery ${rupees(t.delivery)}\n` : ""}Total ${rupees(t.total)}. Is this available?`,
  ].join("\n\n");
}
export function whatsappLink(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function paymentMessage(o: Order, upi: string): string {
  return `Good news, your order ${o.ref} is available.\n\n${o.items.map((i) => `${i.name}, size ${i.size}, qty ${i.qty}`).join("\n")}\n\nTotal ${rupees(o.total)}\nPlease pay by UPI to: ${upi || "(add your UPI ID in Settings)"}\n\nThen send the payment screenshot with your full address and PIN code.`;
}

/** Typed phone number to what WhatsApp needs: digits only, with 91 for India. */
export function cleanPhone(v: string): string {
  const d = v.replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? "91" + d : d;
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** A product file for Shopify: Products > Import. One row for each size. */
export function shopifyCsv(ps: Product[], origin: string): string {
  const head = ["Handle", "Title", "Body (HTML)", "Vendor", "Type", "Published", "Option1 Name", "Option1 Value", "Variant SKU",
    "Variant Inventory Tracker", "Variant Inventory Qty", "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price",
    "Variant Compare At Price", "Variant Requires Shipping", "Variant Taxable", "Image Src", "Image Position", "Status"];
  const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
  const rows = ps.flatMap((p) => {
    const handle = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${p.code.toLowerCase()}`.replace(/^-/, "");
    return Array.from({ length: Math.max(p.stock.length, p.photos.length) }, (_, i) => {
      const s = p.stock[i], photo = p.photos[i] ? photoUrl(p.photos[i]) : "", first = i === 0;
      return [handle, first ? p.name : "", first ? `<p>${html(p.description)}</p><p>${html(p.care)}</p>` : "", first ? "Outfitsing" : "",
        first ? p.category : "", first ? (p.hidden ? "FALSE" : "TRUE") : "", first ? "Size" : "", s?.size ?? "", s ? `${p.code}-${s.size}` : "",
        s ? "shopify" : "", s?.qty ?? "", s ? "deny" : "", s ? "manual" : "", s ? p.price : "", s ? p.was_price ?? "" : "", s ? "TRUE" : "",
        s ? "TRUE" : "", photo.startsWith("/") ? origin + photo : photo, photo ? i + 1 : "", first ? (p.hidden ? "draft" : "active") : ""];
    });
  });
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export function validCatalogue(v: unknown): v is Catalogue {
  const c = v as Catalogue | null;
  return !!c && Array.isArray(c.products) && !!c.settings && typeof c.settings.free_over === "number";
}

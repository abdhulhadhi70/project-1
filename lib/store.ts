"use client";
// Products and settings for the shop pages, and the customer's bag.
// Order of trust: the live database, then this phone's last copy, then the
// copy saved into the site when it was built. So the shop always opens, even
// if the free database is asleep.
import { useSyncExternalStore } from "react";
import saved from "@/data/snapshot.json";
import { PRODUCT_COLUMNS, SETTINGS_COLUMNS, validCatalogue } from "./shop";
import type { BagLine, Catalogue } from "./types";

type State = { cat: Catalogue; bag: BagLine[]; ready: boolean; live: boolean };
const first: State = { cat: saved as Catalogue, bag: [], ready: false, live: false };
let state = first;
const subs = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; subs.forEach((f) => f()); };

const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const CAT = "of-catalogue", BAG = "of-bag";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Plain fetch, so customers never download the database library.
async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { apikey: key!, "Content-Type": "application/json", ...init?.headers } });
  if (!r.ok) throw new Error(`Database said ${r.status}`);
  return (r.status === 204 ? null : await r.json()) as T;
}

export async function refresh(): Promise<void> {
  try {
    const cols = (c: string) => c.replace(/\s/g, "");
    const signal = AbortSignal.timeout(8000);
    const [products, settings] = await Promise.all([
      rest<Catalogue["products"]>(`store_products?select=${cols(PRODUCT_COLUMNS)}&hidden=is.false&order=created_at.desc`, { signal }),
      rest<Catalogue["settings"][]>(`store_settings?select=${cols(SETTINGS_COLUMNS)}`, { signal }),
    ]);
    const cat = { products, settings: settings[0] };
    if (!validCatalogue(cat)) throw new Error("Unexpected answer");
    write(CAT, cat);
    set({ cat, ready: true, live: true });
  } catch {
    set({ ready: true, live: false });
  }
}

let started = false;
function start() {
  if (started) return;
  started = true;
  const c = read(CAT), b = read(BAG);
  set({ ...(validCatalogue(c) ? { cat: c } : {}), bag: Array.isArray(b) ? (b as BagLine[]) : [] });
  addEventListener("storage", (e) => { if (e.key === BAG) { const v = read(BAG); set({ bag: Array.isArray(v) ? (v as BagLine[]) : [] }); } });
  void refresh();
}
const subscribe = (f: () => void) => { subs.add(f); queueMicrotask(start); return () => { subs.delete(f); }; };
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => first);

export function setBag(bag: BagLine[]) { write(BAG, bag); set({ bag }); }
export function addToBag(code: string, size: string, max: number): boolean {
  const l = state.bag.find((x) => x.code === code && x.size === size);
  if ((l?.qty ?? 0) >= Math.min(max, 10)) return false;
  setBag(l ? state.bag.map((x) => (x === l ? { ...x, qty: x.qty + 1 } : x)) : [...state.bag, { code, size, qty: 1 }]);
  return true;
}

/** Saves the enquiry for the portal. keepalive lets it finish as WhatsApp opens. */
export function saveEnquiry(ref: string, items: BagLine[]): void {
  rest("rpc/store_place_enquiry", { method: "POST", keepalive: true, body: JSON.stringify({ p_ref: ref, p_items: items }) }).catch(() => {});
}

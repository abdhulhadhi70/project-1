// Before each build, saves the live products into the site as a spare copy.
// If the database can't be reached the last copy is kept, and the build goes on.
import { readFileSync, writeFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env.production", "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const get = async (p) => {
  const r = await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`status ${r.status}`);
  return r.json();
};
try {
  const [products, settings] = await Promise.all([
    get("store_products?select=id,code,name,category,price,was_price,description,care,stock,photos,hidden,created_at&hidden=is.false&order=created_at.desc"),
    get("store_settings?select=headline,intro,hero_photo,whatsapp,instagram,free_over,delivery_fee,returns,test_mode"),
  ]);
  if (!settings[0]) throw new Error("no settings");
  writeFileSync("data/snapshot.json", JSON.stringify({ products, settings: settings[0] }, null, 1) + "\n");
  console.log(`Saved a copy of ${products.length} products.`);
} catch (e) {
  console.warn(`Kept the last saved products (${e.message}).`);
}

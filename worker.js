// The pages are plain files that Cloudflare serves by itself. This only wakes
// the database every hour, because a free Supabase project is paused after
// about a week without use.
const worker = {
  fetch: (request, env) => env.ASSETS.fetch(request),
  async scheduled(_event, env) {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/store_products?select=code,stock&limit=50`, { headers: { apikey: env.SUPABASE_KEY } });
    if (!r.ok) throw new Error(`Database check failed: ${r.status}`);
    await r.text();
  },
};
export default worker;

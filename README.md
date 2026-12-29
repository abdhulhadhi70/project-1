# Outfitsing

A menswear and watch store. Customers choose a size and order on WhatsApp; the owner runs everything from `/portal`.

## How it works
- **Store**: plain pages built by Next.js and served free by Cloudflare.
- **Products, orders, settings, photos**: Supabase. If it can't be reached, the store shows the copy in `data/snapshot.json`, refreshed on every build.
- **Orders**: "Order on WhatsApp" saves an enquiry (products only, no personal details) and opens a chat with the same reference. Marking it paid in the portal lowers the stock.

## Setting up the database (once)
1. Supabase dashboard, SQL Editor: paste all of `supabase/migrations/20261229000001_store.sql` and press Run. It is safe to run again.
2. An admin of the old site can already sign in at `/portal`. For anyone else, add them under Authentication, Users, then run
   `insert into store_owners select id from auth.users where email = 'their@email';`
3. Under Authentication, URL Configuration, allow `<site address>/reset-password`.

## Working on it
`npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db` (needs a local Postgres), `npm run build`.

| Folder | What's in it |
|---|---|
| `app/` | Pages and styles |
| `components/` | Store screens; `portal/` is the owner's side |
| `lib/shop.ts` | Prices, stock, search, messages, Shopify file |
| `lib/store.ts` | Loading products, and the bag |
| `worker.js` | Hourly check that keeps the free database awake |

The old jewellery site is in the `gold-jewellery-backup` branch.

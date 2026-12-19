# Jersey Store

Online jersey shop for a small Sri Lankan sportswear business: storefront, cart, checkout without accounts (Cash on Delivery or Bank Transfer) and an admin dashboard.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Drizzle ORM · Turso / libSQL · Cloudinary

## Run it on your computer

Needs Node.js 22 or newer.

```bash
npm install
copy .env.example .env.local    # macOS/Linux: cp .env.example .env.local
npm run db:migrate              # create the tables
npm run db:seed                 # categories and 14 sample jerseys
npm run admin:setup             # choose your admin email and password
npm run dev
```

Shop: <http://localhost:3000> · Admin: <http://localhost:3000/admin>

If `.env.local` already exists, skip the copy step. The default database is a local file, `local.db`, so no accounts are needed to try it.

## First things to do in Admin

1. **Website Settings**: shop name, logo, WhatsApp number, contact details, social links, currency label and delivery fees.
2. **Products**: delete or edit the sample jerseys and upload your own photos. Add features and specifications if you like.
3. **Banners & Promotions**: change the homepage pictures. Each banner can have a phone picture and be previewed before saving.

Also check the wording in `src/components/shop/faq.tsx` (delivery time and exchange policy) and `src/app/(shop)/privacy/page.tsx`. It is placeholder text and must match what your shop really does. The privacy page should also mention that bulk requests and reviews are stored.

## What customers send you

- **Bulk order requests** come from the "Request Bulk Order" button. They appear under Bulk Order Requests, with a counter that refreshes while Admin is open. No email or push message is sent.
- **Reviews** come from the Reviews tab on a product page and stay hidden until you approve them.
- **WhatsApp enquiries** open in WhatsApp on the customer's phone. They are not stored on the website.

## Still edited in the code

The FAQ, shipping and privacy wording, the header and footer menu entries, the league list and which jerseys hang in the homepage hero.

## Admin password

`npm run admin:setup` sets the email and first password. You can change the password under Admin Profile. If you forget it, run `npm run admin:setup` again with a different password.

## Updating an existing database

Run `npm run db:migrate` after updating the code. Back up the database first.

## Running the shop day to day

Everything is made to order, so the shop keeps no stock counts. Accept an order when you are ready to start making it, and cancel the ones you cannot fill.

Order statuses move forward only: Pending → Confirmed → Processing → Shipped → Delivered. Pending, confirmed, processing and shipped orders can be cancelled.

WhatsApp messages are opened ready-written for you or the customer to send. Nothing is sent automatically.

## Putting it online

1. **Database (Turso):** create a database, then copy its URL and a token.
2. **Images (Cloudinary):** create an account and copy the cloud name, API key and API secret. Uploads do not work in production without this.
3. **Host** (for example Vercel): add every variable from `.env.example`. Run `npm run admin:setup` locally, then copy `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` and `AUTH_SECRET` to the host. Set `NEXT_PUBLIC_SITE_URL` to your real address.
4. **Create the tables** in the Turso database, from your computer (PowerShell):

   ```powershell
   $env:TURSO_DATABASE_URL = "libsql://your-db.turso.io"
   $env:TURSO_AUTH_TOKEN = "your-token"
   npm run db:migrate
   npm run db:seed -- --no-demo    # categories only
   ```

Choose database and hosting regions close to each other and to Sri Lanka (Mumbai or Singapore). Placing an order runs one transaction with several queries, and distance makes it slow.

Use HTTPS. The admin cookie is only sent over a secure connection (browsers allow `localhost` as an exception).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | End-to-end tests on a temporary database (run `npm run build` first) |
| `npm run typecheck` / `npm run lint` | Code checks |
| `npm run db:generate` | New migration after editing `src/db/schema.ts` |
| `npm run db:studio` | Browse the database |

## Layout

```
src/
  app/(shop)/      customer pages
  app/admin/       dashboard
  app/api/         route handlers
  server/          database and business logic (server only)
  db/              schema and connection
  lib/             validation, prices, delivery, WhatsApp
  components/      shop, admin and shadcn/ui components
drizzle/           SQL migrations
scripts/           migrate, seed, admin setup, tests, artwork
```

## API

| Route | Who |
| --- | --- |
| `GET /api/products`, `GET /api/products/[id]` | Anyone |
| `POST /api/products`, `PATCH`/`DELETE /api/products/[id]` | Admin |
| `GET /api/categories` | Anyone |
| `POST /api/categories`, `PATCH`/`DELETE /api/categories/[id]` | Admin |
| `POST /api/orders`, `POST /api/cart/quote` | Anyone (orders are rate limited) |
| `GET /api/orders`, `PATCH /api/orders/[id]` | Admin |
| `GET /api/orders/[id]` | Admin by id, or the buyer by order number plus `?token=` |
| `POST /api/auth/login`, `POST /api/auth/logout` | Admin sign-in |
| `/api/admin/*` | Admin (uploads, settings, reviews) |

## Security notes

- Prices and delivery fees are always calculated on the server.
- Admin pages and APIs check the session against the database; signing out invalidates it.
- Cross-site requests that change data are rejected.
- Sign-in and order placement are rate limited. This relies on the `x-forwarded-for` header, so put the app behind a host or proxy that sets it.
- Never commit `.env.local`.

## Pictures

The jersey pictures in `public/demo/kits/` are computer renders of original designs, made by `node scripts/render-kits.mjs`. The fallback banner and grass strip come from `scripts/generate-art.mjs`. None have club crests, sponsor logos or player photos.

For a demo with real photos, run `npx tsx scripts/demo-photos.ts` after seeding. It renames the sample jerseys to match free-licensed photos in `public/demo/jerseys/`, which do show club crests and brand logos. Authors and licences are in `public/demo/jerseys/CREDITS.md`; most licences require visible credit if the site is public.

**Replace them with photos of your own products before selling**, so customers see what they will receive. Only upload images you have the right to use, and only describe jerseys as "official" if they are licensed products.

## Homepage hero

The hero is the clothing rail in `src/components/shop/clothing-rail-hero.tsx`. It hangs **featured** jerseys that have a rail picture (admin, product, "Homepage clothing rail"): a PNG or WebP with the background removed.

It needs at least three such jerseys. With fewer, or when a banner photo is set in Settings, the homepage shows a banner instead.

## Shop and product pages

- The filter boxes use each product's league, "Fits" and "Product type" fields.
- Star ratings appear on a jersey once you add a review in Admin and choose that jersey.
- Hearts are saved in the visitor's own browser (`/saved`).

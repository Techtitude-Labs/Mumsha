/**
 * Turns the sample jerseys into listings with real photos (public/demo/jerseys, see CREDITS.md).
 * Run after `npm run db:seed`: npx tsx scripts/demo-photos.ts
 * Only products that still have their sample address are changed, so it is safe to run twice.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/db/schema";
import { slugify } from "../src/lib/format";
import { openDatabase } from "./env";

type Listing = {
  /** Address the sample product was seeded with. */
  from: string;
  name: string;
  team: string;
  category: string;
  league?: string;
  kit: "home" | "away";
  /** Replaces the sample price and clears its discount. */
  price?: number;
  photos: string[];
  /** Photo with a cut-out for the homepage clothing rail. */
  rail?: boolean;
};

const LISTINGS: Listing[] = [
  { from: "2006-japan-jersey", name: "1962 Brazil Home Jersey", team: "Brazil", category: "retro", kit: "home", photos: ["brazil62"], rail: true },
  { from: "2017-18-fc-barcelona-jersey", name: "2005-06 FC Barcelona Home Jersey", team: "FC Barcelona", category: "retro", league: "la-liga", kit: "home", photos: ["barca05f", "barca05b"], rail: true },
  { from: "2025-26-juventus-home-jersey-player-edition", name: "AC Milan Long Sleeve Jersey - Kaka 22", team: "AC Milan", category: "football-clubs", league: "serie-a", kit: "home", photos: ["milanKaka"] },
  { from: "2025-26-chelsea-home-jersey-player-edition", name: "2006-08 Chelsea Home Jersey", team: "Chelsea", category: "football-clubs", league: "premier-league", kit: "home", photos: ["chelsea07"], rail: true },
  { from: "argentina-home-jersey", name: "1982 Argentina Home Jersey", team: "Argentina", category: "retro", kit: "home", photos: ["arg86"] },
  { from: "brazil-home-jersey", name: "2016 Brazil Home Jersey", team: "Brazil", category: "national-teams", kit: "home", photos: ["brazil16"], rail: true },
  { from: "portugal-home-jersey", name: "2010 Portugal Home Jersey", team: "Portugal", category: "national-teams", kit: "home", photos: ["por10h"], rail: true },
  { from: "germany-away-jersey", name: "2010 Portugal Away Jersey", team: "Portugal", category: "national-teams", kit: "away", photos: ["por10a"], rail: true },
  { from: "ac-milan-retro-home-jersey", name: "AC Milan Retro Home Jersey", team: "AC Milan", category: "retro", league: "serie-a", kit: "home", photos: ["milanRetro"] },
  { from: "manchester-united-retro-jersey", name: "1990-92 Manchester United Retro Jersey", team: "Manchester United", category: "retro", league: "premier-league", kit: "home", photos: ["united91"], rail: true },
  { from: "inter-miami-home-jersey", name: "2009 England Home Jersey", team: "England", category: "international-teams", kit: "home", photos: ["eng10"] },
  { from: "pro-training-jersey-black", price: 8400, name: "2010 Brazil Home Jersey", team: "Brazil", category: "national-teams", kit: "home", photos: ["bra10"] },
  { from: "club-training-jersey-teal", price: 8400, name: "2006 Portugal Home Jersey", team: "Portugal", category: "retro", kit: "home", photos: ["por06"], rail: true },
  { from: "custom-team-jersey-name-number", name: "Custom Name & Number Jersey", team: "AC Milan", category: "custom", kit: "away", photos: ["milanSeedorf"] },
];

const TILES = [
  ["football-clubs", "clubs"],
  ["national-teams", "national"],
  ["retro", "retro"],
];

const url = (file: string) => `/demo/jerseys/${file}.webp`;

async function main() {
  const client = openDatabase();
  const db = drizzle(client, { schema });
  const categories = await db.select().from(schema.categories);
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  let changed = 0;

  await db.transaction(async (tx) => {
    for (const listing of LISTINGS) {
      const [product] = await tx
        .update(schema.products)
        .set({
          slug: slugify(listing.name),
          name: listing.name,
          team: listing.team,
          categoryId: categoryId.get(listing.category)!,
          league: listing.league ?? null,
          kitType: listing.kit,
          colors: [],
          ...(listing.price ? { price: listing.price, discountPrice: null } : {}),
          railFrontUrl: listing.rail ? url(`${listing.photos[0]}-rail`) : null,
          // Without a back photo the rail shows the front on both sides.
          railBackUrl: null,
          railSideUrl: null,
          // The rail shows featured jerseys, so every one with a cut-out is featured.
          ...(listing.rail ? { isFeatured: true } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.products.slug, listing.from))
        .returning();
      if (!product) continue;
      changed += 1;

      await tx.delete(schema.productImages).where(eq(schema.productImages.productId, product.id));
      await tx.insert(schema.productImages).values(
        listing.photos.map((photo, sortOrder) => ({
          productId: product.id,
          url: url(photo),
          alt: sortOrder === 0 ? listing.name : `${listing.name}, back`,
          sortOrder,
        })),
      );
    }

    for (const [slug, tile] of TILES) {
      await tx
        .update(schema.categories)
        .set({ imageUrl: url(`tile-${tile}`), updatedAt: new Date() })
        .where(eq(schema.categories.slug, slug));
    }
  });

  client.close();
  console.log(`Updated ${changed} sample jerseys and the category pictures.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

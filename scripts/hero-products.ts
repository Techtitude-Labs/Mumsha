/**
 * Puts the front and back pictures in public/Jersey on the seven hero products.
 * Colombia, Croatia and France take over three hidden sample products (keeping their price, sizes and stock).
 * Run: npx tsx scripts/hero-products.ts
 */
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/db/schema";
import { openDatabase } from "./env";

// [country, hidden sample product to take over if the country has none yet]
const SHIRTS = [
  ["Argentina"],
  ["Colombia", "2005-06-fc-barcelona-home-jersey"],
  ["Croatia", "2006-08-chelsea-home-jersey"],
  ["Japan"],
  ["Portugal"],
  ["France", "ac-milan-retro-home-jersey"],
  ["Spain"],
] as const;

async function main() {
  const client = openDatabase();
  const db = drizzle(client, { schema });
  const [national] = await db.select().from(schema.categories).where(eq(schema.categories.slug, "national-teams"));

  await db.transaction(async (tx) => {
    for (const [country, from] of SHIRTS) {
      const slug = `${country.toLowerCase()}-jersey`;
      const [product] = await tx.select().from(schema.products).where(inArray(schema.products.slug, from ? [from, slug] : [slug]));
      if (!product) throw new Error(`No product for ${country}`);
      if (product.slug !== slug) {
        await tx
          .update(schema.products)
          .set({ slug, name: `${country} Jersey`, team: country, categoryId: national.id, league: null, productType: "jersey", colors: [], description: `${country} national team jersey.`, isActive: true, isFeatured: true, isCurrentSeason: true })
          .where(eq(schema.products.id, product.id));
      }
      await tx.update(schema.products).set({ railFrontUrl: null, railBackUrl: null, railSideUrl: null }).where(eq(schema.products.id, product.id));
      await tx.delete(schema.productImages).where(eq(schema.productImages.productId, product.id));
      await tx.insert(schema.productImages).values(
        ["Front", "Back"].map((side, sortOrder) => ({ productId: product.id, url: `/Jersey/${country}-${side}.webp`, alt: `${country} Jersey ${side.toLowerCase()}`, sortOrder })),
      );
    }
  });

  client.close();
  console.log("Hero products now use the public/Jersey pictures.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

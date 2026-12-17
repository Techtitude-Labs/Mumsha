/**
 * Takes the seven hero jerseys off the home shelves and adds the 12 designs in public/products/split
 * (each picture already divided into a front and a back image).
 * Run: npx tsx scripts/custom-products.ts
 */
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/db/schema";
import { openDatabase } from "./env";

const NAMES = [
  "Babul Hassen C.C Black & Gold Polo",
  "Light Blue Fern Polo",
  "Sky Blue Pixel Jersey",
  "Cream Batch Polo",
  "Mumsha White & Gold Polo",
  "Navy & Yellow Polo",
  "Blue Officials Polo",
  "White & Teal 2K21 Jersey",
  "Neon Yellow Sublimated Jersey",
  "Red & Black Striped Polo",
  "Teal & Grey Polo",
  "Maroon & Beige Polo",
];
const HERO = ["argentina", "colombia", "croatia", "japan", "portugal", "france", "spain"].map((c) => `${c}-jersey`);
const SIZES = ["S", "M", "L", "XL", "XXL"];

async function main() {
  const client = openDatabase();
  const db = drizzle(client, { schema });
  const [custom] = await db.select().from(schema.categories).where(eq(schema.categories.slug, "custom"));
  const now = Date.now();
  await db.transaction(async (tx) => {
    await tx.update(schema.products).set({ isFeatured: false, isCurrentSeason: false, isPopular: false }).where(inArray(schema.products.slug, HERO));
    for (const [i, name] of NAMES.entries()) {
      const n = i + 1;
      const slug = `custom-design-${String(n).padStart(2, "0")}`;
      const [old] = await tx.select().from(schema.products).where(eq(schema.products.slug, slug));
      if (old) continue; // safe to run twice
      const [product] = await tx.insert(schema.products).values({
        slug, name, team: "Mumsha Clothing", categoryId: custom.id,
        description: "Custom sublimated design made to order. Send us your name, number and logo.",
        price: 8400, isFeatured: true, isCurrentSeason: true,
        createdAt: new Date(now - i * 60_000),
      }).returning();
      await tx.insert(schema.productImages).values(["front", "back"].map((side, sortOrder) => ({
        productId: product.id, url: `/products/split/P-${n}-${side}.webp`, alt: `${name}, ${side}`, sortOrder,
      })));
      await tx.insert(schema.productSizes).values(SIZES.map((size, sortOrder) => ({ productId: product.id, size, sortOrder, priceAdjustment: size === "XXL" ? 500 : 0 })));
    }
  });
  client.close();
  console.log("Done.");
}
main().catch((e) => { console.error(e); process.exit(1); });

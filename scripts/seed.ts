/**
 * Adds the shop's categories and, unless --no-demo is given, sample jerseys.
 * Safe to run twice: existing categories and products are left alone.
 */
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/db/schema";
import { slugify } from "../src/lib/format";
import { openDatabase } from "./env";

const CATEGORIES = [
  ["football-clubs", "Football Clubs", "clubs"],
  ["national-teams", "National Teams", "national"],
  ["retro", "Retro Jerseys", "retro"],
  ["international-teams", "International Teams", "international"],
  ["training", "Training Jerseys", "training"],
  ["custom", "Custom Jerseys", "custom"],
] as const;

type Demo = {
  art: string;
  name: string;
  team: string;
  category: (typeof CATEGORIES)[number][0];
  league?: string;
  price?: number;
  discount?: number;
  flags?: ("featured" | "popular" | "season")[];
  kit?: "home" | "away" | "third" | "training";
};

const DEMO: Demo[] = [
  { art: "japan-2006", kit: "home", name: "2006 Japan Jersey", team: "Japan", category: "retro", flags: ["featured", "popular"] },
  { art: "barcelona-2017", kit: "home", name: "2017-18 FC Barcelona Jersey", team: "FC Barcelona", category: "retro", league: "la-liga", flags: ["featured", "popular"] },
  { art: "juventus-home", kit: "home", name: "2025-26 Juventus Home Jersey (Player Edition)", team: "Juventus", category: "football-clubs", league: "serie-a", flags: ["featured", "popular", "season"] },
  { art: "chelsea-home", kit: "home", name: "2025-26 Chelsea Home Jersey (Player Edition)", team: "Chelsea", category: "football-clubs", league: "premier-league", flags: ["featured", "popular", "season"] },
  { art: "argentina-home", kit: "home", name: "Argentina Home Jersey", team: "Argentina", category: "national-teams", flags: ["featured", "popular"] },
  { art: "brazil-home", kit: "home", name: "Brazil Home Jersey", team: "Brazil", category: "national-teams", discount: 7500, flags: ["featured", "season"] },
  { art: "portugal-home", kit: "home", name: "Portugal Home Jersey", team: "Portugal", category: "national-teams", flags: ["featured", "popular"] },
  { art: "germany-away", kit: "away", name: "Germany Away Jersey", team: "Germany", category: "international-teams", discount: 7200, flags: ["season"] },
  { art: "milan-retro", kit: "home", name: "AC Milan Retro Home Jersey", team: "AC Milan", category: "retro", league: "serie-a", discount: 6900, flags: ["featured", "popular"] },
  { art: "united-retro", kit: "home", name: "Manchester United Retro Jersey", team: "Manchester United", category: "retro", league: "premier-league", flags: ["popular"] },
  { art: "miami-home", kit: "home", name: "Inter Miami Home Jersey", team: "Inter Miami", category: "international-teams", flags: ["season"] },
  { art: "training-black", kit: "training", name: "Pro Training Jersey - Black", team: "Training", category: "training", price: 3200, discount: 2800 },
  { art: "training-teal", kit: "training", name: "Club Training Jersey - Teal", team: "Training", category: "training", price: 3200 },
  { art: "custom-team", name: "Custom Team Jersey (Name & Number)", team: "Your Team", category: "custom", price: 4500 },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

async function main() {
  const client = openDatabase();
  const db = drizzle(client, { schema });

  await db
    .insert(schema.categories)
    .values(
      CATEGORIES.map(([slug, name, art], sortOrder) => ({
        slug,
        name,
        sortOrder,
        imageUrl: `/demo/kits/category-${art}.webp`,
      })),
    )
    .onConflictDoNothing({ target: schema.categories.slug });

  const [existing] = await db.select({ total: count() }).from(schema.products);
  if (process.argv.includes("--no-demo") || existing.total > 0) {
    console.log("Categories are ready. Sample products were not added.");
    client.close();
    return;
  }

  const categories = await db.select().from(schema.categories);
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  const now = Date.now();

  await db.transaction(async (tx) => {
    for (const [index, demo] of DEMO.entries()) {
      const [product] = await tx
        .insert(schema.products)
        .values({
          slug: slugify(demo.name),
          name: demo.name,
          team: demo.team,
          categoryId: categoryId.get(demo.category)!,
          league: demo.league ?? null,
          description:
            "Sample listing — replace this with your own description. Breathable, quick-dry fabric with a comfortable fit for match days and everyday wear. Wash cold, inside out.",
          price: demo.price ?? 8400,
          discountPrice: demo.discount ?? null,
          kitType: demo.kit ?? null,
          railFrontUrl: `/demo/kits/${demo.art}-rail-front.webp`,
          railBackUrl: `/demo/kits/${demo.art}-rail-back.webp`,
          colors: demo.category === "custom" ? ["Purple", "Red", "Blue", "Black"] : [],
          isFeatured: demo.flags?.includes("featured") ?? false,
          isPopular: demo.flags?.includes("popular") ?? false,
          isCurrentSeason: demo.flags?.includes("season") ?? false,
          createdAt: new Date(now - index * 3_600_000),
        })
        .returning();

      await tx.insert(schema.productImages).values(
        [
          ["front", "front"],
          ["back", "back"],
          ["detail", "fabric and badge close-up"],
          ["print", "name and number close-up"],
        ].map(([file, description], sortOrder) => ({
          productId: product.id,
          url: `/demo/kits/${demo.art}-${file}.webp`,
          alt: `${demo.name}, ${description}`,
          sortOrder,
        })),
      );

      for (const [sortOrder, size] of SIZES.entries()) {
        const [row] = await tx
          .insert(schema.productSizes)
          .values({
            productId: product.id,
            size,
            priceAdjustment: size === "XXL" ? 500 : 0,
            sortOrder,
          })
          .returning();
      }
    }
  });

  client.close();
  console.log(`Added ${DEMO.length} sample jerseys. Edit or delete them in the admin dashboard.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { z } from "zod";

/** The product rows on the home page, top to bottom. */
export const HOME_SECTIONS = [
  { key: "featured", title: "Top row (under the hero)", auto: "the 4 newest products" },
  { key: "season", title: "Season's Wardrobe", auto: "the 4 newest products" },
  { key: "newest", title: "Fresh Threads", auto: "the 4 newest products" },
] as const;

export type HomeSectionKey = (typeof HOME_SECTIONS)[number]["key"];

/** The most products the owner can pick for one row. */
export const MAX_SECTION_PRODUCTS = 4;

// Product ids, left to right. An empty list leaves the row on its automatic choice.
const picks = z
  .array(z.number().int().positive())
  // Trimmed, not rejected, so a longer list saved earlier is not lost whole.
  .transform((ids) => [...new Set(ids)].slice(0, MAX_SECTION_PRODUCTS))
  .default([]);

export const homeSectionsSchema = z.object({
  featured: picks,
  season: picks,
  newest: picks,
});

export type HomeSections = z.infer<typeof homeSectionsSchema>;

import { z } from "zod";
import { slugify } from "./format";

export const MAX_LOGOS = 30;

/** A league or a company on the home page. The slug is what products are filed under. */
export type League = { slug: string; name: string; logoUrl: string };
export type Company = { name: string; logoUrl: string };

/** Gives new leagues a web address; existing ones keep theirs, so renaming keeps their products. */
export function withSlugs(leagues: League[]): League[] {
  const used = new Set(leagues.map((l) => l.slug).filter(Boolean));
  return leagues.map((league) => {
    if (league.slug) return league;
    const base = slugify(league.name).slice(0, 50) || "league";
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return { ...league, slug };
  });
}

export const slugSchema = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Unknown league");

import type { RailGarment } from "@/components/shop/clothing-rail-hero";

// The jerseys on the homepage rail. The pictures come from public/Hero-Jersey;
// `node scripts/hero-cutouts.mjs` turns them into the transparent cut-outs used here.
const jersey = (id: string, country: string): RailGarment => ({
  id,
  name: `${country} Jersey`,
  description: "National team kit",
  image: `/Hero-Jersey/cutouts/${id}.webp`,
  // Where the longest cut-out ends on the rail's 200 x 310 canvas.
  hem: 256,
  href: "/shop?category=custom-jerseys",
  hrefLabel: "Shop national teams",
});

export const HERO_JERSEYS: RailGarment[] = [
  jersey("spain", "Spain"),
  jersey("mexico", "Mexico"),
  jersey("portugal", "Portugal"),
  jersey("japan", "Japan"),
  jersey("italy", "Italy"),
  jersey("argentina", "Argentina"),
  jersey("germany", "Germany"),
];

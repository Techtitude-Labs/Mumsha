import type { Gender, KitType } from "./constants";

export type SizeView = {
  id: number;
  size: string;
  price: number;
  originalPrice: number;
};

export type ProductView = {
  id: number;
  slug: string;
  name: string;
  team: string;
  league: string | null;
  gender: Gender;
  kitType: KitType | null;
  /** Cut-out pictures for the homepage clothing rail. */
  rail: { front: string; back: string | null; side: string | null } | null;
  description: string;
  category: { name: string; slug: string };
  price: number;
  discountPrice: number | null;
  priceMin: number;
  priceMax: number;
  originalMin: number;
  originalMax: number;
  colors: string[];
  features: string[];
  specifications: { label: string; value: string }[];
  images: { url: string; alt: string }[];
  sizes: SizeView[];
  /** Fabric names offered; their bulk prices live in the shop settings. */
  fabrics: string[];
};

export type QuoteLine = {
  productId: number;
  sizeId: number;
  color: string;
  quantity: number;
  name: string;
  slug: string;
  image: string | null;
  size: string;
  unitPrice: number;
  lineTotal: number;
  sizes: { id: number; size: string }[];
  /** Why this line cannot be ordered as it stands, or null. */
  problem: string | null;
};

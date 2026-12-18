import { z } from "zod";
import { DISTRICTS, LEAGUES } from "./constants";
import { bulkPricingSchema, fabricsSchema } from "./bulk-pricing";
import { homeSectionsSchema } from "./home-sections";
import { MAX_LOGOS, slugSchema, withSlugs } from "./home-logos";
import { menuSchema } from "./menu";

const text = (max: number) => z.string().trim().max(max);

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Enter a full https:// link or leave empty");

export const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) =>
      /^https:\/\/res\.cloudinary\.com\/\S+$/.test(v) ||
      /^\/(banners|demo|uploads|logos|about|Jersey|Hero-Jersey)\/[\w\-./]+$/.test(v),
    "Upload the image using the uploader",
  );

const optionalImage = z.union([z.literal(""), imageUrlSchema]);

const money = z.coerce.number().int().min(0).max(1_000_000);

const logoName = z.string().trim().min(1, "Give every logo a name").max(60);

export const settingsSchema = z.object({
  leagues: z
    .array(z.object({ slug: z.union([z.literal(""), slugSchema]), name: logoName, logoUrl: optionalImage }))
    .max(MAX_LOGOS)
    .transform(withSlugs)
    .refine((list) => new Set(list.map((l) => l.slug)).size === list.length, "Each league can only be listed once"),
  companies: z.array(z.object({ name: logoName, logoUrl: optionalImage })).max(MAX_LOGOS),
  shopName: text(60).min(2),
  homeSections: homeSectionsSchema,
  menu: menuSchema,
  bulkPricing: bulkPricingSchema,
  fabrics: fabricsSchema,
  logoUrl: optionalImage,
  announcement: text(120),
  heroTitle: text(60).min(2),
  aboutText: text(2000),
  garmentImages: z.array(optionalImage).length(6),
  currency: z.string().trim().min(1, "Enter a currency, e.g. LKR").max(6),
  whatsappNumber: text(20),
  phone: text(60),
  email: text(100),
  address: text(200),
  factoryAddress: text(200),
  instagramUrl: optionalUrl,
  facebookUrl: optionalUrl,
  tiktokUrl: optionalUrl,
  bankDetails: text(500),
  deliveryFee: money,
  localDistrict: z.union([z.literal(""), z.enum(DISTRICTS)]),
  localDeliveryFee: money,
  freeDeliveryThreshold: money,
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  shopName: "Mumsha Garment Industries",
  homeSections: { featured: [], season: [], newest: [] },
  // Empty means the standard menu (see defaultMenu).
  menu: [],
  leagues: LEAGUES.map((l) => ({ ...l, logoUrl: "" })),
  // Empty hides the section until the owner adds the companies they have worked with.
  companies: [],
  // Empty means each product shows its own price.
  bulkPricing: [],
  // Fabrics with their own bulk prices; products pick from this list.
  fabrics: [],
  logoUrl: "/logos/logo-wide.png",
  announcement: "Discover Our Latest Collection – Explore Now",
  heroTitle: "Claim Your Favourite Jerseys",
  currency: "LKR",
  aboutText:
    "We are a small family sportswear shop. We help local players and fans find jerseys they are proud to wear, with friendly service and delivery across Sri Lanka.",
  // Sample gallery pictures until the shop owner uploads their own.
  garmentImages: ["/about/factory-1.webp", "/about/factory-2.webp", "/about/factory-3.webp", "", "", ""],
  whatsappNumber: "077 3788029",
  phone: "077 3788029 / 0334907422",
  email: "mumshagarments@gmail.com",
  address: "127/C/02, Kandy Road, Thihariya",
  factoryAddress: "Millagahawatha, Thihariya",
  instagramUrl: "",
  facebookUrl: "",
  tiktokUrl: "",
  bankDetails: "",
  deliveryFee: 450,
  localDistrict: "",
  localDeliveryFee: 250,
  freeDeliveryThreshold: 25000,
};

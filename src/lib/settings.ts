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
      /^\/(banners|demo|uploads|logos|about|media|Jersey|Hero-Jersey)\/[\w\-./]+$/.test(v),
    "Upload the image using the uploader",
  );

const optionalImage = z.union([z.literal(""), imageUrlSchema]);

/** A map coordinate typed as text, or empty. */
const coordinate = (limit: number, name: string) =>
  z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || (/^-?\d+(\.\d+)?$/.test(v) && Math.abs(Number(v)) <= limit), `Enter a ${name} between -${limit} and ${limit}, or leave empty`);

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
  aboutYears: z.coerce.number().int().min(0).max(100),
  aboutStats: z.array(z.object({ number: z.coerce.number().int().min(0).max(10_000_000), label: text(60) })).length(3),
  aboutWork: text(2000),
  // An empty icon means the card's standard one.
  aboutValues: z.array(z.object({ title: text(60), text: text(300), icon: optionalImage.default("") })).length(4),
  garmentImages: z.array(optionalImage).length(6),
  currency: z.string().trim().min(1, "Enter a currency, e.g. LKR").max(6),
  whatsappNumber: text(20),
  phone: text(60),
  email: text(100),
  address: text(200),
  factoryAddress: text(200),
  mapLatitude: coordinate(90, "latitude"),
  mapLongitude: coordinate(180, "longitude"),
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
    "We are a sportswear maker based in Thihariya, Sri Lanka. We help teams, schools, companies and fans get garments they are proud to wear, with honest advice, friendly service and delivery across the island.",
  aboutYears: 7,
  aboutStats: [
    { number: 1000, label: "Happy customers islandwide" },
    { number: 0, label: "" },
    { number: 0, label: "" },
  ],
  aboutWork:
    "We make jerseys, polo T-shirts, jackets, shorts and track pants. Tell us your colours, sizes, names and numbers, and we will prepare your order to match, whether it is for a sports team, a school, an office or an event.",
  aboutValues: [
    { title: "Quality", text: "We choose our fabrics with care and check the stitching and print before an order leaves us.", icon: "" },
    { title: "Honesty", text: "We give clear prices and tell you truthfully what we can do and how long it will take.", icon: "" },
    { title: "Made for you", text: "Your colours, your logo, your names and numbers, in the sizes your team needs.", icon: "" },
    { title: "Service", text: "We stay in touch from your first message until the order is in your hands.", icon: "" },
  ],
  // Sample gallery pictures until the shop owner uploads their own.
  garmentImages: ["/about/factory-1.webp", "/about/factory-2.webp", "/about/factory-3.webp", "", "", ""],
  whatsappNumber: "077 3788029",
  phone: "077 3788029 / 0334907422",
  email: "mumshagarments@gmail.com",
  address: "127/C/02, Kandy Road, Thihariya",
  factoryAddress: "Millagahawatha, Thihariya",
  // Empty means the map searches for the office address.
  mapLatitude: "",
  mapLongitude: "",
  instagramUrl: "",
  facebookUrl: "",
  tiktokUrl: "",
  bankDetails: "",
  deliveryFee: 450,
  localDistrict: "",
  localDeliveryFee: 250,
  freeDeliveryThreshold: 25000,
};

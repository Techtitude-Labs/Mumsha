import { z } from "zod";
import {
  BANNER_PLACEMENTS,
  BULK_STATUSES,
  DISTRICTS,
  GENDERS,
  PRODUCT_TYPES,
  MAX_CART_LINES,
  MAX_PRODUCT_IMAGES,
  MAX_QUANTITY_PER_LINE,
  REVIEW_STATUSES,
  type BannerPlacement,
} from "./constants";
import { normalizeSriLankanMobile } from "./format";
import { imageUrlSchema } from "./settings";
import { slugSchema } from "./home-logos";

export const idSchema = z.coerce.number().int().positive();

const mobile = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizeSriLankanMobile(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a Sri Lankan mobile number, e.g. 077 123 4567" });
      return z.NEVER;
    }
    return normalized;
  });

export const cartLineSchema = z.object({
  productId: z.number().int().positive(),
  sizeId: z.number().int().positive(),
  color: z.string().trim().max(40).default(""),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_LINE),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export const quoteSchema = z.object({
  items: z.array(cartLineSchema).max(MAX_CART_LINES),
});

export const customerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  mobile,
  whatsapp: z.union([z.literal(""), mobile]).default(""),
  address: z.string().trim().min(5, "Enter your delivery address").max(250),
  town: z.string().trim().min(2, "Enter your village or town").max(80),
  district: z.enum(DISTRICTS, { error: "Choose your district" }),
  postalCode: z.union([z.literal(""), z.string().trim().regex(/^\d{5}$/, "Postal codes have 5 digits")]),
  instructions: z.string().trim().max(500).default(""),
});

const sizeSchema = z.object({
  id: z.number().int().positive().optional(),
  size: z.string().trim().min(1, "Size name is required").max(20),
  priceAdjustment: z.number().int().min(0).max(100_000),
});

const productFields = {
  name: z.string().trim().min(2, "Product name is required").max(120),
  team: z.string().trim().min(2, "Brand is required").max(80),
  categoryId: z.number().int().positive({ error: "Choose a category" }),
  league: slugSchema.nullable(),
  description: z.string().trim().max(3000),
  gender: z.enum(GENDERS),
  productType: z.enum(PRODUCT_TYPES).nullable(),
  railFrontUrl: imageUrlSchema.nullable(),
  railBackUrl: imageUrlSchema.nullable(),
  railSideUrl: imageUrlSchema.nullable(),
  price: z.number().int().positive("Price must be more than 0").max(1_000_000),
  discountPrice: z.number().int().positive().max(1_000_000).nullable(),
  colors: z.array(z.string().trim().min(1).max(40)).max(10),
  features: z.array(z.string().trim().min(1).max(120)).max(12),
  specifications: z
    .array(z.object({ label: z.string().trim().min(1, "Give each specification a name").max(40), value: z.string().trim().min(1, "Give each specification a value").max(120) }))
    .max(20),
  fabrics: z.array(z.string().trim().min(1).max(40)).max(12),
  isFeatured: z.boolean(),
  isPopular: z.boolean(),
  isCurrentSeason: z.boolean(),
  isActive: z.boolean(),
  images: z
    .array(
      z.object({
        url: imageUrlSchema,
        publicId: z.string().max(200).nullable().default(null),
        alt: z.string().trim().max(150).default(""),
      }),
    )
    .max(MAX_PRODUCT_IMAGES, `A product can have up to ${MAX_PRODUCT_IMAGES} photos`),
  sizes: z
    .array(sizeSchema)
    .min(1, "Add at least one size")
    .max(20)
    .refine(
      (sizes) => new Set(sizes.map((s) => s.size.toLowerCase())).size === sizes.length,
      "Each size can only be listed once",
    ),
};

const discountBelowPrice = (v: { price?: number; discountPrice?: number | null }) =>
  v.price === undefined || !v.discountPrice || v.discountPrice < v.price;
const discountMessage = { path: ["discountPrice"], message: "Discounted price must be lower than the price" };

export const createProductSchema = z
  .object({
    ...productFields,
    gender: productFields.gender.default("unisex"),
    productType: productFields.productType.default(null),
    railFrontUrl: productFields.railFrontUrl.default(null),
    railBackUrl: productFields.railBackUrl.default(null),
    railSideUrl: productFields.railSideUrl.default(null),
    features: productFields.features.default([]),
    specifications: productFields.specifications.default([]),
    fabrics: productFields.fabrics.default([]),
  })
  .refine(discountBelowPrice, discountMessage);
export type ProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z
  .object(productFields)
  .partial()
  .refine(discountBelowPrice, discountMessage);
export type ProductPatch = z.infer<typeof updateProductSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.union([z.literal(""), z.string().trim().regex(/^[a-z0-9-]{2,60}$/, "Use lowercase letters, numbers and dashes")]).default(""),
  description: z.string().trim().max(300).default(""),
  imageUrl: z.union([z.literal(""), imageUrlSchema]).default(""),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

export const reviewSchema = z.object({
  customerName: z.string().trim().min(2).max(60),
  location: z.string().trim().max(60).default(""),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(500),
  status: z.enum(REVIEW_STATUSES).default("approved"),
  productId: z.number().int().positive().nullable().default(null),
});

export const reviewStatusSchema = z.object({ status: z.enum(REVIEW_STATUSES) }).strict();

// A hidden field people never see; programs that fill in every field give themselves away.
const honeypot = z.string().max(0, "Could not send this form").default("");

export const publicReviewSchema = z.object({
  productId: z.number().int().positive(),
  customerName: z.string().trim().min(2, "Enter your name").max(60),
  location: z.string().trim().max(60).default(""),
  rating: z.number({ error: "Choose a star rating" }).int().min(1, "Choose a star rating").max(5),
  comment: z.string().trim().min(5, "Write a few words about the jersey").max(500),
  website: honeypot,
});

const phone = z
  .string()
  .trim()
  .max(25)
  .regex(/^\+?[\d\s\-()]+$/, "Enter a phone number using digits only")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 9 && digits <= 15;
  }, "Enter a full phone number, e.g. 077 123 4567");

export const bulkRequestSchema = z
  .object({
    productId: z.number().int().positive(),
    customerName: z.string().trim().min(2, "Enter your name").max(100),
    organisation: z.string().trim().max(100).default(""),
    email: z.email("Enter a valid email address").max(150),
    phone,
    quantity: z.number({ error: "Enter how many you need" }).int("Enter a whole number").min(1, "Enter how many you need").max(100_000),
    sizes: z.array(z.object({ size: z.string().trim().min(1).max(20), quantity: z.number().int().min(1).max(100_000) })).max(20).default([]),
    colors: z.string().trim().max(200).default(""),
    fabric: z.string().trim().max(40).default(""),
    customisation: z.string().trim().max(1000).default(""),
    message: z.string().trim().max(1000).default(""),
    website: honeypot,
  })
  .refine((v) => v.sizes.reduce((sum, s) => sum + s.quantity, 0) <= v.quantity, {
    path: ["sizes"],
    message: "The sizes add up to more than the total quantity",
  });
export type BulkRequestInput = z.output<typeof bulkRequestSchema>;

/** The Contact Us form: a bulk request that is not about one product. */
export const contactSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your name").max(100),
  organisation: z.string().trim().max(100).default(""),
  email: z.email("Enter a valid email address").max(150),
  phone,
  subject: z.string().trim().min(2, "Tell us what you need").max(100),
  quantity: z.number({ error: "Enter how many you need" }).int("Enter a whole number").min(1, "Enter how many you need").max(100_000),
  message: z.string().trim().min(2, "Write your message").max(1000),
  website: honeypot,
});
export type ContactInput = z.output<typeof contactSchema>;

export const bulkUpdateSchema = z
  .object({ status: z.enum(BULK_STATUSES), adminNote: z.string().trim().max(2000) })
  .partial()
  .strict();

/** A page on this site or a full https link. Never "javascript:" or "//elsewhere". */
const href = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^\/(?!\/)[^\s\\]*$/.test(v) || /^https:\/\/\S+$/.test(v), "Use a page such as /shop, or a full https:// link");

export const bannerSchema = z.object({
  placement: z.enum(BANNER_PLACEMENTS.map((p) => p.value) as [BannerPlacement, ...BannerPlacement[]], { error: "Choose where the banner appears" }),
  title: z.string().trim().max(80).default(""),
  subtitle: z.string().trim().max(80).default(""),
  ctaText: z.string().trim().max(40).default(""),
  ctaHref: href.default(""),
  desktopImage: z.string().min(1, "Upload the desktop picture").pipe(imageUrlSchema),
  mobileImage: z.union([z.literal(""), imageUrlSchema]).default(""),
  focus: z.number().int().min(0).max(100).default(50),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});
export type BannerInput = z.output<typeof bannerSchema>;

export const toggleSchema = z.object({ isActive: z.boolean() }).strict();

export const profileSchema = z.object({ name: z.string().trim().max(60) });

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(200),
  newPassword: z.string().min(10, "Use at least 10 characters").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(150),
  password: z.string().min(1).max(200),
});

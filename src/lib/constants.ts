export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Which statuses an order may move to from its current one.
export const STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "delivered", "cancelled"],
  processing: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export const STOCK_STATES = ["reserved", "deducted", "released", "restocked"] as const;

export const PAYMENT_METHODS = ["cod", "bank_transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  bank_transfer: "Bank Transfer",
};

export const PAYMENT_STATUSES = ["unpaid", "pending_verification", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pending_verification: "Awaiting verification",
  paid: "Paid",
  refunded: "Refunded",
};

export const GENDERS = ["men", "women", "kids", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = {
  men: "Men",
  women: "Women",
  kids: "Kids",
  unisex: "Unisex",
};

export const KIT_TYPES = ["home", "away", "third", "goalkeeper", "training"] as const;
export type KitType = (typeof KIT_TYPES)[number];
export const KIT_TYPE_LABELS: Record<KitType, string> = {
  home: "Home",
  away: "Away",
  third: "Third",
  goalkeeper: "Goalkeeper",
  training: "Training",
};

export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "Kids 24", "Kids 28", "Kids 32"];

export const LEAGUES = [
  { slug: "la-liga", name: "La Liga" },
  { slug: "premier-league", name: "Premier League" },
  { slug: "ligue-1", name: "Ligue 1" },
  { slug: "bundesliga", name: "Bundesliga" },
  { slug: "serie-a", name: "Serie A" },
] as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "best-selling", label: "Best Selling" },
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

export const REVIEW_STATUSES = ["pending", "approved", "rejected", "hidden"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const BULK_STATUSES = ["new", "pending", "contacted", "quoted", "confirmed", "rejected"] as const;
export type BulkStatus = (typeof BULK_STATUSES)[number];

/** Where a banner can appear on the homepage, in page order. */
export const BANNER_PLACEMENTS = [
  { value: "hero", label: "Homepage hero", hint: "Replaces the hanging-jersey hero. Only the first visible banner is used.", size: "1440 × 714 px", phoneSize: "800 × 1000 px" },
  { value: "category", label: "Shop by Category tiles", hint: "The first is the large tile. The picture carries its own headline; the title is only read aloud. Use the same size for all three.", size: "1376 × 768 px (16:9)", phoneSize: "1376 × 768 px (16:9)" },
  { value: "promo_season", label: "Promotion above Current Season", hint: "All visible banners show, one under another.", size: "1440 × 600 px", phoneSize: "800 × 1000 px" },
  { value: "promo_national", label: "Promotion above Latest Arrivals", hint: "All visible banners show, one under another.", size: "1440 × 600 px", phoneSize: "800 × 1000 px" },
  { value: "promo_custom", label: "Promotion above the FAQ", hint: "All visible banners show, one under another.", size: "1440 × 600 px", phoneSize: "800 × 1000 px" },
  { value: "strip", label: "Bottom picture strip", hint: "A wide picture above the footer.", size: "1440 × 477 px", phoneSize: "800 × 640 px" },
] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number]["value"];

export const MAX_QUANTITY_PER_LINE = 10;
export const MAX_CART_LINES = 30;
export const MAX_PRODUCT_IMAGES = 5;

export const DISTRICTS = [
  "Ampara",
  "Anuradhapura",
  "Badulla",
  "Batticaloa",
  "Colombo",
  "Galle",
  "Gampaha",
  "Hambantota",
  "Jaffna",
  "Kalutara",
  "Kandy",
  "Kegalle",
  "Kilinochchi",
  "Kurunegala",
  "Mannar",
  "Matale",
  "Matara",
  "Monaragala",
  "Mullaitivu",
  "Nuwara Eliya",
  "Polonnaruwa",
  "Puttalam",
  "Ratnapura",
  "Trincomalee",
  "Vavuniya",
] as const;

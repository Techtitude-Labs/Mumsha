import { z } from "zod";
import { GENDERS, GENDER_LABELS, PRODUCT_TYPES, PRODUCT_TYPE_LABELS } from "./constants";

const label = z.string().trim().min(1, "Give every menu item a name").max(30);
// A page on this site, or a full https:// address.
const href = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^(\/(?!\/)\S*|https:\/\/\S+)$/.test(v), "Menu links must start with / or https://");

export const menuSchema = z
  .array(
    z
      .object({
        label,
        href,
        children: z.array(z.object({ label, href: href.refine((v) => v !== "", "Every sub-menu item needs a link") })).max(30),
      })
      .refine((item) => item.href !== "" || item.children.length > 0, "Give each menu item a link or a sub-menu"),
  )
  .max(8, "The menu can have up to 8 items");

export type MenuItem = z.infer<typeof menuSchema>[number];
export type MenuLink = { label: string; href: string };
export type FilterOption = { param: string; value: string; label: string };
export type FilterGroup = { title: string; options: FilterOption[] };

type Category = { name: string; slug: string };
type LeagueLink = { name: string; slug: string };

/** The menu used until the shop owner saves their own. */
export function defaultMenu(categories: Category[], leagues: LeagueLink[]): MenuItem[] {
  return [
    { label: "New In", href: "/shop?sort=newest", children: [] },
    {
      label: "Shop",
      href: "/shop",
      children: categories.map((c) => ({ label: c.name.slice(0, 30), href: `/shop?category=${c.slug}` })),
    },
    { label: "On Sale", href: "/shop?sale=1", children: [] },
    { label: "About Us", href: "/about", children: [] },
    { label: "Contact Us", href: "/contact", children: [] },
  ];
}

/** Contact Us is always in the header, including when the owner saved a menu without it. */
export function withContactLink(menu: MenuItem[]): MenuItem[] {
  return menu.some((item) => item.href === "/contact") ? menu : [...menu, { label: "Contact Us", href: "/contact", children: [] }];
}

/** Ready-made places a menu item can point to. */
export function menuDestinations(categories: Category[], leagues: LeagueLink[]): { group: string; links: MenuLink[] }[] {
  return [
    {
      group: "Pages",
      links: [
        { label: "Shop all", href: "/shop" },
        { label: "New arrivals", href: "/shop?sort=newest" },
        { label: "On sale", href: "/shop?sale=1" },
        { label: "About Us", href: "/about" },
        { label: "Contact Us", href: "/contact" },
        { label: "Delivery info", href: "/delivery-info" },
      ],
    },
    { group: "Categories", links: categories.map((c) => ({ label: c.name, href: `/shop?category=${c.slug}` })) },
    { group: "Leagues", links: leagues.map((l) => ({ label: l.name, href: `/shop?league=${l.slug}` })) },
    { group: "Gender", links: GENDERS.map((g) => ({ label: GENDER_LABELS[g], href: `/shop?gender=${g}` })) },
    { group: "Product type", links: PRODUCT_TYPES.map((t) => ({ label: PRODUCT_TYPE_LABELS[t], href: `/shop?type=${t}` })) },
  ];
}

const FILTER_PARAMS = ["category", "league", "gender", "type", "season", "sale", "fabric", "q"];

/** One filter checkbox per sub-menu item that points to a filtered shop page. */
export function menuFilterGroups(menu: MenuItem[]): FilterGroup[] {
  return menu.flatMap((item) => {
    const options = item.children.flatMap((child) => {
      const [path, query] = child.href.split("?");
      const params = [...new URLSearchParams(query)];
      if (path !== "/shop" || params.length !== 1) return [];
      const [param, value] = params[0];
      return FILTER_PARAMS.includes(param) && value ? [{ param, value, label: child.label }] : [];
    });
    return options.length ? [{ title: item.label, options }] : [];
  });
}

const ALWAYS_LISTED = ["category", "gender", "q"];

/**
 * The shop's checkboxes: the header menu's filtered links, then fabric and the other product details.
 * Category and gender choices are always listed. The others appear only when some product matches them,
 * or when already ticked so they can be unticked.
 */
export function shopFilterGroups(menu: MenuItem[], fabrics: string[], offered: Set<string>): FilterGroup[] {
  const standard: FilterGroup[] = [
    { title: "Fabric", options: fabrics.map((f) => ({ param: "fabric", value: f, label: f })) },
    { title: "Gender", options: GENDERS.map((g) => ({ param: "gender", value: g, label: GENDER_LABELS[g] })) },
    { title: "Product Type", options: PRODUCT_TYPES.map((t) => ({ param: "type", value: t, label: PRODUCT_TYPE_LABELS[t] })) },
    {
      title: "Offers",
      options: [
        { param: "sale", value: "1", label: "On sale" },
        { param: "season", value: "current", label: "25/26 Season" },
      ],
    },
  ];
  const seen = new Set<string>();
  return [...menuFilterGroups(menu), ...standard].flatMap((group) => {
    const options = group.options.filter((o) => {
      const key = `${o.param}=${o.value}`;
      if (seen.has(key) || (!ALWAYS_LISTED.includes(o.param) && !offered.has(key))) return false;
      seen.add(key);
      return true;
    });
    return options.length ? [{ ...group, options }] : [];
  });
}

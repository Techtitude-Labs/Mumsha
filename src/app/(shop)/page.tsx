import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { Faq } from "@/components/shop/faq";
import { HomeReviews } from "@/components/shop/home-reviews";
import { LockerHero } from "@/components/shop/locker-hero";
import { LogoWall } from "@/components/shop/logo-wall";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { BannerView } from "@/components/shop/banner-view";
import type { ProductView } from "@/lib/types";
import { getHomeBanners } from "@/server/banners";
import { whatsappLink } from "@/lib/whatsapp";
import { listCategories } from "@/server/categories";
import { getProductBySlugOrId, listProducts, type ProductFilters } from "@/server/products";
import { listPublishedReviews } from "@/server/reviews";
import { getSettings } from "@/server/settings";

// Left to right, as they hang in the hero.
const HERO_PRODUCTS = ["custom-design-08", "custom-design-05", "custom-design-12", "custom-design-11", "custom-design-09", "custom-design-10", "custom-design-07"];

const shelf = async (filters: ProductFilters) =>
  (await listProducts({ pageSize: 10, ...filters })).items;

function Shelf({ title, products, href }: { title: string; products: ProductView[]; href: string }) {
  if (products.length === 0) return null;
  return (
    <section className="wrap pt-5">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="section-title">{title}</h2>
        <Link href={href} className="shrink-0 border border-black px-3 py-1.5 text-xs font-semibold uppercase hover:bg-black hover:text-white">
          View all
        </Link>
      </div>
      <ProductCarousel products={products} label={title} />
    </section>
  );
}

export default async function HomePage() {
  // Settings first: it also sets the currency label the product cards use.
  const settings = await getSettings();
  const [banners, categories, featured, season, latest, popular, offers, reviews] = await Promise.all([
    getHomeBanners(),
    listCategories(),
    shelf({ featured: true }),
    shelf({ currentSeason: true }),
    shelf({ sort: "newest" }),
    shelf({ popular: true, sort: "best-selling" }),
    shelf({ onSale: true }),
    listPublishedReviews(),
  ]);

  const [hero] = banners("hero");
  const tiles = banners("category");
  const posters = (placement: "promo_season" | "promo_national" | "promo_custom") =>
    banners(placement).map((banner) => (
      <div key={banner.id} className="mt-10">
        <BannerView banner={banner} />
      </div>
    ));
  const heroProducts = await Promise.all(HERO_PRODUCTS.map((id) => getProductBySlugOrId(id, true)));
  const chat = whatsappLink(settings.whatsappNumber, `Hello ${settings.shopName}, I would like to order a jersey.`);

  return (
    <>
      {/* A visible hero banner takes the locker hero's place. */}
      {hero ? (
        <>
          {!hero.title && <h1 className="sr-only">{settings.heroTitle}</h1>}
          <BannerView banner={hero} heading="h1" />
        </>
      ) : (
        <LockerHero eyebrow={settings.shopName} heading={settings.heroTitle} products={heroProducts} />
      )}

      {featured.length > 0 && (
        <section className="wrap pt-3">
          <h2 className="sr-only">Featured jerseys</h2>
          <ProductCarousel products={featured} label="Featured jerseys" />
        </section>
      )}

      {(tiles.length > 0 || categories.length > 0) && (
        <section className="wrap pt-12">
          <h2 className="section-title mb-6 text-center">Shop by Category</h2>
          {/* One large banner and two small ones beside it; they stack on phones. */}
          {tiles.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-3">
              {tiles.map((banner, i) => (
                <li key={banner.id} className={i === 0 ? "sm:col-span-2 sm:row-span-2" : undefined}>
                  <BannerView banner={banner} />
                </li>
              ))}
            </ul>
          )}
          {categories.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-3">
              {categories.map((category) => (
                <li key={category.id} className="flex grow basis-72">
                  <Link href={`/shop?category=${category.slug}`} className="group flex flex-1 items-center justify-between gap-3 border border-black px-5 py-4 transition-colors hover:bg-black hover:text-white">
                    <span className="text-sm font-bold whitespace-nowrap uppercase">{category.name}</span>
                    <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="mt-12" />

      {posters("promo_season")}
      <Shelf title="Current Season" products={season} href="/shop?season=current" />
      {posters("promo_national")}
      <Shelf title="Latest Arrivals" products={latest} href="/shop?sort=newest" />

      <Shelf title="Fans Favourites" products={popular} href="/shop?sort=best-selling" />
      <Shelf title="Special Offers" products={offers} href="/shop?sale=1" />
      {posters("promo_custom")}

      <section className="wrap pt-12 text-center">
        <h2 className="section-title">Frequently Asked Questions</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm">
          Everything you need to know about ordering jerseys in bulk for your team, school or company, from the first request to delivery. Still unsure? Message us and we will help.
        </p>
        {settings.instagramUrl && (
          <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="mt-3 inline-block">
            <InstagramIcon className="size-7" />
          </a>
        )}
        <Faq />
      </section>

      <div className="mt-12">
        <HomeReviews reviews={reviews} chat={chat} />
      </div>

      <section className="wrap pt-10">
        <div className="flex flex-col items-center justify-between gap-4 bg-[#0b3d2e] p-6 text-center text-white sm:flex-row sm:text-left">
          <div>
            <h2 className="text-xl font-bold uppercase sm:text-2xl">Order or ask on WhatsApp</h2>
            <p className="mt-1 text-sm text-white/80">Planning a bulk order? Send your quantity, sizes and custom names or logos, and we will reply with a price and timeline.</p>
          </div>
          {chat ? (
            <a href={chat} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-2 bg-[#25d366] px-6 py-3 text-sm font-bold text-black uppercase">
              <WhatsAppIcon className="size-5" /> Chat with us
            </a>
          ) : (
            <p className="shrink-0 text-sm font-semibold">WhatsApp number coming soon</p>
          )}
        </div>
      </section>

      {(settings.leagues.length > 0 || settings.companies.length > 0) && (
        <section className="wrap space-y-8 py-10 text-center">
          <h2 className="text-xl font-bold tracking-wide uppercase sm:text-2xl">Leagues &amp; Companies We Work With</h2>
          <LogoWall items={[...settings.leagues.map((l) => ({ ...l, href: `/shop?league=${l.slug}` })), ...settings.companies]} />
        </section>
      )}

      {banners("strip").map((banner) => (
        <BannerView key={banner.id} banner={banner} />
      ))}
    </>
  );
}

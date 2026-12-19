import Link from "next/link";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

export type BannerContent = {
  placement: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  desktopImage: string;
  mobileImage: string;
  focus: number;
};

const button =
  "inline-block bg-white px-7 py-2.5 text-sm font-semibold text-black uppercase transition-colors hover:bg-brand hover:text-white";

/** The phone picture on narrow screens when there is one, otherwise the desktop picture. */
function Picture({ banner, sizes, priority }: { banner: BannerContent; sizes: string; priority?: boolean }) {
  const { desktopImage, mobileImage, focus, title } = banner;
  const crop = "object-[var(--focus)_50%] @[640px]:object-center";
  if (!desktopImage) return <ProductImage src={null} alt="" />;
  return (
    <span style={{ "--focus": `${focus}%` } as React.CSSProperties}>
      {mobileImage && <ProductImage src={mobileImage} alt={title} sizes="100vw" priority={priority} quality={90} className="@[640px]:hidden" />}
      <ProductImage src={desktopImage} alt={mobileImage ? "" : title} sizes={sizes} priority={priority} quality={90} className={cn(crop, mobileImage && "hidden @[640px]:block")} />
    </span>
  );
}

/**
 * One homepage banner, also used for the preview in Admin. Layout follows the width of the banner
 * itself, not the screen, so a narrow preview shows the phone layout.
 */
export function BannerView({ banner, heading: Heading = "h2" }: { banner: BannerContent; heading?: "h1" | "h2" }) {
  const { placement, title, subtitle, ctaText, ctaHref } = banner;

  if (placement === "category") {
    const picture = (
      // eslint-disable-next-line @next/next/no-img-element -- already sized banner art, and admin preview
      <img src={banner.mobileImage || banner.desktopImage || undefined} alt={title} className="h-full w-full object-cover @[640px]:hidden" />
    );
    const wide = (
      // eslint-disable-next-line @next/next/no-img-element -- see above
      <img src={banner.desktopImage || undefined} alt={title} loading="lazy" className="hidden h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] @[640px]:block" />
    );
    const inner = banner.mobileImage ? <>{picture}{wide}</> : (
      // eslint-disable-next-line @next/next/no-img-element -- see above
      <img src={banner.desktopImage || undefined} alt={title} loading="lazy" className="aspect-[1376/768] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
    );
    return ctaHref ? (
      <Link href={ctaHref} className="group @container block h-full overflow-hidden bg-[#f2f2f2]">{inner}</Link>
    ) : (
      <div className="@container h-full overflow-hidden bg-[#f2f2f2]">{inner}</div>
    );
  }

  if (placement === "strip") {
    const content = <Picture banner={banner} sizes="100vw" />;
    return (
      <div className="@container">
        <div className="relative h-40 @[640px]:aspect-[1440/477] @[640px]:h-auto">
          {ctaHref ? <Link href={ctaHref} aria-label={title || "Open"}>{content}</Link> : content}
        </div>
      </div>
    );
  }

  const hero = placement === "hero";
  const hasText = Boolean(title || subtitle || (ctaText && ctaHref));
  return (
    <div className="@container">
      <section className={cn("relative flex min-h-[420px] items-end overflow-hidden bg-black text-white @[640px]:min-h-0", hero ? "@[640px]:aspect-[1440/714]" : "@[640px]:aspect-[12/5] @[640px]:items-center")}>
        <Picture banner={banner} sizes="100vw" priority={hero} />
        {!hasText && ctaHref && <Link href={ctaHref} aria-label="Open" className="absolute inset-0" />}
        {hasText && (
          <>
            <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 to-transparent", hero ? "@[640px]:from-black/50" : "@[640px]:hidden")} />
            <div className={cn("relative px-3 pb-6 @[640px]:px-[max(1.5rem,(100cqw-80rem)/2+1.5rem)]", hero ? "w-full @[640px]:pb-[1.5cqw]" : "@[640px]:w-[calc(42%+max(0px,(100%-80rem)/2))] @[640px]:pr-0 @[640px]:pb-0")}>
              {subtitle && <p className="text-xs font-semibold tracking-[0.25em] uppercase @[640px]:text-sm">{subtitle}</p>}
              {title && (
                <Heading className={cn("mt-2 font-extrabold uppercase drop-shadow-lg", hero ? "text-[clamp(2.5rem,7cqw,6.75rem)] leading-[1.02]" : "max-w-[8em] text-[clamp(1.9rem,4.6cqw,4.5rem)] leading-[1.05]")}>
                  {title}
                </Heading>
              )}
              {ctaText && ctaHref && <Link href={ctaHref} className={`${button} mt-4`}>{ctaText}</Link>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

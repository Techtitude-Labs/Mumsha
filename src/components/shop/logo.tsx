import { cn } from "@/lib/utils";

/** The uploaded logo, or a white badge with the shop name when there is none. */
export function Logo({
  shopName,
  logoUrl,
  className,
}: {
  shopName: string;
  logoUrl: string;
  className?: string;
}) {
  const [first, ...rest] = shopName.split(" ");
  // The image keeps its own shape: set the height and the width follows.
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- small, already optimised upload
    return <img src={logoUrl} alt={shopName} className={cn("w-auto object-contain", className)} />;
  }
  return (
    <span className={cn("flex aspect-square flex-col items-center justify-center overflow-hidden bg-white", className)}>
        <svg viewBox="0 0 100 100" role="img" aria-label={shopName} className="size-full">
          <text x="50" y={rest.length ? 48 : 58} textAnchor="middle" fontSize="24" fontWeight="800" fontStyle="italic" fill="#0a0a0a" textLength={first.length > 5 ? 86 : undefined} lengthAdjust="spacingAndGlyphs">
            {first.toUpperCase()}
          </text>
          {rest.length > 0 && (
            <text x="50" y="72" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0a0a0a" textLength={rest.join(" ").length > 6 ? 82 : undefined} lengthAdjust="spacingAndGlyphs">
              {rest.join(" ").toUpperCase()}
            </text>
          )}
        </svg>
    </span>
  );
}

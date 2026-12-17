import { Quote, Star } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

type Review = { id: number; rating: number; comment: string; customerName: string; location: string | null };

// Shown only until the first real review is published. Clearly marked, so nobody takes them for real customers.
const SAMPLES: Review[] = [1, 2, 3].map((n) => ({
  id: -n,
  rating: 5,
  comment: "Your customer’s words about the jersey will appear here.",
  customerName: "Customer name",
  location: "Town",
}));

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn("flex gap-0.5", className)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden="true" className={i < Math.round(rating) ? "size-4 fill-amber-400 text-amber-400" : "size-4 fill-current text-current opacity-20"} />
      ))}
    </span>
  );
}

export function HomeReviews({ reviews, chat }: { reviews: Review[]; chat: string | null }) {
  const sample = reviews.length === 0;
  const items = sample ? SAMPLES : reviews;
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);

  return (
    <section aria-labelledby="home-reviews" className="bg-black py-12 text-white">
      <div className="wrap">
        <div className="mb-8 flex flex-col items-center text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-white/60 uppercase">Reviews</p>
          <h2 id="home-reviews" className="mt-2 text-3xl font-extrabold uppercase sm:text-5xl">What Customers Say</h2>
          {!sample && (
            <p className="mt-3 flex items-center gap-2 text-sm">
              <Stars rating={average} />
              <span className="font-bold">{average.toFixed(1)}</span>
              <span className="text-white/60">average of the latest reviews</span>
            </p>
          )}
        </div>

        {/* Swipes sideways on phones, a grid on wider screens. */}
        <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
          {items.map((review) => (
            <li key={review.id} className="relative flex w-[82%] shrink-0 snap-center flex-col rounded-2xl bg-white p-6 text-black sm:w-auto">
              <Quote aria-hidden="true" strokeWidth={0} className="absolute top-5 right-5 size-9 fill-black" />
              <Stars rating={review.rating} />
              {sample && <span className="mt-3 self-start rounded-full border border-dashed border-black/40 px-2 py-0.5 text-[10px] font-bold uppercase">Sample</span>}
              <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed">{review.comment}</blockquote>
              <p className="mt-5 flex items-center gap-3 border-t pt-4">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black text-sm font-bold text-white uppercase">
                  {review.customerName.charAt(0)}
                </span>
                <span className="text-sm leading-tight">
                  <span className="block font-bold">{review.customerName}</span>
                  {review.location && <span className="text-xs text-black/60">{review.location}</span>}
                </span>
              </p>
            </li>
          ))}
        </ul>

        {chat && (
          <p className="mt-8 text-center">
            <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white px-6 py-2.5 text-sm font-bold uppercase transition-colors hover:bg-white hover:text-black">
              <WhatsAppIcon className="size-4" /> Share your review
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

import { WhatsAppIcon } from "@/components/icons";
import { type Review, ReviewSlider, Stars } from "./review-slider";

// Shown only until the first real review is published. Clearly marked, so nobody takes them for real customers.
const SAMPLES: Review[] = [1, 2, 3].map((n) => ({
  id: -n,
  rating: 5,
  comment: "Your customer’s words about the jersey will appear here.",
  customerName: "Customer name",
  location: "Town",
}));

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

        <ReviewSlider items={items} sample={sample} />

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

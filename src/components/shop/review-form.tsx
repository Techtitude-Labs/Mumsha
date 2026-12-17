"use client";

import { Loader2, Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { honeypotProps, input, sendForm, submitButton } from "./forms";

export function ReviewForm({ productId }: { productId: number }) {
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) return setError("Choose a star rating.");
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await sendForm("/api/reviews", {
        productId,
        rating,
        customerName: data.get("customerName"),
        location: data.get("location"),
        comment: data.get("comment"),
        website: data.get("website"),
      });
      setSent(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p role="status" className="mt-5 border-t pt-4 font-semibold">Thank you. Your review will show here once we have checked it.</p>;

  return (
    <form onSubmit={submit} className="mt-5 space-y-3 border-t pt-4">
      <h3 className="text-sm font-bold uppercase">Write a review</h3>
      <fieldset>
        <legend className="sr-only">Star rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-0.5 focus-within:outline focus-within:outline-2">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="sr-only" />
              <Star aria-hidden="true" className={cn("size-6", n <= rating ? "fill-black text-black" : "text-black/30")} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block font-semibold">
          Your name
          <input name="customerName" required minLength={2} maxLength={60} autoComplete="name" className={input} />
        </label>
        <label className="block font-semibold">
          Town (optional)
          <input name="location" maxLength={60} className={input} />
        </label>
      </div>
      <label className="block font-semibold">
        Your review
        <textarea name="comment" required minLength={5} maxLength={500} rows={3} className={input} />
      </label>
      <input {...honeypotProps} />
      {error && <p role="alert" className="font-semibold text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className={submitButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} Send review
      </button>
    </form>
  );
}

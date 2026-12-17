import type { Metadata } from "next";
import { SavedView } from "@/components/shop/saved-view";

export const metadata: Metadata = { title: "Saved Jerseys", robots: { index: false } };

export default function SavedPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-6 pb-12 font-shop sm:px-6">
      <h1 className="mb-4 text-base font-bold uppercase">Saved Jerseys</h1>
      <SavedView />
    </div>
  );
}

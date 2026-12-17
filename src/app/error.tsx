"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-xl font-bold uppercase">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p>
      <button type="button" onClick={() => retry()} className="mt-6 bg-brand px-6 py-3 text-sm font-semibold text-white uppercase">
        Try again
      </button>
    </div>
  );
}

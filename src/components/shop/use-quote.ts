"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuoteLine } from "@/lib/types";
import type { CartItem } from "./cart-store";

type State = { signature: string; lines: QuoteLine[]; error: string };

/** Fetches live names, prices and stock for the cart's choices. */
export function useQuote(items: CartItem[]) {
  const signature = items.length ? JSON.stringify(items) : "";
  const [state, setState] = useState<State>({ signature: "", lines: [], error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!signature) return;
    const controller = new AbortController();
    fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: JSON.parse(signature) }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setState({ signature, lines: data.lines, error: "" });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({ signature, lines: [], error: "We could not load your cart. Check your connection and try again." });
      });
    return () => controller.abort();
  }, [signature, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const loading = signature !== "" && state.signature !== signature;
  const lines = signature ? state.lines : [];

  return {
    lines,
    loading,
    error: loading ? "" : state.error,
    subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    hasProblem: lines.some((line) => line.problem),
    retry,
  };
}

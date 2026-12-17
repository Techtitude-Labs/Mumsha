"use client";

import { setCurrency } from "@/lib/format";

/** Gives the browser the currency label from Settings before any price is drawn. */
export function CurrencyLabel({ currency }: { currency: string }) {
  setCurrency(currency);
  return null;
}

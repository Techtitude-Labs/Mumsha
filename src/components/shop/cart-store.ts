"use client";

import { useSyncExternalStore } from "react";
import { MAX_CART_LINES, MAX_QUANTITY_PER_LINE } from "@/lib/constants";

// The cart lives in localStorage so it survives refreshes. It only remembers choices;
// prices and stock always come from the server.

export type CartItem = {
  productId: number;
  sizeId: number;
  color: string;
  quantity: number;
};

const CART_KEY = "jersey-cart-v1";
const BUY_NOW_KEY = "jersey-buy-now-v1";
const EMPTY: CartItem[] = [];

export const itemKey = (item: Pick<CartItem, "productId" | "sizeId" | "color">) =>
  `${item.productId}:${item.sizeId}:${item.color}`;

function isItem(value: unknown): value is CartItem {
  const v = value as CartItem;
  return (
    !!v &&
    Number.isInteger(v.productId) &&
    Number.isInteger(v.sizeId) &&
    typeof v.color === "string" &&
    Number.isInteger(v.quantity) &&
    v.quantity >= 1 &&
    v.quantity <= MAX_QUANTITY_PER_LINE
  );
}

function parse(raw: string | null): CartItem[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isItem).slice(0, MAX_CART_LINES) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function createStore(key: string, storage: () => Storage) {
  const listeners = new Set<() => void>();
  let raw: string | null = null;
  let cached = EMPTY;

  const read = () => {
    let current: string | null = null;
    try {
      current = storage().getItem(key);
    } catch {}
    if (current !== raw) {
      raw = current;
      cached = parse(current);
    }
    return cached;
  };

  const write = (items: CartItem[]) => {
    try {
      storage().setItem(key, JSON.stringify(items));
    } catch {}
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener); // keeps other tabs in step
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };

  return { read, write, subscribe };
}

const cart = createStore(CART_KEY, () => window.localStorage);
const buyNow = createStore(BUY_NOW_KEY, () => window.sessionStorage);

const clamp = (quantity: number) => Math.min(Math.max(1, quantity), MAX_QUANTITY_PER_LINE);

function addTo(items: CartItem[], item: CartItem): CartItem[] {
  const existing = items.find((i) => itemKey(i) === itemKey(item));
  if (existing) {
    return items.map((i) => (i === existing ? { ...i, quantity: clamp(i.quantity + item.quantity) } : i));
  }
  return [...items, { ...item, quantity: clamp(item.quantity) }].slice(-MAX_CART_LINES);
}

export const cartActions = {
  add: (item: CartItem) => cart.write(addTo(cart.read(), item)),
  remove: (key: string) => cart.write(cart.read().filter((i) => itemKey(i) !== key)),
  setQuantity: (key: string, quantity: number) =>
    cart.write(cart.read().map((i) => (itemKey(i) === key ? { ...i, quantity: clamp(quantity) } : i))),
  changeSize: (key: string, sizeId: number) => {
    const items = cart.read();
    const current = items.find((i) => itemKey(i) === key);
    if (!current || current.sizeId === sizeId) return;
    const moved = { ...current, sizeId };
    const rest = items.filter((i) => i !== current);
    // Merges with an existing line of the new size, otherwise keeps its place.
    cart.write(
      rest.some((i) => itemKey(i) === itemKey(moved))
        ? addTo(rest, moved)
        : items.map((i) => (i === current ? moved : i)),
    );
  },
  clear: () => cart.write([]),
  startBuyNow: (item: CartItem) => buyNow.write([item]),
  clearBuyNow: () => buyNow.write([]),
};

export const useCart = () => useSyncExternalStore(cart.subscribe, cart.read, () => EMPTY);
export const useBuyNow = () => useSyncExternalStore(buyNow.subscribe, buyNow.read, () => EMPTY);

const noop = () => () => {};
/** False during server rendering and hydration, true once the browser's cart can be read. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

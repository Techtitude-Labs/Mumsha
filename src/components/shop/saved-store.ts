"use client";

import { useSyncExternalStore } from "react";

// Jerseys the visitor marked with the heart. Kept in their own browser: there are no accounts.

const KEY = "jersey-saved-v1";
const MAX_SAVED = 40;
const EMPTY: number[] = [];
const listeners = new Set<() => void>();

let raw: string | null = null;
let cached = EMPTY;

function read(): number[] {
  let current: string | null = null;
  try {
    current = window.localStorage.getItem(KEY);
  } catch {}
  if (current !== raw) {
    raw = current;
    try {
      const data: unknown = JSON.parse(current ?? "[]");
      cached = Array.isArray(data) ? data.filter((id) => Number.isInteger(id)).slice(0, MAX_SAVED) : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function toggleSaved(id: number) {
  const ids = read();
  const next = ids.includes(id) ? ids.filter((i) => i !== id) : [id, ...ids].slice(0, MAX_SAVED);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((listener) => listener());
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => EMPTY);

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export async function api<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch only throws when no reply came back at all, with a message such as "Failed to fetch".
    throw new Error("Could not reach the server, so your change may not be saved. Check your connection, reload the page and try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    // A full navigation clears any stale admin screens.
    window.location.assign("/admin/login");
  }
  if (!response.ok) throw new Error(data.error || "The request failed. Please try again.");
  return data as T;
}

/** Runs a change, shows the outcome and reloads the server data on screen. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>, success: string): Promise<boolean> {
    setBusy(true);
    try {
      await work();
      toast.success(success);
      router.refresh();
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}

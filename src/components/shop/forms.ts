export const input = "mt-1 w-full border border-input bg-white px-3 py-2 text-sm font-normal text-black outline-black";
export const submitButton = "flex h-11 w-full items-center justify-center gap-2 bg-black text-sm font-bold text-white uppercase disabled:opacity-60";

/** Sends a public form. Throws with the server's explanation when it is refused. */
export async function sendForm(url: string, body: unknown): Promise<void> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (response.ok) return;
  const data = await response.json().catch(() => ({}));
  throw new Error(data.error || "Could not send. Please try again.");
}

/** Out of sight for people; programs that fill in every field get refused. */
export const honeypotProps = {
  name: "website",
  tabIndex: -1,
  autoComplete: "off",
  "aria-hidden": true,
  className: "absolute -left-[9999px] size-px opacity-0",
} as const;

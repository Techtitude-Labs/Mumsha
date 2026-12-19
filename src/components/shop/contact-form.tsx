"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { honeypotProps, input, sendForm, submitButton } from "./forms";

const label = "block text-sm font-semibold";

/** A general enquiry. It arrives in the admin's bulk order requests. */
export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    setBusy(true);
    setError("");
    try {
      await sendForm("/api/contact", {
        customerName: value("customerName"),
        organisation: value("organisation"),
        email: value("email").trim(),
        phone: value("phone"),
        subject: value("subject"),
        quantity: Number(value("quantity")),
        message: value("message"),
        website: value("website"),
      });
      setSent(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="space-y-2 text-sm">
        <p className="font-semibold">Thank you. Your message has been sent.</p>
        <p className="text-muted-foreground">We will contact you soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Your name
          <input name="customerName" required minLength={2} maxLength={100} autoComplete="name" className={input} />
        </label>
        <label className={label}>
          Business or team (optional)
          <input name="organisation" maxLength={100} autoComplete="organization" className={input} />
        </label>
        <label className={label}>
          Email
          <input name="email" type="email" required maxLength={150} autoComplete="email" className={input} />
        </label>
        <label className={label}>
          WhatsApp or phone number
          <input name="phone" type="tel" required maxLength={25} autoComplete="tel" placeholder="077 123 4567" className={input} />
        </label>
        <label className={label}>
          What do you need?
          <input name="subject" required minLength={2} maxLength={100} placeholder="Team jerseys, polo t-shirts…" className={input} />
        </label>
        <label className={label}>
          How many pieces?
          <input name="quantity" type="number" required min={1} max={100000} inputMode="numeric" className={input} />
        </label>
      </div>
      <label className={`${label} flex flex-1 flex-col`}>
        Message
        <textarea name="message" rows={4} required maxLength={1000} className={`${input} flex-1`} />
      </label>
      <input {...honeypotProps} />
      <p className="text-xs text-muted-foreground">We use these details only to answer your request.</p>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className={submitButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} Send message
      </button>
    </form>
  );
}

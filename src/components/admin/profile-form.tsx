"use client";

import { useState } from "react";
import { api, useAction } from "./client";
import { field, Panel, primaryButton } from "./ui";

export function ProfileForm({ initialName }: { initialName: string }) {
  const { busy, run } = useAction();
  const [name, setName] = useState(initialName);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", again: "" });
  const [mismatch, setMismatch] = useState(false);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    const { currentPassword, newPassword, again } = passwords;
    setMismatch(newPassword !== again);
    if (newPassword !== again) return;
    const ok = await run(() => api("/api/admin/profile", "POST", { currentPassword, newPassword }), "Password changed");
    if (ok) setPasswords({ currentPassword: "", newPassword: "", again: "" });
  }

  const secret = (key: keyof typeof passwords, label: string, autoComplete: string) => (
    <label className="block text-sm font-semibold">
      {label}
      <input type="password" required minLength={key === "currentPassword" ? 1 : 10} maxLength={200} autoComplete={autoComplete} value={passwords[key]} onChange={(e) => setPasswords((p) => ({ ...p, [key]: e.target.value }))} className={field} />
    </label>
  );

  return (
    <>
      <Panel title="Your name">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run(() => api("/api/admin/profile", "PATCH", { name }), "Name saved");
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <label className="block flex-1 text-sm font-semibold">
            Shown in the top bar
            <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
          <button type="submit" disabled={busy} className={primaryButton}>Save</button>
        </form>
      </Panel>
      <Panel title="Change password">
        <form onSubmit={changePassword} className="max-w-sm space-y-3">
          {secret("currentPassword", "Current password", "current-password")}
          {secret("newPassword", "New password (at least 10 characters)", "new-password")}
          {secret("again", "Repeat the new password", "new-password")}
          {mismatch && <p role="alert" className="text-sm font-semibold text-destructive">The new passwords do not match.</p>}
          <button type="submit" disabled={busy} className={primaryButton}>Change password</button>
        </form>
      </Panel>
    </>
  );
}

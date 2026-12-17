"use client";

import { Trash2 } from "lucide-react";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { dangerButton } from "./ui";

export function MediaDelete({ id, name }: { id: number; name: string }) {
  const { busy, run } = useAction();
  return (
    <ConfirmButton
      title="Delete this picture?"
      message={`${name} will be removed from the database. This cannot be undone.`}
      onConfirm={() => run(() => api(`/api/admin/media/${id}`, "DELETE"), "Picture deleted")}
      className={dangerButton}
      disabled={busy}
      aria-label={`Delete ${name}`}
    >
      <Trash2 className="size-3.5" /> Delete
    </ConfirmButton>
  );
}

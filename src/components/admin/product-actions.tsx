"use client";

import Link from "next/link";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { dangerButton, smallButton } from "./ui";

export function ProductActions({ id, name, isActive }: { id: number; name: string; isActive: boolean }) {
  const { busy, run } = useAction();
  const url = `/api/products/${id}`;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Link href={`/admin/products/${id}`} className={smallButton}>Edit</Link>
      <button type="button" disabled={busy} onClick={() => run(() => api(url, "PATCH", { isActive: !isActive }), isActive ? "Product hidden" : "Product shown")} className={smallButton}>
        {isActive ? "Deactivate" : "Activate"}
      </button>
      <ConfirmButton title="Delete product?" message={`"${name}" will leave the shop. Past orders and requests keep their details.`} disabled={busy} onConfirm={() => run(() => api(url, "DELETE"), "Product deleted")} className={dangerButton}>
        Delete
      </ConfirmButton>
    </span>
  );
}

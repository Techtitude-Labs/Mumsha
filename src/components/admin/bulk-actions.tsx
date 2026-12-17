"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BULK_STATUSES, type BulkStatus } from "@/lib/constants";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { Panel, dangerButton, field, primaryButton } from "./ui";

export function BulkActions({ id, status, adminNote, customerName }: { id: number; status: BulkStatus; adminNote: string; customerName: string }) {
  const router = useRouter();
  const { busy, run } = useAction();
  const [note, setNote] = useState(adminNote);
  const url = `/api/bulk-requests/${id}`;

  async function remove() {
    if (await run(() => api(url, "DELETE"), "Request deleted")) router.push("/admin/bulk-requests");
  }

  return (
    <Panel title="Follow up">
      <label className="block text-sm font-semibold">
        Status
        <select value={status} disabled={busy} onChange={(e) => run(() => api(url, "PATCH", { status: e.target.value }), "Status updated")} className={`${field} capitalize`}>
          {BULK_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm font-semibold">
        Internal notes (never shown to the customer)
        <textarea rows={5} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => run(() => api(url, "PATCH", { adminNote: note }), "Notes saved")} className={primaryButton}>
          Save notes
        </button>
        <ConfirmButton title="Delete request?" message={`The request from ${customerName} will be removed for good.`} disabled={busy} onConfirm={remove} className={`${dangerButton} ml-auto`}>
          Delete request
        </ConfirmButton>
      </div>
    </Panel>
  );
}

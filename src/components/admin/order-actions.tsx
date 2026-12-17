"use client";

import { useState } from "react";
import {
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
  STATUS_TRANSITIONS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import { api, useAction } from "./client";
import { field, outlineButton, Panel, primaryButton } from "./ui";

const ACTION_LABELS: Record<OrderStatus, string> = {
  pending: "Mark pending",
  confirmed: "Accept (confirm) order",
  processing: "Start processing",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
};

export function OrderActions({
  id,
  status,
  paymentStatus,
  paymentReference,
  adminNote,
}: {
  id: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  adminNote: string;
}) {
  const { busy, run } = useAction();
  const [payment, setPayment] = useState(paymentStatus);
  const [reference, setReference] = useState(paymentReference);
  const [note, setNote] = useState(adminNote);
  const url = `/api/orders/${id}`;
  const next = STATUS_TRANSITIONS[status];

  function changeStatus(target: OrderStatus) {
    if (target === "cancelled" && !window.confirm("Cancel this order?")) return;
    run(() => api(url, "PATCH", { status: target }), `Order is now ${target}`);
  }

  return (
    <div className="space-y-4">
      <Panel title="Order status">
        {next.length === 0 ? (
          <p className="text-sm text-muted-foreground">This order is {status}. No further changes.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {next.map((target, index) => (
              <button
                key={target}
                type="button"
                disabled={busy}
                onClick={() => changeStatus(target)}
                className={
                  target === "cancelled" ? `${outlineButton} text-destructive` : index === 0 ? primaryButton : outlineButton
                }
              >
                {ACTION_LABELS[target]}
              </button>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Payment">
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => api(url, "PATCH", { paymentStatus: payment, paymentReference: reference }), "Payment updated");
          }}
        >
          <label className="block text-sm font-semibold">
            Payment status
            <select value={payment} onChange={(e) => setPayment(e.target.value as PaymentStatus)} className={field}>
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{PAYMENT_STATUS_LABELS[s]}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Bank slip / receipt reference
            <input value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} className={field} />
          </label>
          <button type="submit" disabled={busy} className={outlineButton}>Save payment</button>
        </form>
      </Panel>

      <Panel title="Private note">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run(() => api(url, "PATCH", { adminNote: note }), "Note saved");
          }}
        >
          <textarea aria-label="Private note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
          <button type="submit" disabled={busy} className={`${outlineButton} mt-2`}>Save note</button>
        </form>
      </Panel>
    </div>
  );
}

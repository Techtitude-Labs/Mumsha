"use client";

import { AlertDialog } from "radix-ui";
import { outlineButton, primaryButton } from "./ui";

/** A button that asks before doing something that cannot be undone. */
export function ConfirmButton({
  title,
  message,
  action = "Delete",
  onConfirm,
  children,
  ...button
}: {
  title: string;
  message: string;
  action?: string;
  onConfirm: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger type="button" {...button}>
        {children}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 bg-white p-5 shadow-2xl">
          <AlertDialog.Title className="text-base font-bold uppercase">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">{message}</AlertDialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialog.Cancel className={outlineButton}>Cancel</AlertDialog.Cancel>
            <AlertDialog.Action className={primaryButton} onClick={onConfirm}>
              {action}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

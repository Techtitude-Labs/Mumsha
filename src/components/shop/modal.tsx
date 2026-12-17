"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";

/** A centred dialog that scrolls when the screen is short. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92svh] w-[min(34rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-white p-5 text-left text-black shadow-2xl sm:p-6">
          <Dialog.Title className="pr-8 text-lg font-bold uppercase">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 mb-4 text-sm text-muted-foreground">{description}</Dialog.Description>
          {children}
          <Dialog.Close aria-label="Close" className="absolute top-3 right-3 p-2">
            <X className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

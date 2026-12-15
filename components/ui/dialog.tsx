'use client';
import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Button} from './button';

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = 'Lanjutkan',
  busy = false
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[3px] border border-[#e8e2d9] bg-white p-6 shadow-xl">
          <Dialog.Title className="text-xl font-semibold text-[#1c1917]">{title}</Dialog.Title>
          <Dialog.Description className="my-4 text-sm text-[#57504a]">{description}</Dialog.Description>
          {children}
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button type="button" variant="outline" disabled={busy}>Batal</Button>
            </Dialog.Close>
            <Button type="button" onClick={onConfirm} disabled={busy}>{busy ? 'Memproses…' : confirmLabel}</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

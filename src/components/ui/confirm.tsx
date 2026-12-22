'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Button } from '.';

/** Botón que pide confirmación antes de una acción que no se deshace. */
export function ConfirmButton({ label, title, children, confirm, onConfirm, variant = 'danger', size = 'md', disabled }: {
  label: ReactNode; title: string; children: ReactNode; confirm: string; onConfirm: () => void;
  variant?: 'danger' | 'secondary'; size?: 'md' | 'sm'; disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <Button variant={variant} size={size} disabled={disabled} onClick={() => dialog.current?.showModal()}>{label}</Button>
      <dialog ref={dialog} aria-labelledby={id} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-card p-6 text-left text-ink backdrop:bg-black/60">
        <h2 id={id} className="text-xl">{title}</h2>
        <div className="mt-2 text-sm text-soft">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>Volver</Button>
          <Button variant="danger" onClick={() => { dialog.current?.close(); onConfirm(); }}>{confirm}</Button>
        </div>
      </dialog>
    </>
  );
}

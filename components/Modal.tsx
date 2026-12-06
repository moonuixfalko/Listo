"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconClose } from "./icons";

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  wide?: boolean;
};

export default function Modal({ open, onClose, label, children, wide = false }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // `onClose` sering berupa fungsi baru tiap render; simpan di ref supaya efek
  // di bawah hanya berjalan saat modal dibuka, bukan tiap ketikan di dalamnya
  // (kalau tidak, fokus loncat ke tombol tutup dan input cuma bisa diisi sehuruf).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-espresso-deep/70 backdrop-blur-sm">
      <div
        className="flex min-h-full items-start justify-center px-3 py-6 md:px-8 md:py-12"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className={`relative w-full ${
            wide ? "max-w-[1180px]" : "max-w-[720px]"
          } animate-fade bg-paper text-ink shadow-[0_40px_120px_-50px_rgba(18,10,5,0.8)]`}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-paper/85 text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/40 hover:bg-paper"
          >
            <IconClose className="h-4 w-4" />
          </button>

          {children}
        </div>
      </div>
    </div>
  );
}

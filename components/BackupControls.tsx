"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { IconDownload, IconUpload } from "./icons";

type RestoreResponse = {
  ok: boolean;
  message?: string;
  items?: number;
  images?: number;
};

export default function BackupControls() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const body = new FormData();
      body.append("backup", file);

      const response = await fetch("/api/backup", { method: "POST", body });
      const payload = (await response.json()) as RestoreResponse;

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message ?? "Gagal memulihkan cadangan.");
      }

      setMessage(
        `Dipulihkan: ${payload.items ?? 0} barang, ${payload.images ?? 0} foto. Memuat ulang…`,
      );
      window.setTimeout(() => window.location.reload(), 900);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memulihkan cadangan.");
      setBusy(false);
    }
  };

  return (
    <section aria-label="Cadangan data">
      <p className="font-display italic text-[13px] text-cream/55">Backup</p>

      <div className="mt-3 space-y-1.5">
        <a
          href="/api/backup?format=zip"
          className="flex items-center gap-2 font-sans text-[12px] text-cream/70 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-cream"
        >
          <IconDownload className="h-3.5 w-3.5" />
          Ekspor ZIP (data + foto)
        </a>
        <a
          href="/api/backup?format=json"
          className="flex items-center gap-2 font-sans text-[12px] text-cream/70 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-cream"
        >
          <IconDownload className="h-3.5 w-3.5" />
          Ekspor JSON (data saja)
        </a>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex items-center gap-2 font-sans text-[12px] text-cream/70 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-cream disabled:opacity-60"
        >
          <IconUpload className="h-3.5 w-3.5" />
          {busy ? "Memulihkan…" : "Impor cadangan"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".zip,.json,application/zip,application/json"
        onChange={onFile}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />

      {message ? (
        <p role="status" className="mt-2 font-sans text-[11px] text-tan">
          {message}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 font-sans text-[11px] text-tan-deep">
          {error}
        </p>
      ) : null}
    </section>
  );
}

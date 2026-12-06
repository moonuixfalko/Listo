"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { addSavingAction } from "@/app/actions";
import { formatRupiah, parseRupiah, todayISO } from "@/lib/money";
import type { ItemDTO } from "@/lib/types";
import { IconPlus } from "./icons";

export default function QuickAdd({
  item,
  mode = "card",
}: {
  item: ItemDTO;
  mode?: "card" | "modal";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(mode === "modal");
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const [savedOn, setSavedOn] = useState(todayISO());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = parseRupiah(amount);

    if (value <= 0) {
      setError("Isi nominal tabungan dulu.");
      return;
    }

    setPending(true);
    setError(null);

    const result = await addSavingAction({
      itemId: item.id,
      amount: value,
      source,
      savedOn,
    });

    setPending(false);

    if (!result.ok) {
      setError(result.message ?? "Gagal menyimpan tabungan.");
      return;
    }

    setAmount("");
    setSource("");
    setSavedOn(todayISO());
    setDone(`+${formatRupiah(value)} tercatat`);
    if (mode === "card") setOpen(false);
    router.refresh();
    window.setTimeout(() => setDone(null), 2600);
  };

  return (
    <div>
      {mode === "card" ? (
        <button
          type="button"
          onClick={() => {
            setOpen((current) => !current);
            setError(null);
          }}
          aria-expanded={open}
          className="inline-flex items-center gap-2 border-b border-ink/25 pb-1 font-sans text-[12px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60"
        >
          <IconPlus className="h-3.5 w-3.5" />
          Tambah dana
        </button>
      ) : null}

      {open ? (
        <form
          onSubmit={submit}
          className={
            mode === "card"
              ? "mt-3 border border-ink/15 bg-paper-deep/60 p-3"
              : "border border-ink/15 bg-paper-deep/50 p-4"
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2 block">
              <span className="font-sans text-[11px] text-ink-soft">Nominal</span>
              <input
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="50.000"
                className="mt-1 h-10 w-full border-b border-ink/25 bg-transparent font-sans text-[15px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none tnum"
              />
            </label>

            <label className="block">
              <span className="font-sans text-[11px] text-ink-soft">Sumber dana</span>
              <input
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="Sisa uang jajan"
                className="mt-1 h-9 w-full border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="font-sans text-[11px] text-ink-soft">Tanggal</span>
              <input
                type="date"
                value={savedOn}
                onChange={(event) => setSavedOn(event.target.value)}
                className="mt-1 h-9 w-full border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink focus:border-ochre focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-espresso px-4 py-2 font-sans text-[12px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:opacity-60"
            >
              {pending ? "Menyimpan…" : "Simpan tabungan"}
            </button>

            {mode === "card" ? (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
              >
                Batal
              </button>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-2 font-sans text-[11px] text-rust">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}

      {done ? (
        <p role="status" className="mt-2 font-sans text-[11px] text-ochre tnum">
          {done}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { formatRupiah } from "@/lib/money";
import { summarise } from "@/lib/savings";
import { useShell } from "./shell-context";
import { IconArrowUpRight, IconCoins } from "./icons";

export default function SummaryBar() {
  const { collection, summary, selection, setSimulationOpen } = useShell();

  const selectedItems = collection.items.filter((item) => selection.includes(item.id));
  const selected = summarise(selectedItems);
  const showingSelection = selection.length > 0;
  const active = showingSelection ? selected : summary;

  return (
    <section aria-label="Ringkasan finansial" className="border-y rule-ink">
      <div className="grid gap-6 py-7 md:grid-cols-[1.25fr_1fr_1fr_1fr_auto] md:items-center">
        <div>
          <p className="font-display italic text-[13px] text-ink-soft">
            {showingSelection ? "Nilai yang dipilih" : "Nilai wishlist"}
          </p>
          <p className="mt-1 font-sans text-[28px] leading-none text-ink tnum md:text-[34px]">
            {formatRupiah(active.total)}
          </p>
        </div>

        <div>
          <p className="font-sans text-[11px] text-ink-soft">Sudah tersimpan</p>
          <p className="mt-1 font-sans text-[16px] text-ink tnum">
            {formatRupiah(active.saved)}
          </p>
        </div>

        <div>
          <p className="font-sans text-[11px] text-ink-soft">Tercapai</p>
          <p className="mt-1 font-sans text-[16px] text-ink tnum">
            {active.acquired} / {active.count}
          </p>
        </div>

        <div>
          <p className="font-sans text-[11px] text-ink-soft">Masih kurang</p>
          <p className="mt-1 font-sans text-[16px] text-ink tnum">
            {formatRupiah(active.remaining)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSimulationOpen(true)}
          className="group inline-flex items-center justify-between gap-4 rounded-full bg-espresso px-5 py-3 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft md:justify-start"
        >
          <span className="inline-flex items-center gap-2">
            <IconCoins className="h-4 w-4" />
            Simulasi belanja
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream/15 transition-transform duration-500 ease-[var(--ease-listo)] group-hover:-translate-y-px group-hover:translate-x-0.5">
            <IconArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
}

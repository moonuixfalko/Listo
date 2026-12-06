"use client";

import { useEffect, useMemo, useState } from "react";
import { formatRupiah, moneyInputValue, parseRupiah } from "@/lib/money";
import {
  isAcquired,
  progressOf,
  savedTotal,
  simulatePurchases,
} from "@/lib/savings";
import Modal from "./Modal";
import PriorityBadge from "./PriorityBadge";
import { useShell } from "./shell-context";
import { IconCoins } from "./icons";

export default function SimulationModal() {
  const { collection, simulationOpen, setSimulationOpen } = useShell();

  const totalSaved = useMemo(
    () => collection.items.reduce((total, item) => total + savedTotal(item), 0),
    [collection.items],
  );

  const [budget, setBudget] = useState("");

  useEffect(() => {
    if (simulationOpen) setBudget(moneyInputValue(totalSaved));
  }, [simulationOpen, totalSaved]);

  const budgetValue = budget.trim() ? parseRupiah(budget) : 0;

  const simulation = useMemo(
    () => simulatePurchases(collection.items, budgetValue),
    [collection.items, budgetValue],
  );

  const acquiredCount = collection.items.filter((item) => isAcquired(item)).length;
  const pending = collection.items.filter((item) => !isAcquired(item));
  const cheapest = pending
    .map((item) => progressOf(item).remaining)
    .filter((value) => value > 0)
    .sort((a, b) => a - b)[0];

  return (
    <Modal
      open={simulationOpen}
      onClose={() => setSimulationOpen(false)}
      label="Simulasi prioritas belanja"
    >
      <div className="p-6 pt-14 md:p-10 md:pt-16">
        <p className="font-sans text-[11px] text-ink-soft">Pelacak anggaran</p>
        <h2 className="mt-1 font-display text-[32px] leading-none text-ink md:text-[40px]">
          Simulasi prioritas belanja
        </h2>
        <p className="mt-3 max-w-[56ch] font-sans text-[13px] leading-relaxed text-ink-soft">
          Dengan dana yang sudah terkumpul, urutan ini menunjukkan barang mana
          yang sudah bisa dibeli — prioritas tertinggi dulu, lalu harga termurah.
        </p>

        <label className="mt-6 block border-b border-ink/25 pb-2">
          <span className="font-sans text-[11px] text-ink-soft">
            Dana tersedia
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-sans text-[15px] text-ink-soft">Rp</span>
            <input
              inputMode="numeric"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              placeholder="0"
              className="w-full bg-transparent font-sans text-[30px] leading-none text-ink placeholder:text-ink-soft/50 focus:outline-none tnum md:text-[38px]"
            />
          </div>
        </label>

        <div className="mt-5 grid grid-cols-3 gap-4 border-y rule-ink py-4">
          <div>
            <p className="font-sans text-[11px] text-ink-soft">Dana</p>
            <p className="mt-1 font-sans text-[14px] text-ink tnum">
              {formatRupiah(budgetValue)}
            </p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-ink-soft">Terpakai</p>
            <p className="mt-1 font-sans text-[14px] text-ink tnum">
              {formatRupiah(simulation.spent)}
            </p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-ink-soft">Sisa dana</p>
            <p className="mt-1 font-sans text-[14px] text-ink tnum">
              {formatRupiah(simulation.leftover)}
            </p>
          </div>
        </div>

        <p className="mt-4 font-sans text-[12px] text-ink-soft tnum">
          {acquiredCount} barang sudah tercapai dari {collection.items.length}.
          {cheapest !== undefined
            ? ` Barang termurah yang belum tercapai butuh ${formatRupiah(cheapest)} lagi.`
            : ""}
        </p>

        {simulation.picks.length === 0 ? (
          <div className="mt-6 border border-dashed border-ink/20 px-5 py-8 text-center">
            <p className="font-display text-[22px] text-ink">
              Belum ada yang muat
            </p>
            <p className="mx-auto mt-2 max-w-[44ch] font-sans text-[12px] leading-relaxed text-ink-soft">
              {collection.items.length === 0
                ? "Tambahkan barang dulu agar simulasi bisa menghitung."
                : budgetValue <= 0
                  ? "Isi dana tersedia di atas untuk melihat kombinasi yang bisa dibeli."
                  : "Dana yang tersedia belum menutup satu barang pun. Tambah tabungan atau pilih barang yang lebih murah."}
            </p>
          </div>
        ) : (
          <>
            <p className="mt-6 font-display italic text-[13px] text-ink-soft">
              Kombinasi yang sudah cukup dibeli
            </p>
            <ul className="mt-2">
              {simulation.picks.map(({ item, cost }) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 border-b border-ink/10 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-display text-[18px] leading-tight text-ink">
                      {item.name}
                    </p>
                    <p className="mt-0.5 font-sans text-[11px] text-ink-soft">
                      {item.categoryName} / {item.boardName}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <PriorityBadge priority={item.priority} />
                    <p className="font-sans text-[13px] text-ink tnum">
                      {formatRupiah(cost)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-2 font-sans text-[12px] text-ink-soft tnum">
              <IconCoins className="h-4 w-4" />
              {simulation.picks.length} barang bisa dibeli · sisa{" "}
              {formatRupiah(simulation.leftover)}
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}

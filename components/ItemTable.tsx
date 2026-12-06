"use client";

import { formatDateID, formatRupiah } from "@/lib/money";
import { coverPhoto } from "@/lib/photos";
import { isAcquired, paceOf, progressOf, targetVariant } from "@/lib/savings";
import type { ItemDTO } from "@/lib/types";
import { useShell } from "./shell-context";
import PriorityBadge from "./PriorityBadge";
import ProgressBar from "./ProgressBar";
import { IconCheck } from "./icons";

export default function ItemTable({ items }: { items: ItemDTO[] }) {
  const { openItem, selection, toggleSelection } = useShell();

  return (
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[900px] border-collapse text-left">
        <caption className="sr-only">
          Perbandingan angka seluruh wishlist
        </caption>
        <thead>
          <tr className="border-b rule-ink font-sans text-[11px] text-ink-soft">
            <th scope="col" className="py-3 pr-4 font-normal">
              Barang
            </th>
            <th scope="col" className="py-3 pr-4 font-normal">
              Kategori / Board
            </th>
            <th scope="col" className="py-3 pr-4 font-normal">
              Varian
            </th>
            <th scope="col" className="py-3 pr-4 text-right font-normal">
              Harga
            </th>
            <th scope="col" className="py-3 pr-4 text-right font-normal">
              Tersimpan
            </th>
            <th scope="col" className="py-3 pr-4 font-normal">
              Progres
            </th>
            <th scope="col" className="py-3 pr-4 font-normal">
              Target
            </th>
            <th scope="col" className="py-3 font-normal">
              Status
            </th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => {
            const progress = progressOf(item);
            const cover = coverPhoto(item);
            const acquired = isAcquired(item);
            const pace = paceOf(item);
            const chosen = targetVariant(item);
            const selected = selection.includes(item.id);

            return (
              <tr key={item.id} className="border-b border-ink/10 align-top">
                <td className="py-4 pr-4">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleSelection(item.id)}
                      aria-pressed={selected}
                      aria-label={
                        selected
                          ? `Keluarkan ${item.name} dari pilihan`
                          : `Pilih ${item.name}`
                      }
                      className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
                        selected
                          ? "border-espresso bg-espresso text-cream"
                          : "border-ink/25 text-transparent hover:border-ink/60"
                      }`}
                    >
                      <IconCheck className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openItem(item.id)}
                      className="flex items-start gap-3 text-left"
                    >
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cover}
                          alt=""
                          loading="lazy"
                          className="h-11 w-11 shrink-0 border border-ink/10 object-cover"
                        />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-ink/10 font-display text-[20px] italic text-ink/30">
                          {item.name.slice(0, 1)}
                        </span>
                      )}
                      <span className="font-display text-[17px] leading-tight text-ink">
                        {item.name}
                      </span>
                    </button>
                  </div>
                </td>

                <td className="py-4 pr-4 font-sans text-[12px] text-ink-soft">
                  {item.categoryName} / {item.boardName}
                </td>

                <td className="py-4 pr-4 font-sans text-[12px] text-ink-soft">
                  {chosen
                    ? [chosen.label, chosen.color, chosen.size]
                        .filter(Boolean)
                        .join(" · ") || "Standar"
                    : "—"}
                  {item.variants.length > 1 ? (
                    <span className="mt-0.5 block text-[11px] tnum">
                      {item.variants.length} varian
                    </span>
                  ) : null}
                </td>

                <td className="py-4 pr-4 text-right font-sans text-[13px] text-ink tnum">
                  {formatRupiah(progress.target)}
                </td>

                <td className="py-4 pr-4 text-right font-sans text-[13px] text-ink tnum">
                  {formatRupiah(progress.saved)}
                </td>

                <td className="py-4 pr-4">
                  <div className="flex min-w-[110px] items-center gap-3">
                    <ProgressBar pct={progress.pct} />
                    <span className="font-sans text-[11px] text-ink-soft tnum">
                      {Math.round(progress.pct)}%
                    </span>
                  </div>
                </td>

                <td className="py-4 pr-4 font-sans text-[12px] text-ink-soft tnum">
                  {item.targetDate ? formatDateID(item.targetDate) : "—"}
                  {pace && !acquired ? (
                    <span className="mt-0.5 block text-[11px]">
                      {pace.overdue
                        ? "Lewat"
                        : `${formatRupiah(pace.perDay)}/hari`}
                    </span>
                  ) : null}
                </td>

                <td className="py-4">
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="font-sans text-[12px] text-ink">
                      {item.purchased
                        ? "Terbeli"
                        : item.archived
                          ? "Diarsipkan"
                          : acquired
                            ? "Tercapai"
                            : "In progress"}
                    </span>
                    <PriorityBadge priority={item.priority} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

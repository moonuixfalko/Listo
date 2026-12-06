"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setPurchasedAction } from "@/app/actions";
import { formatRupiah } from "@/lib/money";
import { itemPhotos } from "@/lib/photos";
import { isAcquired, paceOf, progressOf } from "@/lib/savings";
import type { ItemDTO } from "@/lib/types";
import { useShell } from "./shell-context";
import PhotoCarousel from "./PhotoCarousel";
import PriorityBadge from "./PriorityBadge";
import ProgressBar from "./ProgressBar";
import QuickAdd from "./QuickAdd";
import { IconCheck } from "./icons";

export default function ItemCard({ item }: { item: ItemDTO }) {
  const { openItem, selection, toggleSelection } = useShell();
  const progress = progressOf(item);
  const photos = itemPhotos(item);
  const targetVariantId = (item.variants.find((variant) => variant.chosen) ?? item.variants[0])?.id;
  const startIndex = Math.max(
    0,
    photos.findIndex((photo) => photo.variantId === targetVariantId),
  );
  const acquired = isAcquired(item);
  const pace = paceOf(item);
  const selected = selection.includes(item.id);
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updatePurchased = async (purchased: boolean) => {
    setPending(true);
    setError(null);
    const result = await setPurchasedAction(item.id, purchased);
    setPending(false);

    if (!result.ok) {
      setError(result.message ?? "Gagal menyimpan status.");
      return;
    }

    setConfirming(false);
    router.refresh();
  };

  return (
    <article className="group flex flex-col transition-transform duration-[700ms] ease-[var(--ease-listo)] hover:-translate-y-1">
      <div className="relative">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden border border-ink/12 bg-paper-deep transition-colors duration-[700ms] ease-[var(--ease-listo)] group-hover:border-ink/30 group-focus-within:border-ink/30">
            {photos.length > 0 ? (
              <PhotoCarousel
                photos={photos}
                alt={`Foto ${item.name}`}
                startIndex={startIndex}
                onOpen={() => openItem(item.id)}
              />
            ) : (
              <button
                type="button"
                onClick={() => openItem(item.id)}
                aria-label={`Buka detail ${item.name}`}
                className="flex h-full w-full items-center justify-center"
              >
                <span className="font-display text-[64px] italic text-ink/20">
                  {item.name.slice(0, 1)}
                </span>
              </button>
            )}

            {item.pinned ? (
              <span className="absolute left-3 top-3 rounded-full bg-paper/90 px-2.5 py-1 font-sans text-[10px] text-espresso">
                Disematkan
              </span>
            ) : null}

            {acquired ? (
              <span className="absolute bottom-3 left-3 rounded-full bg-espresso px-2.5 py-1 font-sans text-[10px] text-cream">
                Tercapai
              </span>
            ) : null}

            {item.purchased ? (
              <span className="absolute bottom-3 right-3 rounded-full bg-espresso px-2.5 py-1 font-sans text-[10px] text-cream">
                Terbeli
              </span>
            ) : item.archived ? (
              <span className="absolute bottom-3 right-3 rounded-full bg-paper/90 px-2.5 py-1 font-sans text-[10px] text-espresso">
                Arsip
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleSelection(item.id)}
          aria-pressed={selected}
          aria-label={
            selected
              ? `Keluarkan ${item.name} dari pilihan`
              : `Pilih ${item.name} untuk ringkasan`
          }
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
            selected
              ? "border-espresso bg-espresso text-cream"
              : "border-ink/25 bg-paper/85 text-ink hover:border-ink/60"
          }`}
        >
          <IconCheck className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-sans text-[11px] text-ink-soft">
            {item.categoryName} / {item.boardName}
          </p>
          <h3 className="mt-1 font-display text-[22px] leading-tight text-ink underline-offset-4 transition-colors duration-500 ease-[var(--ease-listo)] group-hover:text-espresso group-hover:underline">
            {item.name}
          </h3>
        </div>
        <PriorityBadge priority={item.priority} />
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <p className="font-sans text-[15px] text-ink tnum transition-colors duration-500 ease-[var(--ease-listo)] group-hover:text-ochre">
          {formatRupiah(progress.target)}
        </p>
        {item.variants.length > 1 ? (
          <p className="font-sans text-[11px] text-ink-soft tnum">
            {item.variants.length} varian
          </p>
        ) : null}
      </div>

      <ProgressBar pct={progress.pct} className="mt-3" />

      <div className="mt-2 flex justify-between font-sans text-[11px] text-ink-soft tnum">
        <span>{formatRupiah(progress.saved)} tersimpan</span>
        <span>{Math.round(progress.pct)}%</span>
      </div>

      {pace && !acquired ? (
        <p className="mt-1 font-sans text-[11px] text-ink-soft tnum">
          {pace.overdue
            ? "Target tanggal sudah lewat"
            : `Butuh ${formatRupiah(pace.perDay)}/hari`}
        </p>
      ) : null}

      <div className="mt-auto pt-4">
        <QuickAdd item={item} />

        {item.purchased ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-ochre/40 bg-ochre/10 px-3 py-2">
            <p className="font-sans text-[11px] text-ink">Sudah terbeli</p>
            <button
              type="button"
              onClick={() => {
                void updatePurchased(false);
              }}
              disabled={pending}
              className="font-sans text-[11px] text-ink-soft underline-offset-4 hover:text-ink hover:underline disabled:opacity-60"
            >
              {pending ? "Menyimpan…" : "Batalkan tanda"}
            </button>
          </div>
        ) : confirming ? (
          <div
            role="alertdialog"
            aria-label={`Konfirmasi ${item.name} sudah terbeli`}
            className="mt-3 border border-rust/40 bg-rust/5 px-3 py-3"
          >
            <p className="font-sans text-[11px] font-semibold text-rust">
              Yakin sudah terbeli?
            </p>
            <p className="mt-1 font-sans text-[11px] leading-relaxed text-ink-soft">
              “{item.name}” pindah ke Sudah Terbeli dan hilang dari katalog.
              Tandanya bisa dibatalkan kapan saja.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  void updatePurchased(true);
                }}
                disabled={pending}
                className="rounded-full bg-rust px-3 py-1.5 font-sans text-[11px] text-paper transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-rust/85 disabled:opacity-60"
              >
                {pending ? "Menyimpan…" : "Ya, sudah terbeli"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  setError(null);
                }}
                className="rounded-full border border-ink/25 px-3 py-1.5 font-sans text-[11px] text-ink-soft hover:border-ink/60 hover:text-ink"
              >
                Batal
              </button>
            </div>
            {error ? (
              <p role="alert" className="mt-2 font-sans text-[11px] text-rust">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setConfirming(true);
              setError(null);
            }}
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-rust/50 font-sans text-[12px] text-rust transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-rust hover:text-paper"
          >
            <IconCheck className="h-3.5 w-3.5" />
            Sudah Terbeli
          </button>
        )}
      </div>
    </article>
  );
}

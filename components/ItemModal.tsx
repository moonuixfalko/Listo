"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  deleteItemAction,
  deleteSavingAction,
  setAcquiredAction,
  setArchivedAction,
  togglePinAction,
} from "@/app/actions";
import { formatDateID, formatDateTimeID, formatRupiah } from "@/lib/money";
import { isAcquired, paceOf, progressOf, targetVariant } from "@/lib/savings";
import Modal from "./Modal";
import PriorityBadge from "./PriorityBadge";
import ProgressBar from "./ProgressBar";
import QuickAdd from "./QuickAdd";
import { useShell } from "./shell-context";
import {
  IconArchive,
  IconArrowUpRight,
  IconCalendar,
  IconLink,
  IconPencil,
  IconPin,
  IconTrash,
} from "./icons";

export default function ItemModal() {
  const router = useRouter();
  const { openItemId, closeItem, collection, openEdit, setFilter } = useShell();

  const item =
    openItemId === null
      ? undefined
      : collection.items.find((entry) => entry.id === openItemId);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPhotoIndex(0);
    setConfirming(false);
    setError(null);
  }, [openItemId]);

  const history = useMemo(() => {
    if (!item) return [];

    const ascending = [...item.priceHistory].sort(
      (a, b) => a.recordedAt.localeCompare(b.recordedAt) || a.id - b.id,
    );
    const previous = new Map<number, number>();
    const deltas = new Map<number, number>();

    for (const event of ascending) {
      const before = previous.get(event.variantId);
      if (before !== undefined) deltas.set(event.id, event.price - before);
      previous.set(event.variantId, event.price);
    }

    return [...item.priceHistory]
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.id - a.id)
      .map((event) => ({ ...event, delta: deltas.get(event.id) ?? null }));
  }, [item]);

  if (!item) return null;

  const progress = progressOf(item);
  const chosen = targetVariant(item);
  const pace = paceOf(item);
  const acquired = isAcquired(item);
  const storeUrl = item.storeUrl || chosen?.url || "";
  const mainPhoto = item.photos[photoIndex]?.file ?? null;

  const run = async (
    key: string,
    action: () => Promise<{ ok: boolean; message?: string }>,
  ) => {
    setPending(key);
    setError(null);
    const result = await action();
    setPending(null);
    if (!result.ok) {
      setError(result.message ?? "Ada yang gagal.");
      return false;
    }
    router.refresh();
    return true;
  };

  return (
    <Modal open wide onClose={closeItem} label={`Detail ${item.name}`}>
      <div className="grid md:grid-cols-[1.05fr_1fr]">
        <div className="bg-espresso-deep p-4 md:p-7">
          <div className="relative aspect-[4/5] overflow-hidden bg-espresso">
            {mainPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mainPhoto}
                alt={`Foto ${item.name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span className="font-display text-[120px] italic text-cream/25">
                  {item.name.slice(0, 1)}
                </span>
              </div>
            )}
          </div>

          {item.photos.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {item.photos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setPhotoIndex(index)}
                  aria-label={`Lihat foto ${index + 1}`}
                  aria-pressed={index === photoIndex}
                  className={`h-16 w-14 shrink-0 overflow-hidden border transition-colors duration-500 ease-[var(--ease-listo)] ${
                    index === photoIndex
                      ? "border-tan"
                      : "border-transparent hover:border-cream/40"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.file}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}

          {item.targetDate ? (
            <p className="mt-4 inline-flex items-center gap-2 font-sans text-[12px] text-cream/70 tnum">
              <IconCalendar className="h-4 w-4" />
              Target {formatDateID(item.targetDate)}
            </p>
          ) : null}
        </div>

        <div className="p-6 pt-14 md:p-9 md:pt-16">
          <p className="font-sans text-[11px] text-ink-soft">
            {item.categoryName} / {item.boardName}
          </p>

          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-display text-[32px] leading-[1.05] text-ink md:text-[42px]">
              {item.name}
            </h2>
            <PriorityBadge priority={item.priority} />
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="font-sans text-[24px] text-ink tnum">
                {formatRupiah(progress.target)}
              </p>
              <p className="font-sans text-[12px] text-ink-soft tnum">
                {item.variants.length} varian
                {chosen ? ` · target ${chosen.label || "Standar"}` : ""}
              </p>
            </div>

            {storeUrl ? (
              <a
                href={storeUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="group/chip inline-flex shrink-0 items-center gap-2.5 rounded-full bg-tan px-5 py-3 font-sans text-[11px] uppercase tracking-[0.16em] text-espresso-deep transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-cream"
              >
                <IconLink className="h-4 w-4" />
                Buka toko
                <IconArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 ease-[var(--ease-listo)] group-hover/chip:-translate-y-0.5 group-hover/chip:translate-x-0.5" />
              </a>
            ) : null}
          </div>

          <div className="mt-5">
            <ProgressBar pct={progress.pct} />
            <div className="mt-2 flex justify-between font-sans text-[12px] text-ink-soft tnum">
              <span>{formatRupiah(progress.saved)} tersimpan</span>
              <span>{Math.round(progress.pct)}%</span>
            </div>
            <p className="mt-1 font-sans text-[12px] text-ink-soft tnum">
              {acquired
                ? "Sudah tercapai"
                : `Masih kurang ${formatRupiah(progress.remaining)}`}
            </p>
          </div>

          {pace && !acquired ? (
            <div className="mt-4 border border-ink/15 px-4 py-3">
              <p className="font-display italic text-[13px] text-ink-soft">
                Kalkulator target waktu
              </p>
              {pace.overdue ? (
                <p className="mt-1 font-sans text-[12px] text-ink tnum">
                  Tanggal target sudah lewat. Sisanya{" "}
                  {formatRupiah(progress.remaining)}.
                </p>
              ) : (
                <p className="mt-1 font-sans text-[12px] text-ink tnum">
                  {formatRupiah(pace.perDay)} per hari ·{" "}
                  {formatRupiah(pace.perWeek)} per minggu · {pace.daysLeft} hari
                  lagi
                </p>
              )}
            </div>
          ) : null}

          {item.note ? (
            <blockquote className="mt-5 border-l border-ink/25 pl-4">
              <p className="font-display italic text-[14px] text-ink-soft">
                Why I want this
              </p>
              <p className="mt-1 font-sans text-[13px] leading-relaxed text-ink">
                {item.note}
              </p>
            </blockquote>
          ) : null}

          {item.tags.length > 0 ? (
            <div className="mt-5">
              <p className="font-display italic text-[13px] text-ink-soft">Tag</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => {
                      setFilter({ tagId: tag.id });
                      closeItem();
                    }}
                    className="rounded-full border border-ink/25 px-3 py-1.5 font-sans text-[12px] text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ochre hover:text-ochre"
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 border-t rule-ink pt-4">
            <p className="font-display text-[18px] text-ink">Varian</p>
            <ul className="mt-2 space-y-2">
              {item.variants.map((variant) => {
                const label =
                  [variant.label, variant.color, variant.size]
                    .filter(Boolean)
                    .join(" · ") || "Standar";

                return (
                  <li
                    key={variant.id}
                    className="flex items-start justify-between gap-3 border-b border-ink/10 pb-2"
                  >
                    <div className="min-w-0">
                      <p className="font-sans text-[13px] text-ink">
                        {label}
                        {variant.chosen ? (
                          <span className="ml-2 font-sans text-[10px] text-ochre">
                            target
                          </span>
                        ) : null}
                      </p>
                      <p className="font-sans text-[11px] text-ink-soft">
                        {[variant.store, variant.label].filter(Boolean).join(" · ") ||
                          "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-sans text-[13px] text-ink tnum">
                        {formatRupiah(variant.price)}
                      </p>
                      {variant.url ? (
                        <a
                          href={variant.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-sans text-[11px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                        >
                          Buka
                          <IconArrowUpRight className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 border-t rule-ink pt-4">
            <p className="font-display text-[18px] text-ink">
              Riwayat perubahan harga
            </p>
            {history.length === 0 ? (
              <p className="mt-2 font-sans text-[12px] text-ink-soft">
                Belum ada catatan harga.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {history.slice(0, 10).map((event) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-3 font-sans text-[12px] text-ink-soft tnum"
                  >
                    <span className="truncate">
                      {event.variantLabel || "Standar"} ·{" "}
                      {formatDateTimeID(event.recordedAt)}
                    </span>
                    <span className="shrink-0 text-ink">
                      {formatRupiah(event.price)}
                      {event.delta !== null && event.delta !== 0 ? (
                        <span
                          className={`ml-2 ${
                            event.delta > 0 ? "text-rust" : "text-ochre"
                          }`}
                        >
                          {event.delta > 0 ? "+" : "−"}
                          {formatRupiah(Math.abs(event.delta))}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 border-t rule-ink pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-display text-[18px] text-ink">Riwayat tabungan</p>
              <p className="font-sans text-[12px] text-ink-soft tnum">
                {formatRupiah(progress.saved)}
              </p>
            </div>

            {item.savings.length === 0 ? (
              <p className="mt-2 font-sans text-[12px] text-ink-soft">
                Belum ada tabungan. Tambahkan lewat formulir di bawah.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {item.savings.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 border-b border-ink/10 pb-1.5"
                  >
                    <span className="min-w-0 font-sans text-[12px] text-ink-soft tnum">
                      <span className="text-ink">
                        +{formatRupiah(entry.amount)}
                      </span>{" "}
                      {entry.source ? `dari ${entry.source}` : ""} –{" "}
                      {formatDateID(entry.savedOn)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void run("saving", () => deleteSavingAction(entry.id));
                      }}
                      aria-label={`Hapus tabungan ${formatRupiah(entry.amount)}`}
                      className="shrink-0 text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:text-rust"
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4">
              <QuickAdd item={item} mode="modal" />
            </div>
          </div>

          {error ? (
            <p role="alert" className="mt-4 font-sans text-[12px] text-rust">
              {error}
            </p>
          ) : null}

          {confirming ? (
            <div className="mt-5 border border-rust/40 bg-rust/5 px-4 py-3">
              <p className="font-sans text-[12px] text-ink">
                Hapus “{item.name}” beserta varian, riwayat harga, dan
                tabungannya?
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    void (async () => {
                      const ok = await run("delete", () => deleteItemAction(item.id));
                      if (ok) closeItem();
                    })();
                  }}
                  disabled={pending === "delete"}
                  className="rounded-full bg-rust px-4 py-2 font-sans text-[12px] text-paper transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-rust/85 disabled:opacity-60"
                >
                  {pending === "delete" ? "Menghapus…" : "Ya, hapus"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t rule-ink pt-4">
            <button
              type="button"
              onClick={() => {
                void run("pin", () => togglePinAction(item.id));
              }}
              disabled={pending === "pin"}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] disabled:opacity-60 ${
                item.pinned
                  ? "border-espresso bg-espresso text-cream hover:bg-espresso-soft"
                  : "border-ink/30 text-ink hover:border-ink/70"
              }`}
            >
              <IconPin className="h-3.5 w-3.5" />
              {item.pinned ? "Lepas sematan" : "Sematkan"}
            </button>

            <button
              type="button"
              onClick={() => {
                void run("acquired", () => setAcquiredAction(item.id, !item.acquired));
              }}
              disabled={pending === "acquired"}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] disabled:opacity-60 ${
                item.acquired
                  ? "border-ochre bg-ochre text-paper hover:bg-ochre/85"
                  : "border-ink/30 text-ink hover:border-ink/70"
              }`}
            >
              {item.acquired ? "Batalkan tanda tercapai" : "Tandai tercapai"}
            </button>

            <button
              type="button"
              onClick={() => {
                closeItem();
                openEdit(item.id);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-ink/30 px-4 py-2 font-sans text-[12px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70"
            >
              <IconPencil className="h-3.5 w-3.5" />
              Ubah
            </button>

            <button
              type="button"
              onClick={() => {
                void run("archive", () =>
                  setArchivedAction(item.id, !item.archived),
                );
              }}
              disabled={pending === "archive"}
              className="inline-flex items-center gap-2 rounded-full border border-ink/30 px-4 py-2 font-sans text-[12px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70 disabled:opacity-60"
            >
              <IconArchive className="h-3.5 w-3.5" />
              {item.archived ? "Keluarkan dari arsip" : "Arsipkan"}
            </button>

            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2 font-sans text-[12px] text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-rust/60 hover:text-rust"
            >
              <IconTrash className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>

          <p className="mt-3 font-sans text-[11px] text-ink-soft">
            Ditambahkan {formatDateID(item.createdAt)}
          </p>

          {item.archived && item.archivedOn ? (
            <p className="mt-1 font-sans text-[11px] text-ink-soft tnum">
              Diarsipkan {formatDateTimeID(item.archivedOn)} — tidak tampil di
              katalog.
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}

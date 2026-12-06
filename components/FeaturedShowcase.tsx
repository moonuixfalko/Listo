"use client";

import { formatRupiah } from "@/lib/money";
import { coverPhoto } from "@/lib/photos";
import { isAcquired, progressOf } from "@/lib/savings";
import { useShell } from "./shell-context";
import PriorityBadge from "./PriorityBadge";
import ProgressBar from "./ProgressBar";
import { IconPin } from "./icons";

export default function FeaturedShowcase() {
  const { pinnedItems, openItem } = useShell();

  return (
    <section
      aria-label="Featured Showcase"
      className="mx-auto w-full max-w-[1440px] px-6 py-20 md:px-14 md:py-28"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b rule-ink pb-5">
        <div>
          <h2 className="font-display text-[32px] leading-none text-ink md:text-[52px]">
            Pilihan utama
          </h2>
          <p className="mt-2 max-w-[52ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            Barang yang kamu sematkan tampil di atas katalog, tanpa batas
            jumlah.
          </p>
        </div>

        <p className="flex items-center gap-2 font-sans text-[12px] text-ink-soft tnum">
          <IconPin className="h-3.5 w-3.5" />
          {pinnedItems.length} tersemat
        </p>
      </div>

      {pinnedItems.length === 0 ? (
        <div className="mt-8 border border-dashed border-ink/20 px-6 py-12 text-center">
          <p className="font-display text-[24px] leading-tight text-ink">
            Belum ada yang disematkan
          </p>
          <p className="mx-auto mt-2 max-w-[46ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            Buka detail barang, lalu tekan Sematkan. Mau berapa pun, semua bisa
            menempati Featured Showcase ini.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {pinnedItems.map((item, index) => {
            const progress = progressOf(item);
            const cover = coverPhoto(item);
            const acquired = isAcquired(item);
            const total = pinnedItems.length;

            return (
              <article key={item.id} className="group">
                <p className="mb-2 flex items-baseline justify-between font-sans text-[11px] text-ink-soft tnum">
                  <span className="font-display italic text-[13px]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    {String(total).padStart(2, "0")}
                    {acquired ? " · tercapai" : ""}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => openItem(item.id)}
                  className="block w-full text-left"
                >
                  <div className="relative aspect-[3/4] overflow-hidden border border-ink/12 bg-paper-deep">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={`Foto ${item.name}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-[900ms] ease-[var(--ease-listo)] group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="font-display text-[64px] italic text-ink/25">
                          {item.name.slice(0, 1)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3">
                    <h3 className="font-display text-[22px] leading-tight text-ink">
                      {item.name}
                    </h3>
                    <PriorityBadge priority={item.priority} />
                  </div>

                  <p className="mt-1 font-sans text-[13px] text-ink-soft tnum">
                    {formatRupiah(progress.target)}
                  </p>

                  <ProgressBar pct={progress.pct} className="mt-3" />

                  <p className="mt-2 flex justify-between font-sans text-[11px] text-ink-soft tnum">
                    <span>{formatRupiah(progress.saved)} tersimpan</span>
                    <span>{Math.round(progress.pct)}%</span>
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

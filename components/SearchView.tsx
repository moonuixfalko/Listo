"use client";

import { formatRupiah } from "@/lib/money";
import type { CategoryFilter } from "@/lib/types";
import { useShell } from "./shell-context";
import ItemCard from "./ItemCard";
import ItemTable from "./ItemTable";
import LayoutSwitch from "./LayoutSwitch";
import { IconSearch } from "./icons";

const STATUS_OPTIONS: { value: CategoryFilter["status"]; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "progress", label: "In progress" },
  { value: "acquired", label: "Sudah tercapai" },
];

export default function SearchView() {
  const {
    items,
    collection,
    filters,
    setFilter,
    resetFilters,
    activeFilters,
    layout,
    summary,
    boardOptions,
  } = useShell();

  const categoryName = collection.categories.find(
    (category) => category.id === filters.categoryId,
  )?.name;

  const boardName = boardOptions.find((board) => board.id === filters.boardId)?.name;

  return (
    <section aria-label="Pencarian instan">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b rule-ink pb-5">
        <div>
          <h1 className="font-display text-[40px] leading-none text-ink md:text-[64px]">
            Pencarian
          </h1>
          <p className="mt-2 font-display italic text-[16px] text-ink-soft">
            Temukan satu keinginan di antara semuanya
          </p>
        </div>

        <p className="font-sans text-[12px] text-ink-soft tnum">
          {items.length} hasil · {formatRupiah(summary.total)}
        </p>
      </div>

      <form onSubmit={(event) => event.preventDefault()} className="mt-8">
        <label htmlFor="cari" className="sr-only">
          Kata kunci pencarian
        </label>
        <div className="flex items-center gap-3 border-b border-ink/30 pb-3">
          <IconSearch className="h-5 w-5 shrink-0 text-ink-soft" />
          <input
            id="cari"
            value={filters.q}
            onChange={(event) => setFilter({ q: event.target.value })}
            placeholder="Nama barang, catatan, toko, warna…"
            autoComplete="off"
            autoFocus
            className="w-full bg-transparent font-display text-[24px] text-ink placeholder:text-ink-soft/50 focus:outline-none md:text-[32px]"
          />
          {filters.q ? (
            <button
              type="button"
              onClick={() => setFilter({ q: "" })}
              className="shrink-0 font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
            >
              Bersihkan
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((option) => {
            const active = filters.status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter({ status: option.value })}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                  active
                    ? "border-espresso bg-espresso text-cream"
                    : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
                }`}
              >
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full ${
                    active ? "bg-cream" : "bg-ink/30"
                  }`}
                />
                {option.label}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2">
          <span className="sr-only">Urutkan hasil</span>
          <select
            value={filters.sort}
            onChange={(event) =>
              setFilter({ sort: event.target.value as CategoryFilter["sort"] })
            }
            className="h-9 cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[12px] text-ink focus:border-ochre focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga terendah</option>
            <option value="price_desc">Harga tertinggi</option>
            <option value="priority">Prioritas</option>
          </select>
        </label>

        <LayoutSwitch />

        {activeFilters > 0 ? (
          <button
            type="button"
            onClick={resetFilters}
            className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            Bersihkan semua filter
          </button>
        ) : null}
      </div>

      {categoryName || boardName ? (
        <p className="mt-4 font-sans text-[12px] text-ink-soft">
          Disaring ke{" "}
          {[categoryName, boardName].filter(Boolean).join(" / ")}
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="mt-10 border border-dashed border-ink/20 px-6 py-14 text-center">
          <p className="font-display text-[24px] leading-tight text-ink">
            {collection.items.length === 0
              ? "Belum ada barang untuk dicari"
              : "Tidak ada yang cocok"}
          </p>
          <p className="mx-auto mt-2 max-w-[46ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            {collection.items.length === 0
              ? "Tambahkan keinginan pertama lewat tombol Tambah barang di sidebar, lalu cari di sini."
              : "Coba kata kunci lain, atau longgarkan filter status dan rentang harga."}
          </p>
        </div>
      ) : layout === "grid" ? (
        <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <ItemTable items={items} />
      )}
    </section>
  );
}

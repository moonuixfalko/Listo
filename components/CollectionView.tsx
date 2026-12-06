"use client";

import Link from "next/link";
import { formatRupiah } from "@/lib/money";
import { PRIORITIES } from "@/lib/savings";
import type { CategoryFilter, Priority } from "@/lib/types";
import { useShell } from "./shell-context";
import FilterPanel from "./FilterPanel";
import ItemCard from "./ItemCard";
import ItemTable from "./ItemTable";
import LayoutSwitch from "./LayoutSwitch";
import SelectionMoveBar from "./SelectionMoveBar";
import { IconArrowUpRight, IconSearch } from "./icons";

export default function CollectionView() {
  const {
    items,
    collection,
    filters,
    setFilter,
    resetFilters,
    activeFilters,
    layout,
    openCreate,
    boardOptions,
    selection,
  } = useShell();

  const categoryName = collection.categories.find(
    (category) => category.id === filters.categoryId,
  )?.name;

  const boardName = boardOptions.find((board) => board.id === filters.boardId)?.name;

  const archivedCount = collection.items.filter(
    (item) => item.archived && !item.purchased,
  ).length;
  const purchasedCount = collection.items.filter((item) => item.purchased).length;
  const catalogCount = collection.items.length - archivedCount - purchasedCount;

  const chips: { key: string; label: string; clear: () => void }[] = [];

  if (categoryName) {
    chips.push({
      key: "category",
      label: categoryName,
      clear: () => setFilter({ categoryId: null, boardId: null }),
    });
  }

  if (boardName) {
    chips.push({
      key: "board",
      label: boardName,
      clear: () => setFilter({ boardId: null }),
    });
  }

  const priorityLabel =
    PRIORITIES.find((entry) => entry.value === filters.priority)?.label ?? null;

  if (priorityLabel) {
    chips.push({
      key: "priority",
      label: priorityLabel,
      clear: () => setFilter({ priority: null }),
    });
  }

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const min = filters.minPrice === null ? "…" : formatRupiah(filters.minPrice);
    const max = filters.maxPrice === null ? "…" : formatRupiah(filters.maxPrice);
    chips.push({
      key: "price",
      label: `${min} – ${max}`,
      clear: () => setFilter({ minPrice: null, maxPrice: null }),
    });
  }

  if (filters.q.trim()) {
    chips.push({
      key: "q",
      label: `“${filters.q.trim()}”`,
      clear: () => setFilter({ q: "" }),
    });
  }

  const nothingYet =
    filters.view === "archive"
      ? archivedCount === 0
      : filters.view === "purchased"
        ? purchasedCount === 0
        : catalogCount === 0;
  const noMatch = !nothingYet && items.length === 0;

  const emptyTitle =
    filters.view === "archive"
      ? "Arsip masih kosong"
      : filters.view === "purchased"
        ? "Belum ada barang terbeli"
        : "Wishlist-mu masih kosong";

  const emptyNote =
    filters.view === "archive"
      ? "Barang yang kamu arsipkan tetap tersimpan di sini dan tidak tampil di katalog."
      : filters.view === "purchased"
        ? "Tandai barang yang sudah kamu beli lewat tombol “Sudah Terbeli” di kartu atau detailnya. Barang pindah ke sini dan hilang dari katalog; tandanya bisa dibatalkan kapan saja."
        : "Mulai dari satu keinginan: beri nama, taksir harganya, lalu tabung sedikit-sedikit. Kategori dan board sudah menunggu di halaman Category.";

  return (
    <section aria-label="Katalog keinginan" className="pt-12 md:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b rule-ink pb-5">
        <div>
          <h2 className="font-display text-[32px] leading-none text-ink md:text-[48px]">
            {filters.view === "archive"
              ? "Arsip"
              : filters.view === "purchased"
                ? "Sudah Terbeli"
                : "Katalog"}
          </h2>
          <p className="mt-2 font-sans text-[13px] text-ink-soft tnum">
            {items.length} dari{" "}
            {filters.view === "archive"
              ? archivedCount
              : filters.view === "purchased"
                ? purchasedCount
                : catalogCount}{" "}
            barang
            {activeFilters > 0 ? ` · ${activeFilters} filter aktif` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex items-center">
            <IconSearch className="pointer-events-none absolute left-0 h-4 w-4 text-ink-soft" />
            <span className="sr-only">Cari barang</span>
            <input
              value={filters.q}
              onChange={(event) => setFilter({ q: event.target.value })}
              placeholder="Cari nama, catatan, toko"
              className="h-10 w-[220px] border-b border-ink/25 bg-transparent pl-6 pr-2 font-sans text-[13px] text-ink placeholder:text-ink-soft/70 focus:border-ochre focus:outline-none md:w-[280px]"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="sr-only">Filter kategori</span>
            <select
              value={filters.categoryId === null ? "" : String(filters.categoryId)}
              onChange={(event) =>
                setFilter({
                  categoryId: event.target.value ? Number(event.target.value) : null,
                  boardId: null,
                })
              }
              className="h-10 max-w-[180px] cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink focus:border-ochre focus:outline-none"
            >
              <option value="">Semua kategori</option>
              {collection.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2">
            <span className="sr-only">Filter prioritas</span>
            <select
              value={filters.priority ?? ""}
              onChange={(event) =>
                setFilter({
                  priority: event.target.value
                    ? (event.target.value as Priority)
                    : null,
                })
              }
              className="h-10 cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink focus:border-ochre focus:outline-none"
            >
              <option value="">Semua prioritas</option>
              {PRIORITIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2">
            <span className="sr-only">Urutkan</span>
            <select
              value={filters.sort}
              onChange={(event) =>
                setFilter({ sort: event.target.value as CategoryFilter["sort"] })
              }
              className="h-10 cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink focus:border-ochre focus:outline-none"
            >
              <option value="newest">Terbaru</option>
              <option value="price_asc">Harga terendah</option>
              <option value="price_desc">Harga tertinggi</option>
              <option value="priority">Prioritas</option>
            </select>
          </label>

          <LayoutSwitch />

          {boardOptions.length > 0 ? (
            <button
              type="button"
              onClick={() => openCreate()}
              className="group inline-flex items-center gap-3 rounded-full bg-espresso px-5 py-2.5 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft"
            >
              Tambah barang
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream/15 transition-transform duration-500 ease-[var(--ease-listo)] group-hover:-translate-y-px group-hover:translate-x-0.5">
                <IconArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ) : (
            <Link
              href="/category"
              className="rounded-full border border-ink/30 px-5 py-2.5 font-sans text-[13px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70"
            >
              Buat board dulu
            </Link>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter({ view: "catalog" })}
          aria-pressed={filters.view === "catalog"}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
            filters.view === "catalog"
              ? "border-espresso bg-espresso text-cream"
              : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
          }`}
        >
          Katalog
        </button>
        <button
          type="button"
          onClick={() => setFilter({ view: "archive" })}
          aria-pressed={filters.view === "archive"}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
            filters.view === "archive"
              ? "border-espresso bg-espresso text-cream"
              : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
          }`}
        >
          Arsip
          <span className="text-[11px] opacity-70 tnum">{archivedCount}</span>
        </button>
        <button
          type="button"
          onClick={() => setFilter({ view: "purchased" })}
          aria-pressed={filters.view === "purchased"}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
            filters.view === "purchased"
              ? "border-espresso bg-espresso text-cream"
              : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
          }`}
        >
          Sudah Terbeli
          <span className="text-[11px] opacity-70 tnum">{purchasedCount}</span>
        </button>
      </div>

      <FilterPanel />

      <SelectionMoveBar />

      {chips.length > 0 ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-3 py-1.5 font-sans text-[12px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60"
            >
              {chip.label}
              <span aria-hidden className="text-ink-soft">
                ×
              </span>
              <span className="sr-only">hapus filter</span>
            </button>
          ))}

          <button
            type="button"
            onClick={resetFilters}
            className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            Bersihkan semua
          </button>
        </div>
      ) : null}

      {nothingYet ? (
        <div className="mt-10 border border-dashed border-ink/20 px-6 py-16 text-center">
          <p className="font-display text-[28px] leading-tight text-ink">
            {emptyTitle}
          </p>
          <p className="mx-auto mt-2 max-w-[52ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            {emptyNote}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {filters.view !== "catalog" ? (
              <button
                type="button"
                onClick={() => setFilter({ view: "catalog" })}
                className="rounded-full bg-espresso px-5 py-2.5 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft"
              >
                Kembali ke katalog
              </button>
            ) : (
              <>
                {boardOptions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => openCreate()}
                    className="rounded-full bg-espresso px-5 py-2.5 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft"
                  >
                    Tambah keinginan pertama
                  </button>
                ) : (
                  <Link
                    href="/category"
                    className="rounded-full bg-espresso px-5 py-2.5 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft"
                  >
                    Buat kategori & board
                  </Link>
                )}
                <Link
                  href="/category"
                  className="rounded-full border border-ink/30 px-5 py-2.5 font-sans text-[13px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70"
                >
                  Kelola Category
                </Link>
              </>
            )}
          </div>
        </div>
      ) : noMatch ? (
        <div className="mt-10 border border-dashed border-ink/20 px-6 py-14 text-center">
          <p className="font-display text-[24px] leading-tight text-ink">
            {filters.view === "archive"
              ? "Tidak ada arsip yang cocok"
              : filters.view === "purchased"
                ? "Tidak ada barang terbeli yang cocok"
                : "Tidak ada yang cocok"}
          </p>
          <p className="mx-auto mt-2 max-w-[46ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            Coba kata kunci lain, atau longgarkan filter status dan rentang harga.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full border border-ink/30 px-5 py-2.5 font-sans text-[13px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70"
          >
            Bersihkan filter
          </button>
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

      {selection.length > 0 ? (
        <p className="mt-8 font-sans text-[12px] text-ink-soft tnum">
          {selection.length} barang dicentang — nilai dan tabungannya tampil di
          ringkasan di atas.
        </p>
      ) : null}
    </section>
  );
}

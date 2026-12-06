"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createTagAction, deleteTagAction } from "@/app/actions";
import { formatRupiah } from "@/lib/money";
import { useShell } from "./shell-context";
import { IconClose, IconPlus } from "./icons";

const STATUS_OPTIONS: { value: "all" | "progress" | "acquired"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "progress", label: "In progress" },
  { value: "acquired", label: "Sudah tercapai" },
];

export default function FilterPanel() {
  const router = useRouter();
  const {
    collection,
    filters,
    setFilter,
    resetFilters,
    activeFilters,
    items,
    summary,
    boardOptions,
    showNotice,
  } = useShell();

  const [addingTag, setAddingTag] = useState(false);
  const [tagName, setTagName] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [tagPending, setTagPending] = useState(false);

  const submitTag = async (event: FormEvent) => {
    event.preventDefault();
    setTagPending(true);
    setTagError(null);

    const result = await createTagAction(tagName);

    setTagPending(false);

    if (!result.ok) {
      setTagError(result.message ?? "Gagal menambah tag.");
      return;
    }

    setTagName("");
    setAddingTag(false);
    router.refresh();
  };

  const removeTag = async (id: number, name: string) => {
    const confirmed = window.confirm(
      `Hapus tag “${name}”? Tag ini akan lepas dari semua barang.`,
    );
    if (!confirmed) return;

    const result = await deleteTagAction(id);

    if (!result.ok) {
      showNotice(result.message ?? "Gagal menghapus tag.");
      return;
    }

    if (filters.tagId === id) setFilter({ tagId: null });
    router.refresh();
  };

  return (
    <section
      aria-label="Filter katalog"
      className="mt-6 border-t rule-ink pt-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-display text-[20px] leading-none text-ink">Filter</p>
        <button
          type="button"
          onClick={resetFilters}
          className="font-sans text-[11px] text-ink-soft underline-offset-4 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-ink hover:underline"
        >
          Bersihkan
        </button>
      </div>

      {boardOptions.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-ink/10 pb-4">
          <label className="flex items-center gap-2">
            <span className="font-display italic text-[13px] text-ink-soft">Board</span>
            <select
              value={filters.boardId === null ? "" : String(filters.boardId)}
              onChange={(event) => {
                const value = event.target.value;
                if (!value) {
                  setFilter({ boardId: null });
                  return;
                }
                const boardId = Number(value);
                const board = boardOptions.find((entry) => entry.id === boardId);
                // Board di kategori lain: lepas filter kategori lama supaya hasilnya tidak kosong.
                setFilter({
                  boardId,
                  categoryId:
                    board && filters.categoryId !== null && board.categoryId !== filters.categoryId
                      ? null
                      : filters.categoryId,
                });
              }}
              className="h-9 max-w-[260px] cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink focus:border-ochre focus:outline-none"
            >
              <option value="">Semua board</option>
              {boardOptions.map((board) => (
                <option key={board.id} value={board.id}>
                  {filters.categoryId === board.categoryId
                    ? board.name
                    : `${board.categoryName} · ${board.name}`}
                </option>
              ))}
            </select>
          </label>

          {filters.boardId !== null ? (
            <button
              type="button"
              onClick={() => setFilter({ boardId: null })}
              className="inline-flex items-center gap-1.5 font-sans text-[11px] text-ink-soft underline-offset-4 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-ink hover:underline"
            >
              <IconClose className="h-3 w-3" />
              Semua board
            </button>
          ) : (
            <span className="font-sans text-[11px] text-ink-soft">
              {boardOptions.length} board
            </span>
          )}
        </div>
      ) : null}

      <div className="mt-4 grid gap-5 md:grid-cols-3 md:gap-7">
        <div>
          <p className="font-display italic text-[13px] text-ink-soft">Status</p>
          <div className="mt-2 flex flex-wrap gap-2">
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
                      active ? "bg-cream/80" : "bg-ink/25"
                    }`}
                  />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="font-display italic text-[13px] text-ink-soft">Tag</p>
            <button
              type="button"
              onClick={() => {
                setAddingTag((current) => !current);
                setTagError(null);
              }}
              aria-expanded={addingTag}
              className="inline-flex items-center gap-1 font-sans text-[11px] text-ink-soft underline-offset-4 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-ink hover:underline"
            >
              <IconPlus className="h-3 w-3" />
              Tambah
            </button>
          </div>

          {addingTag ? (
            <form onSubmit={submitTag} className="mt-2">
              <label htmlFor="tag-baru-filter" className="sr-only">
                Nama tag
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="tag-baru-filter"
                  value={tagName}
                  onChange={(event) => setTagName(event.target.value)}
                  placeholder="Hadiah, Skincare…"
                  autoComplete="off"
                  className="h-9 w-full border-b border-ink/25 bg-transparent font-sans text-[12px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={tagPending}
                  className="h-9 shrink-0 rounded-full bg-espresso px-3 font-sans text-[11px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:opacity-60"
                >
                  {tagPending ? "…" : "Simpan"}
                </button>
              </div>
              {tagError ? (
                <p role="alert" className="mt-2 font-sans text-[11px] text-rust">
                  {tagError}
                </p>
              ) : null}
            </form>
          ) : null}

          {collection.tags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {collection.tags.map((tag) => {
                const active = filters.tagId === tag.id;

                return (
                  <span
                    key={tag.id}
                    className={`inline-flex items-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
                      active
                        ? "border-espresso bg-espresso text-cream"
                        : "border-ink/25 text-ink-soft"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setFilter({ tagId: active ? null : tag.id })}
                      aria-pressed={active}
                      className="py-1.5 pl-3 pr-2 font-sans text-[12px]"
                    >
                      {tag.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void removeTag(tag.id, tag.name);
                      }}
                      aria-label={`Hapus tag ${tag.name}`}
                      className={`py-1.5 pl-0.5 pr-2.5 text-[13px] leading-none transition-colors duration-500 ease-[var(--ease-listo)] ${
                        active
                          ? "text-cream/60 hover:text-paper"
                          : "text-ink-soft/60 hover:text-rust"
                      }`}
                    >
                      <IconClose className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 font-sans text-[11px] text-ink-soft">
              Belum ada tag. Tekan Tambah untuk menyaring katalog.
            </p>
          )}
        </div>

        <div>
          <p className="font-display italic text-[13px] text-ink-soft">
            Rentang harga
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="sr-only">Harga minimum</span>
              <input
                inputMode="numeric"
                value={filters.minPrice === null ? "" : String(filters.minPrice)}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "");
                  setFilter({ minPrice: digits ? Number(digits) : null });
                }}
                placeholder="Min Rp"
                className="h-9 w-full border-b border-ink/25 bg-transparent px-1 font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none tnum"
              />
            </label>
            <label className="block">
              <span className="sr-only">Harga maksimum</span>
              <input
                inputMode="numeric"
                value={filters.maxPrice === null ? "" : String(filters.maxPrice)}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "");
                  setFilter({ maxPrice: digits ? Number(digits) : null });
                }}
                placeholder="Maks Rp"
                className="h-9 w-full border-b border-ink/25 bg-transparent px-1 font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none tnum"
              />
            </label>
          </div>
        </div>
      </div>

      <p className="mt-4 font-sans text-[12px] text-ink-soft tnum">
        {activeFilters > 0
          ? `${activeFilters} filter aktif · ${items.length} dari ${collection.items.length} barang`
          : `${collection.items.length} barang di ${collection.categories.length} kategori`}
        {" · "}Tersimpan {formatRupiah(summary.saved)} dari {formatRupiah(summary.total)}
      </p>
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { moveItemsAction } from "@/app/actions";
import { formatRupiah } from "@/lib/money";
import { summarise } from "@/lib/savings";
import { useShell } from "./shell-context";

const SELECT_CLASS =
  "h-11 w-full rounded-full border border-ink/25 bg-paper px-4 font-sans text-[13px] text-ink focus:border-ochre focus:outline-none disabled:opacity-50 sm:w-auto";

export default function SelectionMoveBar() {
  const router = useRouter();
  const { collection, selection, clearSelection, boardOptions, showNotice } = useShell();

  const [targetCategory, setTargetCategory] = useState<number | null>(null);
  const [targetBoard, setTargetBoard] = useState<number | null>(null);
  const [pending, setPending] = useState(false);

  const categoriesWithBoards = collection.categories.filter(
    (category) => category.boards.length > 0,
  );
  const visibleBoards =
    targetCategory === null
      ? boardOptions
      : boardOptions.filter((board) => board.categoryId === targetCategory);

  const resetTarget = () => {
    setTargetCategory(null);
    setTargetBoard(null);
  };

  const chooseCategory = (value: string) => {
    const categoryId = value === "" ? null : Number(value);
    setTargetCategory(categoryId);
    setTargetBoard((current) => {
      const board = boardOptions.find((entry) => entry.id === current);
      return board && categoryId !== null && board.categoryId !== categoryId ? null : current;
    });
  };

  const moveSelected = async () => {
    if (targetBoard === null || selection.length === 0) return;

    setPending(true);
    const result = await moveItemsAction(selection, targetBoard);
    setPending(false);

    if (!result.ok) {
      showNotice(result.message ?? "Gagal memindahkan barang.");
      return;
    }

    const target = boardOptions.find((board) => board.id === targetBoard);
    const moved = result.moved ?? selection.length;
    clearSelection();
    resetTarget();
    showNotice(
      target
        ? `${moved} barang dipindah ke ${target.categoryName} · ${target.name}.`
        : `${moved} barang dipindah ke board tujuan.`,
    );
    router.refresh();
  };

  if (selection.length === 0) return null;

  const selectedItems = collection.items.filter((item) => selection.includes(item.id));
  const selected = summarise(selectedItems);

  return (
    <section
      aria-label="Pindahkan barang yang dipilih"
      className="mt-4 border border-ochre/50 bg-tan/25 px-4 py-4 md:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="font-sans text-[13px] font-semibold text-ink tnum">
            {selection.length} barang dipilih · {formatRupiah(selected.total)}
          </p>
          <p className="mt-0.5 font-sans text-[12px] text-ink-soft">
            Pindahkan ke board atau kategori lain, atau bersihkan pilihan.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <label className="flex w-full items-center sm:w-auto">
            <span className="sr-only">Kategori tujuan</span>
            <select
              value={targetCategory ?? ""}
              onChange={(event) => chooseCategory(event.target.value)}
              disabled={pending || categoriesWithBoards.length === 0}
              className={SELECT_CLASS}
            >
              <option value="">Semua kategori</option>
              {categoriesWithBoards.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex w-full items-center sm:w-auto">
            <span className="sr-only">Board tujuan</span>
            <select
              value={targetBoard ?? ""}
              onChange={(event) =>
                setTargetBoard(event.target.value === "" ? null : Number(event.target.value))
              }
              disabled={pending || visibleBoards.length === 0}
              className={SELECT_CLASS}
            >
              <option value="">Pilih board tujuan</option>
              {visibleBoards.map((board) => (
                <option key={board.id} value={board.id}>
                  {targetCategory === null ? `${board.categoryName} · ${board.name}` : board.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={moveSelected}
            disabled={pending || targetBoard === null}
            className="h-11 w-full shrink-0 rounded-full bg-espresso px-6 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            {pending ? "Memindah…" : "Pindahkan"}
          </button>

          <button
            type="button"
            onClick={() => {
              clearSelection();
              resetTarget();
            }}
            className="h-11 shrink-0 px-2 font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            Bersihkan
          </button>
        </div>
      </div>
    </section>
  );
}

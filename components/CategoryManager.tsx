"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  createBoardAction,
  createCategoryAction,
  deleteBoardAction,
  deleteCategoryAction,
  renameBoardAction,
  renameCategoryAction,
} from "@/app/actions";
import { useShell } from "./shell-context";
import { IconArrowUpRight, IconPencil, IconPlus, IconTrash } from "./icons";

export default function CategoryManager() {
  const router = useRouter();
  const { collection, openCreate, setFilter } = useShell();

  const [categoryName, setCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryPending, setCategoryPending] = useState(false);

  const [addBoardFor, setAddBoardFor] = useState<number | null>(null);
  const [boardName, setBoardName] = useState("");
  const [boardError, setBoardError] = useState<string | null>(null);
  const [boardPending, setBoardPending] = useState(false);

  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<string | null>(null);

  const addCategory = async (event: FormEvent) => {
    event.preventDefault();
    setCategoryPending(true);
    setCategoryError(null);

    const result = await createCategoryAction(categoryName);

    setCategoryPending(false);

    if (!result.ok) {
      setCategoryError(result.message ?? "Gagal menambah kategori.");
      return;
    }

    setCategoryName("");
    router.refresh();
  };

  const addBoard = async (event: FormEvent, categoryId: number) => {
    event.preventDefault();
    setBoardPending(true);
    setBoardError(null);

    const result = await createBoardAction(categoryId, boardName);

    setBoardPending(false);

    if (!result.ok) {
      setBoardError(result.message ?? "Gagal menambah board.");
      return;
    }

    setBoardName("");
    setAddBoardFor(null);
    router.refresh();
  };

  const startEdit = (key: string, value: string) => {
    setEditing(key);
    setEditValue(value);
    setEditError(null);
  };

  const saveEdit = async (key: string) => {
    const [kind, rawId] = key.split("-");
    const id = Number(rawId);
    setBusy(key);
    setEditError(null);

    const result =
      kind === "category"
        ? await renameCategoryAction(id, editValue)
        : await renameBoardAction(id, editValue);

    setBusy(null);

    if (!result.ok) {
      setEditError(result.message ?? "Gagal mengubah nama.");
      return;
    }

    setEditing(null);
    router.refresh();
  };

  const remove = async (key: string) => {
    const [kind, rawId] = key.split("-");
    const id = Number(rawId);
    setBusy(key);

    const result =
      kind === "category"
        ? await deleteCategoryAction(id)
        : await deleteBoardAction(id);

    setBusy(null);
    setConfirm(null);

    if (!result.ok) return;

    router.refresh();
  };

  return (
    <section aria-label="Kategori dan board">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b rule-ink pb-5">
        <div>
          <h1 className="font-display text-[40px] leading-none text-ink md:text-[64px]">
            Category
          </h1>
        </div>

        <p className="font-sans text-[12px] text-ink-soft tnum">
          {collection.categories.length} kategori ·{" "}
          {collection.categories.reduce(
            (total, category) => total + category.boards.length,
            0,
          )}{" "}
          board
        </p>
      </div>

      <form onSubmit={addCategory} className="mt-6 max-w-[420px]">
        <label
          htmlFor="kategori-baru-halaman"
          className="font-sans text-[11px] text-ink-soft"
        >
          Kategori baru
        </label>
        <div className="mt-1 flex items-center gap-2">
          <input
            id="kategori-baru-halaman"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            placeholder="Shopee, Tokopedia, Offline Store…"
            className="h-10 w-full border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
          />
          <button
            type="submit"
            disabled={categoryPending}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-espresso px-4 py-2 font-sans text-[12px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:opacity-60"
          >
            <IconPlus className="h-3.5 w-3.5" />
            {categoryPending ? "…" : "Tambah"}
          </button>
        </div>
        {categoryError ? (
          <p role="alert" className="mt-2 font-sans text-[12px] text-rust">
            {categoryError}
          </p>
        ) : null}
      </form>

      {collection.categories.length === 0 ? (
        <div className="mt-10 border border-dashed border-ink/20 px-6 py-14 text-center">
          <p className="font-display text-[24px] leading-tight text-ink">
            Belum ada kategori
          </p>
          <p className="mx-auto mt-2 max-w-[46ch] font-sans text-[13px] leading-relaxed text-ink-soft">
            Mulai dengan satu kategori (mis. Shopee), lalu tambahkan board seperti
            Pakaian atau Tech.
          </p>
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {collection.categories.map((category) => {
            const categoryKey = `category-${category.id}`;
            const categoryItems = category.boards.reduce(
              (total, board) => total + board.itemCount,
              0,
            );

            return (
              <section
                key={category.id}
                aria-label={`Kategori ${category.name}`}
                className="border-t rule-ink pt-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    {editing === categoryKey ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`ubah-${categoryKey}`}>
                          Nama kategori
                        </label>
                        <input
                          id={`ubah-${categoryKey}`}
                          value={editValue}
                          onChange={(event) => setEditValue(event.target.value)}
                          className="h-10 border-b border-ink/30 bg-transparent font-display text-[26px] text-ink focus:border-ochre focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void saveEdit(categoryKey);
                          }}
                          disabled={busy === categoryKey}
                          className="rounded-full bg-espresso px-3 py-1.5 font-sans text-[12px] text-cream hover:bg-espresso-soft disabled:opacity-60"
                        >
                          {busy === categoryKey ? "…" : "Simpan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <h2 className="font-display text-[28px] leading-none text-ink md:text-[36px]">
                          {category.name}
                        </h2>
                        <p className="mt-1 font-sans text-[12px] text-ink-soft tnum">
                          {category.boards.length} board · {categoryItems} barang
                        </p>
                      </>
                    )}

                    {editError && editing === categoryKey ? (
                      <p role="alert" className="mt-2 font-sans text-[12px] text-rust">
                        {editError}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFilter({ categoryId: category.id, boardId: null });
                        router.push("/");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink/25 px-3 py-1.5 font-sans text-[12px] text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60 hover:text-ink"
                    >
                      Lihat barang
                      <IconArrowUpRight className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        startEdit(categoryKey, category.name)
                      }
                      aria-label={`Ubah nama kategori ${category.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/20 text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60 hover:text-ink"
                    >
                      <IconPencil className="h-3.5 w-3.5" />
                    </button>

                    {confirm === categoryKey ? (
                      <span className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void remove(categoryKey);
                          }}
                          disabled={busy === categoryKey}
                          className="rounded-full bg-rust px-3 py-1.5 font-sans text-[12px] text-paper hover:bg-rust/85 disabled:opacity-60"
                        >
                          {busy === categoryKey ? "Menghapus…" : "Yakin hapus"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm(null)}
                          className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                        >
                          Batal
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirm(categoryKey)}
                        aria-label={`Hapus kategori ${category.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/20 text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-rust/60 hover:text-rust"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <ul className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
                  {category.boards.map((board) => {
                    const boardKey = `board-${board.id}`;

                    return (
                      <li
                        key={board.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3"
                      >
                        <div className="min-w-0">
                          {editing === boardKey ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <label
                                className="sr-only"
                                htmlFor={`ubah-${boardKey}`}
                              >
                                Nama board
                              </label>
                              <input
                                id={`ubah-${boardKey}`}
                                value={editValue}
                                onChange={(event) => setEditValue(event.target.value)}
                                className="h-9 border-b border-ink/30 bg-transparent font-display text-[20px] text-ink focus:border-ochre focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  void saveEdit(boardKey);
                                }}
                                disabled={busy === boardKey}
                                className="rounded-full bg-espresso px-3 py-1.5 font-sans text-[12px] text-cream hover:bg-espresso-soft disabled:opacity-60"
                              >
                                {busy === boardKey ? "…" : "Simpan"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <>
                              <p className="font-display text-[20px] text-ink">
                                {board.name}
                              </p>
                              <p className="font-sans text-[11px] text-ink-soft tnum">
                                {board.itemCount} barang
                              </p>
                            </>
                          )}

                          {editError && editing === boardKey ? (
                            <p
                              role="alert"
                              className="mt-1 font-sans text-[12px] text-rust"
                            >
                              {editError}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openCreate(board.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/25 px-3 py-1.5 font-sans text-[12px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60"
                          >
                            <IconPlus className="h-3 w-3" />
                            Tambah barang
                          </button>

                          <button
                            type="button"
                            onClick={() => startEdit(boardKey, board.name)}
                            aria-label={`Ubah nama board ${board.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/20 text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/60 hover:text-ink"
                          >
                            <IconPencil className="h-3.5 w-3.5" />
                          </button>

                          {confirm === boardKey ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  void remove(boardKey);
                                }}
                                disabled={busy === boardKey}
                                className="rounded-full bg-rust px-3 py-1.5 font-sans text-[12px] text-paper hover:bg-rust/85 disabled:opacity-60"
                              >
                                {busy === boardKey ? "Menghapus…" : "Yakin hapus"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirm(null)}
                                className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                              >
                                Batal
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirm(boardKey)}
                              aria-label={`Hapus board ${board.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/20 text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:border-rust/60 hover:text-rust"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {addBoardFor === category.id ? (
                  <form
                    onSubmit={(event) => addBoard(event, category.id)}
                    className="mt-3 flex flex-wrap items-center gap-2"
                  >
                    <label className="sr-only" htmlFor={`board-baru-${category.id}`}>
                      Nama board baru
                    </label>
                    <input
                      id={`board-baru-${category.id}`}
                      value={boardName}
                      onChange={(event) => setBoardName(event.target.value)}
                      placeholder="Pakaian, Tech, Books…"
                      className="h-9 w-[240px] border-b border-ink/25 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={boardPending}
                      className="rounded-full bg-espresso px-3 py-1.5 font-sans text-[12px] text-cream hover:bg-espresso-soft disabled:opacity-60"
                    >
                      {boardPending ? "…" : "Simpan board"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddBoardFor(null);
                        setBoardError(null);
                      }}
                      className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                    >
                      Batal
                    </button>
                    {boardError ? (
                      <p role="alert" className="font-sans text-[12px] text-rust">
                        {boardError}
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddBoardFor(category.id);
                      setBoardName("");
                      setBoardError(null);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                  >
                    <IconPlus className="h-3.5 w-3.5" />
                    Tambah board di {category.name}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="mt-12 border-t rule-ink pt-5">
        <p className="max-w-[64ch] font-sans text-[12px] leading-relaxed text-ink-soft">
          Menghapus kategori ikut menghapus board, barang, varian, riwayat harga,
          tabungan, dan foto di dalamnya. Simpan cadangan dulu lewat panel di
          sidebar kalau ragu.
        </p>
        <Link
          href="/"
          className="mt-3 inline-flex items-center gap-1.5 font-sans text-[12px] text-ink underline-offset-4 hover:underline"
        >
          Kembali ke katalog
          <IconArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}

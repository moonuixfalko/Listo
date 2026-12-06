"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createCategoryAction } from "@/app/actions";
import { useShell } from "./shell-context";
import BackupControls from "./BackupControls";
import {
  IconArchive,
  IconBag,
  IconCategory,
  IconClose,
  IconCoins,
  IconHome,
  IconMenu,
  IconPlus,
  IconSearch,
} from "./icons";

const RAIL_LINKS = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/category", label: "Category", Icon: IconCategory },
  { href: "/search", label: "Search", Icon: IconSearch },
];

export default function Sidebar({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    collection,
    filters,
    setFilter,
    boardOptions,
    openCreate,
    setSimulationOpen,
  } = useShell();

  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const activeCategory = collection.categories.find(
    (category) => category.id === filters.categoryId,
  );

  const archiveCount = collection.items.filter(
    (item) => item.archived && !item.purchased,
  ).length;
  const purchasedCount = collection.items.filter((item) => item.purchased).length;

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    const result = await createCategoryAction(categoryName);

    setPending(false);

    if (!result.ok) {
      setError(result.message ?? "Gagal menambah kategori.");
      return;
    }

    setCategoryName("");
    setAddingCategory(false);
    router.refresh();
  };

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-espresso-deep/55 md:hidden"
          onClick={onToggle}
          aria-hidden
        />
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Buka menu"
          className="fixed left-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-cream/20 bg-espresso-deep/85 text-cream backdrop-blur md:hidden"
        >
          <IconMenu className="h-5 w-5" />
        </button>
      )}

      <aside
        aria-label="Sidebar Listo"
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-espresso-deep text-cream transition-[width,transform] duration-700 ease-[var(--ease-listo)] ${
          open
            ? "w-[304px] translate-x-0 md:w-[348px]"
            : "w-[304px] -translate-x-full md:w-[84px] md:translate-x-0"
        }`}
      >
        {open ? (
          <div className="no-scrollbar flex h-full flex-col overflow-y-auto px-6 pb-6 pt-6 md:px-8">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onToggle}
                aria-label="Tutup menu"
                aria-expanded
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:border-cream/50"
              >
                <IconClose className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-end">
                <div className="flex items-end">
                  <Image
                    src="/listo-mark.png"
                    alt="Listo"
                    width={152}
                    height={163}
                    priority
                    className="h-10 w-auto"
                  />
                  <span
                    aria-hidden
                    className="ml-2 pb-0.5 font-display text-[34px] leading-none tracking-[0.06em] text-tan"
                  >
                    isto
                  </span>
                </div>
                <p className="mt-1.5 font-script text-[15px] leading-none text-cream/55">
                  Falko Mineia
                </p>
              </div>
            </div>

            <div className="mt-9">
              <h2 className="font-display text-[22px] leading-none text-cream">Jelajahi</h2>
              <ul className="mt-4 space-y-2">
                {RAIL_LINKS.map(({ href, label }) => {
                  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-11 w-full items-center justify-between rounded-full border px-5 font-sans text-[14px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                          active
                            ? "border-tan/45 bg-tan/15 text-cream hover:bg-tan/25"
                            : "border-transparent bg-tan/10 text-cream/80 hover:bg-tan/20 hover:text-cream"
                        }`}
                      >
                        <span className="truncate">{label}</span>
                        <span aria-hidden className="ml-3 shrink-0 text-[13px] text-cream/45">
                          →
                        </span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter({ view: "archive" });
                      if (pathname !== "/" && pathname !== "/search") router.push("/");
                    }}
                    aria-pressed={filters.view === "archive"}
                    className={`flex h-11 w-full items-center justify-between rounded-full border px-5 text-left font-sans text-[14px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                      filters.view === "archive"
                        ? "border-tan/45 bg-tan/15 text-cream hover:bg-tan/25"
                        : "border-transparent bg-tan/10 text-cream/80 hover:bg-tan/20 hover:text-cream"
                    }`}
                  >
                                      <span
                    className="truncate">Arsip</span>
                    <span className="ml-3 flex shrink-0 items-center gap-2 text-[13px] text-cream/45 tnum">
                      {archiveCount}
                      <span aria-hidden>→</span>
                    </span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter({ view: "purchased" });
                      if (pathname !== "/" && pathname !== "/search") router.push("/");
                    }}
                    aria-pressed={filters.view === "purchased"}
                    className={`flex h-11 w-full items-center justify-between rounded-full border px-5 text-left font-sans text-[14px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                      filters.view === "purchased"
                        ? "border-tan/45 bg-tan/15 text-cream hover:bg-tan/25"
                        : "border-transparent bg-tan/10 text-cream/80 hover:bg-tan/20 hover:text-cream"
                    }`}
                  >
                    <span className="truncate">Sudah Terbeli</span>
                    <span className="ml-3 flex shrink-0 items-center gap-2 text-[13px] text-cream/45 tnum">
                      {purchasedCount}
                      <span aria-hidden>→</span>
                    </span>
                  </button>
                </li>
              </ul>
            </div>

            <div className="mt-8 border-t rule-cream" />

            <div className="mt-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[22px] leading-none text-cream">Category</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAddingCategory((current) => !current);
                    setError(null);
                  }}
                  aria-label="Tambah kategori"
                  aria-expanded={addingCategory}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-tan text-espresso transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-tan-deep"
                >
                  <IconPlus className="h-4 w-4" />
                </button>
              </div>

              {addingCategory ? (
                <form onSubmit={submitCategory} className="mt-4">
                  <label htmlFor="kategori-baru" className="sr-only">
                    Nama kategori
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="kategori-baru"
                      value={categoryName}
                      onChange={(event) => setCategoryName(event.target.value)}
                      placeholder="Shopee, Tokopedia…"
                      autoComplete="off"
                      className="h-10 w-full rounded-full bg-cream/10 px-4 font-sans text-[13px] text-cream placeholder:text-cream/40 focus:bg-cream/15 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={pending}
                      className="h-10 shrink-0 rounded-full bg-tan px-4 font-sans text-[12px] text-espresso transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-tan-deep disabled:opacity-60"
                    >
                      {pending ? "…" : "Simpan"}
                    </button>
                  </div>
                  {error ? (
                    <p role="alert" className="mt-2 font-sans text-[12px] text-tan">
                      {error}
                    </p>
                  ) : null}
                </form>
              ) : null}

              <ul className="mt-4 space-y-2">
                {collection.categories.map((category) => {
                  const active = filters.categoryId === category.id;
                  const count = category.boards.reduce(
                    (total, board) => total + board.itemCount,
                    0,
                  );

                  return (
                    <li key={category.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setFilter({
                            categoryId: active ? null : category.id,
                            boardId: null,
                          });
                          if (pathname !== "/" && pathname !== "/search") router.push("/");
                        }}
                        aria-pressed={active}
                        className={`flex h-11 w-full items-center justify-between rounded-full px-5 text-left font-sans text-[14px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                          active
                            ? "bg-tan text-espresso"
                            : "bg-tan/80 text-espresso/90 hover:bg-tan"
                        }`}
                      >
                        <span className="truncate">{category.name}</span>
                        <span className="ml-3 shrink-0 font-sans text-[12px] text-espresso/55 tnum">
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}

                {collection.categories.length === 0 ? (
                  <li className="rounded-full border border-dashed border-cream/25 px-5 py-3 font-sans text-[12px] text-cream/60">
                    Belum ada kategori. Tekan + untuk mulai.
                  </li>
                ) : null}
              </ul>

              {activeCategory && activeCategory.boards.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeCategory.boards.map((board) => {
                    const active = filters.boardId === board.id;
                    return (
                      <button
                        key={board.id}
                        type="button"
                        onClick={() => setFilter({ boardId: active ? null : board.id })}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                          active
                            ? "border-tan bg-tan/20 text-cream"
                            : "border-cream/20 text-cream/70 hover:border-cream/45"
                        }`}
                      >
                        {board.name}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="mt-auto pt-8">
              <BackupControls />
              {boardOptions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openCreate()}
                  className="mt-4 h-11 w-full rounded-full border border-tan/60 font-sans text-[13px] text-tan transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-tan hover:text-espresso"
                >
                  Tambah barang
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="hidden h-full flex-col items-center px-2 py-5 md:flex">
            <button
              type="button"
              onClick={onToggle}
              aria-label="Buka menu"
              aria-expanded={false}
              title="Buka menu"
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-cream/10"
            >
              <Image
                src="/listo-mark.png"
                alt="Listo"
                width={152}
                height={163}
                className="h-7 w-auto"
              />
            </button>

            <nav aria-label="Navigasi cepat" className="mt-8 flex flex-col items-center gap-3">
              {RAIL_LINKS.map(({ href, label, Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-label={label}
                    title={label}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
                      active
                        ? "border-tan bg-tan text-espresso"
                        : "border-cream/15 text-cream/70 hover:border-cream/45 hover:text-cream"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setFilter({ view: "archive" });
                  if (pathname !== "/" && pathname !== "/search") router.push("/");
                }}
                aria-label="Arsip"
                title="Arsip"
                aria-pressed={filters.view === "archive"}
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
                  filters.view === "archive"
                    ? "border-tan bg-tan text-espresso"
                    : "border-cream/15 text-cream/70 hover:border-cream/45 hover:text-cream"
                }`}
              >
                <IconArchive className="h-[18px] w-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilter({ view: "purchased" });
                  if (pathname !== "/" && pathname !== "/search") router.push("/");
                }}
                aria-label="Sudah Terbeli"
                title="Sudah Terbeli"
                aria-pressed={filters.view === "purchased"}
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-500 ease-[var(--ease-listo)] ${
                  filters.view === "purchased"
                    ? "border-tan bg-tan text-espresso"
                    : "border-cream/15 text-cream/70 hover:border-cream/45 hover:text-cream"
                }`}
              >
                <IconBag className="h-[18px] w-[18px]" />
              </button>

              <span aria-hidden className="my-2 h-px w-8 bg-cream/20" />

              <button
                type="button"
                onClick={() => openCreate()}
                aria-label="Tambah barang"
                title="Tambah barang"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors duration-500 ease-[var(--ease-listo)] hover:border-cream/45 hover:text-cream"
              >
                <IconPlus className="h-[18px] w-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setSimulationOpen(true)}
                aria-label="Simulasi prioritas belanja"
                title="Simulasi prioritas belanja"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream/70 transition-colors duration-500 ease-[var(--ease-listo)] hover:border-cream/45 hover:text-cream"
              >
                <IconCoins className="h-[18px] w-[18px]" />
              </button>
            </nav>
          </div>
        )}
      </aside>
    </>
  );
}

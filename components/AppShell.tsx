"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { filterItems, sortItems, summarise } from "@/lib/savings";
import type { BoardOption } from "@/lib/queries";
import type { CategoryFilter, Collection, ItemDTO } from "@/lib/types";
import Sidebar from "./Sidebar";
import ItemModal from "./ItemModal";
import ItemFormModal from "./ItemFormModal";
import SimulationModal from "./SimulationModal";
import { EMPTY_FILTERS, ShellContext, countFilters, type FormState } from "./shell-context";

export default function AppShell({
  collection,
  children,
}: {
  collection: Collection;
  children: ReactNode;
}) {
  const [filters, setFilters] = useState<CategoryFilter>(EMPTY_FILTERS);
  const [layout, setLayoutState] = useState<"grid" | "list">("grid");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openItemId, setOpenItemId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [simulationOpen, setSimulationOpen] = useState(false);
  const [selection, setSelection] = useState<number[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("listo.layout") === "list") setLayoutState("list");
      if (window.localStorage.getItem("listo.sidebar") === "open") setSidebarOpen(true);
      else if (window.matchMedia("(min-width: 768px)").matches) setSidebarOpen(true);
    } catch {
      // localStorage bisa diblokir; pakai nilai awal
    }
  }, []);

  const setLayout = (next: "grid" | "list") => {
    setLayoutState(next);
    try {
      window.localStorage.setItem("listo.layout", next);
    } catch {
      // abaikan
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen((current) => {
      const next = !current;
      try {
        window.localStorage.setItem("listo.sidebar", next ? "open" : "closed");
      } catch {
        // abaikan
      }
      return next;
    });
  };

  const setFilter = (patch: Partial<CategoryFilter>) => {
    setFilters((current) => ({ ...current, ...patch }));
  };

  const resetFilters = () => setFilters(EMPTY_FILTERS);

  const items = useMemo(
    () => sortItems(filterItems(collection.items, filters), filters.sort),
    [collection.items, filters],
  );

  const summary = useMemo(() => summarise(items), [items]);

  const pinnedItems = useMemo(
    () =>
      collection.items
        .filter((item) => item.pinned && !item.archived && !item.purchased)
        .sort((a, b) => (a.pinRank ?? 99) - (b.pinRank ?? 99)),
    [collection.items],
  );

  const boardOptions = useMemo<BoardOption[]>(
    () =>
      collection.categories.flatMap((category) =>
        category.boards.map((board) => ({
          id: board.id,
          categoryId: category.id,
          categoryName: category.name,
          name: board.name,
        })),
      ),
    [collection.categories],
  );

  const firstBoardId = boardOptions[0]?.id ?? null;

  const openCreate = (boardId?: number | null) =>
    setForm({ mode: "create", boardId: boardId ?? filters.boardId ?? firstBoardId });

  const openEdit = (itemId: number) => setForm({ mode: "edit", itemId });

  const showNotice = (message: string) => setNotice(message);

  const toggleSelection = (id: number) =>
    setSelection((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );

  const value = {
    collection,
    items,
    summary,
    filters,
    activeFilters: countFilters(filters),
    setFilter,
    resetFilters,
    layout,
    setLayout,
    openItemId,
    openItem: setOpenItemId,
    closeItem: () => setOpenItemId(null),
    form,
    openCreate,
    openEdit,
    closeForm: () => setForm(null),
    simulationOpen,
    setSimulationOpen,
    selection,
    toggleSelection,
    clearSelection: () => setSelection([]),
    boardOptions,
    pinnedItems,
    showNotice,
  };

  return (
    <ShellContext.Provider value={value}>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
      >
        Lompat ke konten
      </a>

      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} />

      <div
        className={`min-h-[100dvh] transition-[padding-left] duration-700 ease-[var(--ease-listo)] ${
          sidebarOpen ? "md:pl-[348px]" : "md:pl-[84px]"
        }`}
      >
        <div id="konten">{children}</div>
      </div>

      <ItemModal />
      <ItemFormModal />
      <SimulationModal />

      {notice ? (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 border border-cream/20 bg-espresso-deep px-5 py-3 font-sans text-[12px] text-cream shadow-[0_20px_50px_-20px_rgba(10,6,3,0.9)]"
        >
          {notice}
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-4 text-cream/60 underline-offset-4 hover:text-cream hover:underline"
          >
            Tutup
          </button>
        </div>
      ) : null}
    </ShellContext.Provider>
  );
}

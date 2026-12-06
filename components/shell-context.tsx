"use client";

import { createContext, useContext } from "react";
import type { BoardOption } from "@/lib/queries";
import type { Summary } from "@/lib/savings";
import type { CategoryFilter, Collection, ItemDTO } from "@/lib/types";

export type FormState =
  | { mode: "create"; boardId: number | null }
  | { mode: "edit"; itemId: number }
  | null;

export type ShellContextValue = {
  collection: Collection;
  items: ItemDTO[];
  summary: Summary;
  filters: CategoryFilter;
  activeFilters: number;
  setFilter: (patch: Partial<CategoryFilter>) => void;
  resetFilters: () => void;
  layout: "grid" | "list";
  setLayout: (layout: "grid" | "list") => void;
  openItemId: number | null;
  openItem: (id: number) => void;
  closeItem: () => void;
  form: FormState;
  openCreate: (boardId?: number | null) => void;
  openEdit: (itemId: number) => void;
  closeForm: () => void;
  simulationOpen: boolean;
  setSimulationOpen: (open: boolean) => void;
  selection: number[];
  toggleSelection: (id: number) => void;
  clearSelection: () => void;
  boardOptions: BoardOption[];
  pinnedItems: ItemDTO[];
  showNotice: (message: string) => void;
};

export const EMPTY_FILTERS: CategoryFilter = {
  q: "",
  categoryId: null,
  boardId: null,
  tagId: null,
  view: "catalog",
  status: "all",
  priority: null,
  minPrice: null,
  maxPrice: null,
  sort: "newest",
};

export function countFilters(filters: CategoryFilter): number {
  let total = 0;
  if (filters.q.trim()) total += 1;
  if (filters.categoryId !== null) total += 1;
  if (filters.boardId !== null) total += 1;
  if (filters.tagId !== null) total += 1;
  if (filters.status !== "all") total += 1;
  if (filters.priority !== null) total += 1;
  if (filters.minPrice !== null) total += 1;
  if (filters.maxPrice !== null) total += 1;
  return total;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell hanya boleh dipakai di dalam AppShell.");
  return value;
}

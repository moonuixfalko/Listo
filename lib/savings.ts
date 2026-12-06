import { daysBetween, todayISO } from "./money";
import type { ItemDTO, Priority } from "./types";

export const PRIORITIES: { value: Priority; label: string; rank: number }[] = [
  { value: "must", label: "Must Have", rank: 4 },
  { value: "high", label: "High", rank: 3 },
  { value: "medium", label: "Medium", rank: 2 },
  { value: "low", label: "Low", rank: 1 },
];

export function priorityRank(priority: Priority | null): number {
  if (!priority) return 0;
  return PRIORITIES.find((entry) => entry.value === priority)?.rank ?? 0;
}

export function priorityLabel(priority: Priority | null): string | null {
  if (!priority) return null;
  return PRIORITIES.find((entry) => entry.value === priority)?.label ?? null;
}

/** Varian yang jadi tujuan: yang dipilih, kalau tidak ada pakai yang pertama. */
export function targetVariant(item: ItemDTO) {
  return item.variants.find((variant) => variant.chosen) ?? item.variants[0] ?? null;
}

export function targetPrice(item: ItemDTO): number {
  return targetVariant(item)?.price ?? 0;
}

export function savedTotal(item: ItemDTO): number {
  return item.savings.reduce((total, entry) => total + entry.amount, 0);
}

/** Status tercapai: ditandai manual, atau tabungan sudah menutup harga target. */
export function isAcquired(item: ItemDTO): boolean {
  if (item.acquired) return true;
  const target = targetPrice(item);
  return target > 0 && savedTotal(item) >= target;
}

export type Progress = {
  target: number;
  saved: number;
  remaining: number;
  pct: number;
};

export function progressOf(item: ItemDTO): Progress {
  const target = targetPrice(item);
  const saved = savedTotal(item);
  const remaining = Math.max(0, target - saved);
  const pct = target > 0 ? Math.min(100, Math.max(0, (saved / target) * 100)) : 0;
  return { target, saved, remaining, pct };
}

export type Pace = {
  daysLeft: number;
  weeksLeft: number;
  perDay: number;
  perWeek: number;
  overdue: boolean;
};

/** Tabungan harian/mingguan agar target tanggal tercapai tepat waktu. */
export function paceOf(item: ItemDTO, today: string = todayISO()): Pace | null {
  if (!item.targetDate) return null;

  const remaining = progressOf(item).remaining;
  const diff = daysBetween(today, item.targetDate);
  if (diff === null) return null;

  const daysLeft = Math.max(0, diff);
  const weeksLeft = Math.max(0, diff) / 7;

  return {
    daysLeft,
    weeksLeft,
    perDay: daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining,
    perWeek: weeksLeft > 0 ? Math.ceil(remaining / weeksLeft) : remaining,
    overdue: diff < 0 && remaining > 0,
  };
}

export type Summary = {
  count: number;
  total: number;
  saved: number;
  remaining: number;
  acquired: number;
  inProgress: number;
};

export function summarise(items: ItemDTO[]): Summary {
  const summary: Summary = {
    count: items.length,
    total: 0,
    saved: 0,
    remaining: 0,
    acquired: 0,
    inProgress: 0,
  };

  for (const item of items) {
    const progress = progressOf(item);
    summary.total += progress.target;
    summary.saved += progress.saved;
    summary.remaining += progress.remaining;
    if (isAcquired(item)) summary.acquired += 1;
    else summary.inProgress += 1;
  }

  return summary;
}

export type SimulationPick = { item: ItemDTO; cost: number };

export type Simulation = {
  budget: number;
  picks: SimulationPick[];
  spent: number;
  leftover: number;
};

/**
 * Simulasi prioritas belanja: dengan dana yang tersedia, barang mana yang
 * sudah bisa dibeli. Urut prioritas lalu sisa harga termurah.
 */
export function simulatePurchases(items: ItemDTO[], budget: number): Simulation {
  const candidates = items
    .filter((item) => !item.archived && !item.purchased && !isAcquired(item))
    .map((item) => ({ item, cost: progressOf(item).remaining }))
    .filter((entry) => entry.cost > 0)
    .sort((a, b) => {
      const byPriority = priorityRank(b.item.priority) - priorityRank(a.item.priority);
      if (byPriority !== 0) return byPriority;
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.item.name.localeCompare(b.item.name);
    });

  const picks: SimulationPick[] = [];
  let spent = 0;

  for (const candidate of candidates) {
    if (spent + candidate.cost > budget) continue;
    picks.push(candidate);
    spent += candidate.cost;
  }

  return {
    budget,
    picks,
    spent,
    leftover: Math.max(0, budget - spent),
  };
}

export function sortItems(
  items: ItemDTO[],
  sort: "newest" | "price_asc" | "price_desc" | "priority",
): ItemDTO[] {
  const sorted = [...items];

  switch (sort) {
    case "price_asc":
      return sorted.sort((a, b) => targetPrice(a) - targetPrice(b));
    case "price_desc":
      return sorted.sort((a, b) => targetPrice(b) - targetPrice(a));
    case "priority":
      return sorted.sort((a, b) => {
        const byPriority = priorityRank(b.priority) - priorityRank(a.priority);
        if (byPriority !== 0) return byPriority;
        return progressOf(a).remaining - progressOf(b).remaining;
      });
    default:
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function filterItems(items: ItemDTO[], filter: {
  q: string;
  categoryId: number | null;
  boardId: number | null;
  tagId: number | null;
  view: "catalog" | "archive" | "purchased";
  status: "all" | "progress" | "acquired";
  priority: Priority | null;
  minPrice: number | null;
  maxPrice: number | null;
}): ItemDTO[] {
  const query = filter.q.trim().toLowerCase();

  return items.filter((item) => {
    if (filter.categoryId !== null && item.categoryId !== filter.categoryId) return false;
    if (filter.boardId !== null && item.boardId !== filter.boardId) return false;
    if (filter.tagId !== null && !item.tags.some((tag) => tag.id === filter.tagId)) {
      return false;
    }
    if (filter.view === "catalog" && (item.archived || item.purchased)) return false;
    if (filter.view === "archive" && (!item.archived || item.purchased)) return false;
    if (filter.view === "purchased" && !item.purchased) return false;

    if (filter.priority !== null && item.priority !== filter.priority) return false;

    const acquired = isAcquired(item);
    if (filter.status === "progress" && acquired) return false;
    if (filter.status === "acquired" && !acquired) return false;

    const price = targetPrice(item);
    if (filter.minPrice !== null && price < filter.minPrice) return false;
    if (filter.maxPrice !== null && price > filter.maxPrice) return false;

    if (query) {
      const haystack = [
        item.name,
        item.note,
        item.storeUrl,
        item.boardName,
        item.categoryName,
        ...item.tags.map((tag) => tag.name),
        ...item.variants.flatMap((variant) => [
          variant.label,
          variant.color,
          variant.size,
          variant.store,
        ]),
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

import { getDb } from "./db";
import type {
  BoardDTO,
  CategoryDTO,
  Collection,
  ItemDTO,
  PhotoDTO,
  PriceEvent,
  Priority,
  SavingEntry,
  TagDTO,
  VariantDTO,
} from "./types";

type CategoryRow = { id: number; name: string };
type BoardRow = { id: number; categoryId: number; name: string };
type ItemRow = {
  id: number;
  boardId: number;
  boardName: string;
  categoryId: number;
  categoryName: string;
  name: string;
  note: string;
  storeUrl: string;
  priority: string | null;
  targetDate: string | null;
  pin: number;
  pinRank: number | null;
  acquired: number;
  acquiredOn: string | null;
  archived: number;
  archivedOn: string | null;
  purchased: number;
  purchasedOn: string | null;
  createdAt: string;
};
type VariantRow = {
  id: number;
  itemId: number;
  label: string;
  color: string;
  size: string;
  store: string;
  url: string;
  price: number;
  isChosen: number;
};
type PhotoRow = { id: number; itemId: number; variantId: number | null; file: string };
type SavingRow = {
  id: number;
  itemId: number;
  amount: number;
  source: string;
  savedOn: string;
  createdAt: string;
};
type HistoryRow = {
  id: number;
  itemId: number;
  variantId: number;
  variantLabel: string;
  price: number;
  recordedAt: string;
};
type TagRow = { id: number; name: string; itemCount: number };
type ItemTagRow = { itemId: number; id: number; name: string };

function asPriority(value: string | null): Priority | null {
  if (value === "must" || value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return null;
}

function groupBy<T>(rows: T[], key: (row: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const row of rows) {
    const groupKey = key(row);
    const list = map.get(groupKey);
    if (list) list.push(row);
    else map.set(groupKey, [row]);
  }
  return map;
}

export function getCollection(): Collection {
  const db = getDb();

  const categoryRows = db
    .prepare("SELECT id, name FROM categories ORDER BY sort_order, name COLLATE NOCASE, id")
    .all() as unknown as CategoryRow[];

  const boardRows = db
    .prepare(
      "SELECT id, category_id AS categoryId, name FROM boards ORDER BY sort_order, name COLLATE NOCASE, id",
    )
    .all() as unknown as BoardRow[];

  const itemRows = db
    .prepare(
      `SELECT i.id,
              i.board_id      AS boardId,
              b.name          AS boardName,
              c.id            AS categoryId,
              c.name          AS categoryName,
              i.name,
              i.note,
              i.store_url     AS storeUrl,
              i.priority,
              i.target_date   AS targetDate,
              i.pin,
              i.pin_rank      AS pinRank,
              i.acquired,
              i.acquired_on   AS acquiredOn,
              i.archived,
              i.archived_on   AS archivedOn,
              i.purchased,
              i.purchased_on  AS purchasedOn,
              i.created_at    AS createdAt
       FROM items i
       JOIN boards b     ON b.id = i.board_id
       JOIN categories c ON c.id = b.category_id
       ORDER BY i.created_at DESC, i.id DESC`,
    )
    .all() as unknown as ItemRow[];

  const variantRows = db
    .prepare(
      `SELECT id, item_id AS itemId, label, color, size, store, url, price,
              is_chosen AS isChosen
       FROM variants
       ORDER BY item_id, sort_order, id`,
    )
    .all() as unknown as VariantRow[];

  const photoRows = db
    .prepare(
      "SELECT id, item_id AS itemId, variant_id AS variantId, file FROM photos ORDER BY item_id, position, id",
    )
    .all() as unknown as PhotoRow[];

  const savingRows = db
    .prepare(
      `SELECT id, item_id AS itemId, amount, source, saved_on AS savedOn,
              created_at AS createdAt
       FROM savings
       ORDER BY item_id, saved_on DESC, id DESC`,
    )
    .all() as unknown as SavingRow[];

  const historyRows = db
    .prepare(
      `SELECT ph.id,
              v.item_id     AS itemId,
              ph.variant_id AS variantId,
              v.label       AS variantLabel,
              ph.price,
              ph.recorded_at AS recordedAt
       FROM price_history ph
       JOIN variants v ON v.id = ph.variant_id
       ORDER BY ph.recorded_at DESC, ph.id DESC`,
    )
    .all() as unknown as HistoryRow[];

  const tagRows = db
    .prepare(
      `SELECT t.id, t.name, COUNT(it.item_id) AS itemCount
       FROM tags t
       LEFT JOIN item_tags it ON it.tag_id = t.id
       GROUP BY t.id
       ORDER BY t.sort_order, t.name COLLATE NOCASE, t.id`,
    )
    .all() as unknown as TagRow[];

  const itemTagRows = db
    .prepare(
      `SELECT it.item_id AS itemId, t.id, t.name
       FROM item_tags it
       JOIN tags t ON t.id = it.tag_id
       ORDER BY it.item_id, t.sort_order, t.name COLLATE NOCASE, t.id`,
    )
    .all() as unknown as ItemTagRow[];

  const variantsByItem = groupBy(variantRows, (row) => row.itemId);
  const tagsByItem = groupBy(itemTagRows, (row) => row.itemId);
  const photosByItem = groupBy(photoRows, (row) => row.itemId);
  const savingsByItem = groupBy(savingRows, (row) => row.itemId);
  const historyByItem = groupBy(historyRows, (row) => row.itemId);

  const itemCountByBoard = new Map<number, number>();
  for (const row of itemRows) {
    if (row.archived === 1 || row.purchased === 1) continue;
    itemCountByBoard.set(row.boardId, (itemCountByBoard.get(row.boardId) ?? 0) + 1);
  }

  const boardsByCategory = new Map<number, BoardDTO[]>();
  for (const row of boardRows) {
    const board: BoardDTO = {
      id: row.id,
      categoryId: row.categoryId,
      name: row.name,
      itemCount: itemCountByBoard.get(row.id) ?? 0,
    };
    const list = boardsByCategory.get(row.categoryId);
    if (list) list.push(board);
    else boardsByCategory.set(row.categoryId, [board]);
  }

  const categories: CategoryDTO[] = categoryRows.map((row) => ({
    id: row.id,
    name: row.name,
    boards: boardsByCategory.get(row.id) ?? [],
  }));

  const items: ItemDTO[] = itemRows.map((row) => {
    const tags: TagDTO[] = (tagsByItem.get(row.id) ?? []).map((tag) => ({
      id: tag.id,
      name: tag.name,
    }));

    const variants: VariantDTO[] = (variantsByItem.get(row.id) ?? []).map((variant) => ({
      id: variant.id,
      label: variant.label,
      color: variant.color,
      size: variant.size,
      store: variant.store,
      url: variant.url,
      price: variant.price,
      chosen: variant.isChosen === 1,
    }));

    const photos: PhotoDTO[] = (photosByItem.get(row.id) ?? []).map((photo) => ({
      id: photo.id,
      file: photo.file,
      variantId: photo.variantId ?? null,
    }));

    const savings: SavingEntry[] = (savingsByItem.get(row.id) ?? []).map((entry) => ({
      id: entry.id,
      amount: entry.amount,
      source: entry.source,
      savedOn: entry.savedOn,
      createdAt: entry.createdAt,
    }));

    const priceHistory: PriceEvent[] = (historyByItem.get(row.id) ?? []).map((event) => ({
      id: event.id,
      variantId: event.variantId,
      variantLabel: event.variantLabel,
      price: event.price,
      recordedAt: event.recordedAt,
    }));

    return {
      id: row.id,
      boardId: row.boardId,
      boardName: row.boardName,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      tags,
      name: row.name,
      note: row.note,
      storeUrl: row.storeUrl,
      priority: asPriority(row.priority),
      targetDate: row.targetDate,
      pinned: row.pin === 1,
      pinRank: row.pinRank,
      acquired: row.acquired === 1,
      acquiredOn: row.acquiredOn,
      archived: row.archived === 1,
      archivedOn: row.archivedOn,
      purchased: row.purchased === 1,
      purchasedOn: row.purchasedOn,
      createdAt: row.createdAt,
      photos,
      variants,
      savings,
      priceHistory,
    };
  });

  return {
    categories,
    items,
    tags: tagRows.map((row) => ({
      id: row.id,
      name: row.name,
      count: Number(row.itemCount ?? 0),
    })),
  };
}

export type BoardOption = { id: number; categoryId: number; categoryName: string; name: string };

export function getBoardOptions(): BoardOption[] {
  const rows = getDb()
    .prepare(
      `SELECT b.id, b.category_id AS categoryId, c.name AS categoryName, b.name
       FROM boards b
       JOIN categories c ON c.id = b.category_id
       ORDER BY c.sort_order, c.name COLLATE NOCASE, b.sort_order, b.name COLLATE NOCASE`,
    )
    .all() as unknown as { id: number; categoryId: number; categoryName: string; name: string }[];

  return rows;
}

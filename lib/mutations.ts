import { getDb, nowISO } from "./db";
import { todayISO } from "./money";
import {
  removeUploadedFile,
  saveImageFromUrl,
  saveUploadedFile,
} from "./uploads";
import type {
  ActionResult,
  ItemInput,
  Priority,
  SaveItemResult,
  VariantInput,
} from "./types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanPriority(value: unknown): Priority | null {
  return value === "must" || value === "high" || value === "medium" || value === "low"
    ? value
    : null;
}

function cleanDate(value: unknown): string | null {
  const raw = text(value);
  return ISO_DATE.test(raw) ? raw : null;
}

function runInTransaction<T>(work: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // transaksi mungkin sudah dibatalkan
    }
    throw error;
  }
}

function nextOrder(table: "categories" | "boards" | "items" | "tags"): number {
  const row = getDb()
    .prepare(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM ${table}`)
    .get() as { next: number } | undefined;
  return Number(row?.next ?? 0);
}

/* ------------------------------------------------------------------ */
/* Kategori & Board                                                    */
/* ------------------------------------------------------------------ */

export type CategoryResult = ActionResult & { id?: number };

export function createCategory(name: string): CategoryResult {
  const label = text(name).slice(0, 80);
  if (!label) return { ok: false, message: "Nama kategori belum diisi." };

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM categories WHERE name = ? COLLATE NOCASE")
    .get(label) as { id: number } | undefined;
  if (existing) return { ok: false, message: "Kategori itu sudah ada." };

  const result = db
    .prepare("INSERT INTO categories (name, sort_order, created_at) VALUES (?, ?, ?)")
    .run(label, nextOrder("categories"), nowISO());

  return { ok: true, id: Number(result.lastInsertRowid) };
}

export function renameCategory(id: number, name: string): ActionResult {
  const label = text(name).slice(0, 80);
  if (!label) return { ok: false, message: "Nama kategori belum diisi." };

  const db = getDb();
  const duplicate = db
    .prepare("SELECT id FROM categories WHERE name = ? COLLATE NOCASE AND id <> ?")
    .get(label, id) as { id: number } | undefined;
  if (duplicate) return { ok: false, message: "Kategori itu sudah ada." };

  const result = db.prepare("UPDATE categories SET name = ? WHERE id = ?").run(label, id);
  if (result.changes === 0) return { ok: false, message: "Kategori tidak ditemukan." };
  return { ok: true };
}

export function deleteCategory(id: number): ActionResult {
  const photos = getDb()
    .prepare(
      `SELECT p.file FROM photos p
       JOIN items i ON i.id = p.item_id
       JOIN boards b ON b.id = i.board_id
       WHERE b.category_id = ?`,
    )
    .all(id) as unknown as { file: string }[];

  const result = getDb().prepare("DELETE FROM categories WHERE id = ?").run(id);
  if (result.changes === 0) return { ok: false, message: "Kategori tidak ditemukan." };

  photos.forEach((photo) => removeUploadedFile(photo.file));
  return { ok: true };
}

export function createBoard(categoryId: number, name: string): CategoryResult {
  const label = text(name).slice(0, 80);
  if (!label) return { ok: false, message: "Nama board belum diisi." };

  const db = getDb();
  const category = db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .get(categoryId) as { id: number } | undefined;
  if (!category) return { ok: false, message: "Kategori tidak ditemukan." };

  const duplicate = db
    .prepare("SELECT id FROM boards WHERE category_id = ? AND name = ? COLLATE NOCASE")
    .get(categoryId, label) as { id: number } | undefined;
  if (duplicate) return { ok: false, message: "Board itu sudah ada di kategori ini." };

  const result = db
    .prepare("INSERT INTO boards (category_id, name, sort_order, created_at) VALUES (?, ?, ?, ?)")
    .run(categoryId, label, nextOrder("boards"), nowISO());

  return { ok: true, id: Number(result.lastInsertRowid) };
}

export function renameBoard(id: number, name: string): ActionResult {
  const label = text(name).slice(0, 80);
  if (!label) return { ok: false, message: "Nama board belum diisi." };

  const db = getDb();
  const board = db
    .prepare("SELECT category_id AS categoryId FROM boards WHERE id = ?")
    .get(id) as { categoryId: number } | undefined;
  if (!board) return { ok: false, message: "Board tidak ditemukan." };

  const duplicate = db
    .prepare(
      "SELECT id FROM boards WHERE category_id = ? AND name = ? COLLATE NOCASE AND id <> ?",
    )
    .get(board.categoryId, label, id) as { id: number } | undefined;
  if (duplicate) return { ok: false, message: "Board itu sudah ada di kategori ini." };

  db.prepare("UPDATE boards SET name = ? WHERE id = ?").run(label, id);
  return { ok: true };
}

export function deleteBoard(id: number): ActionResult {
  const photos = getDb()
    .prepare(
      `SELECT p.file FROM photos p
       JOIN items i ON i.id = p.item_id
       WHERE i.board_id = ?`,
    )
    .all(id) as unknown as { file: string }[];

  const result = getDb().prepare("DELETE FROM boards WHERE id = ?").run(id);
  if (result.changes === 0) return { ok: false, message: "Board tidak ditemukan." };

  photos.forEach((photo) => removeUploadedFile(photo.file));
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Tag                                                                 */
/* ------------------------------------------------------------------ */

export function createTag(name: string): CategoryResult {
  const label = text(name).slice(0, 40);
  if (!label) return { ok: false, message: "Nama tag belum diisi." };

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM tags WHERE name = ? COLLATE NOCASE")
    .get(label) as { id: number } | undefined;
  if (existing) return { ok: false, message: "Tag itu sudah ada." };

  const result = db
    .prepare("INSERT INTO tags (name, sort_order, created_at) VALUES (?, ?, ?)")
    .run(label, nextOrder("tags"), nowISO());

  return { ok: true, id: Number(result.lastInsertRowid) };
}

export function deleteTag(id: number): ActionResult {
  const result = getDb().prepare("DELETE FROM tags WHERE id = ?").run(id);
  if (result.changes === 0) return { ok: false, message: "Tag tidak ditemukan." };
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Barang & varian                                                     */
/* ------------------------------------------------------------------ */

type NormalisedVariant = {
  id?: number;
  label: string;
  color: string;
  size: string;
  store: string;
  url: string;
  price: number;
  chosen: boolean;
};

function normaliseVariants(input: VariantInput[] | undefined): NormalisedVariant[] {
  const rows: NormalisedVariant[] = (Array.isArray(input) ? input : [])
    .map((variant) => ({
      id: Number.isFinite(variant.id) ? Number(variant.id) : undefined,
      label: text(variant.label).slice(0, 60),
      color: text(variant.color).slice(0, 60),
      size: text(variant.size).slice(0, 60),
      store: text(variant.store).slice(0, 80),
      url: text(variant.url).slice(0, 1000),
      price: Math.max(0, Math.round(Number(variant.price) || 0)),
      chosen: Boolean(variant.chosen),
    }))
    .filter(
      (variant) =>
        variant.id !== undefined ||
        variant.label !== "" ||
        variant.color !== "" ||
        variant.size !== "" ||
        variant.store !== "" ||
        variant.url !== "" ||
        variant.price > 0,
    );

  const list: NormalisedVariant[] =
    rows.length > 0
      ? rows
      : [{ label: "Standar", color: "", size: "", store: "", url: "", price: 0, chosen: true }];

  const submitted = list.findIndex((variant) => variant.chosen);
  const chosenIndex =
    submitted >= 0
      ? submitted
      : list.reduce((best, variant, index) => (variant.price < list[best].price ? index : best), 0);

  return list.map((variant, index) => ({ ...variant, chosen: index === chosenIndex }));
}

function recordPrice(variantId: number, price: number, recordedAt: string): void {
  getDb()
    .prepare("INSERT INTO price_history (variant_id, price, recorded_at) VALUES (?, ?, ?)")
    .run(variantId, price, recordedAt);
}

function syncVariants(itemId: number, rows: NormalisedVariant[]): number[] {
  const db = getDb();
  const existing = db
    .prepare("SELECT id, price FROM variants WHERE item_id = ?")
    .all(itemId) as unknown as { id: number; price: number }[];
  const existingById = new Map(existing.map((row) => [row.id, row]));
  const recordedAt = nowISO();
  const saved: { variantId: number; chosen: boolean }[] = [];

  rows.forEach((row, index) => {
    const known = row.id !== undefined ? existingById.get(row.id) : undefined;

    if (known) {
      db.prepare(
        `UPDATE variants
         SET label = ?, color = ?, size = ?, store = ?, url = ?, price = ?, sort_order = ?
         WHERE id = ?`,
      ).run(row.label, row.color, row.size, row.store, row.url, row.price, index, known.id);

      if (known.price !== row.price) recordPrice(known.id, row.price, recordedAt);
      saved.push({ variantId: known.id, chosen: row.chosen });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO variants
           (item_id, label, color, size, store, url, price, is_chosen, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .run(
        itemId,
        row.label,
        row.color,
        row.size,
        row.store,
        row.url,
        row.price,
        index,
        recordedAt,
      );

    const variantId = Number(result.lastInsertRowid);
    recordPrice(variantId, row.price, recordedAt);
    saved.push({ variantId, chosen: row.chosen });
  });

  const keep = new Set(saved.map((entry) => entry.variantId));
  const removed = existing.filter((row) => !keep.has(row.id)).map((row) => row.id);

  if (removed.length > 0) {
    const placeholders = removed.map(() => "?").join(",");
    const files = db
      .prepare(`SELECT file FROM photos WHERE variant_id IN (${placeholders})`)
      .all(...removed) as unknown as { file: string }[];

    for (const id of removed) db.prepare("DELETE FROM variants WHERE id = ?").run(id);
    files.forEach((photo) => removeUploadedFile(photo.file));
  }

  const chosen = saved.find((entry) => entry.chosen) ?? saved[0];
  for (const entry of saved) {
    db.prepare("UPDATE variants SET is_chosen = ? WHERE id = ?").run(
      entry === chosen ? 1 : 0,
      entry.variantId,
    );
  }

  return saved.map((entry) => entry.variantId);
}

function syncTags(itemId: number, tagIds: number[] | undefined): void {
  const db = getDb();
  db.prepare("DELETE FROM item_tags WHERE item_id = ?").run(itemId);

  const unique = [
    ...new Set(
      (Array.isArray(tagIds) ? tagIds : [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (unique.length === 0) return;

  const exists = db.prepare("SELECT id FROM tags WHERE id = ?");
  const insert = db.prepare(
    "INSERT OR IGNORE INTO item_tags (item_id, tag_id) VALUES (?, ?)",
  );

  for (const tagId of unique) {
    if (!exists.get(tagId)) continue;
    insert.run(itemId, tagId);
  }
}

export function saveItem(input: ItemInput): SaveItemResult {
  const name = text(input.name).slice(0, 160);
  if (!name) return { ok: false, message: "Nama barang belum diisi." };

  const db = getDb();
  const board = db
    .prepare("SELECT id FROM boards WHERE id = ?")
    .get(input.boardId) as { id: number } | undefined;
  if (!board) return { ok: false, message: "Pilih board dulu lewat halaman Category." };

  const note = text(input.note).slice(0, 2000);
  const storeUrl = text(input.storeUrl).slice(0, 1000);
  const priority = cleanPriority(input.priority);
  const targetDate = cleanDate(input.targetDate);
  const variants = normaliseVariants(input.variants);
  const timestamp = nowISO();

  try {
    const saved = runInTransaction(() => {
      let id: number;

      if (input.id) {
        const existing = db
          .prepare("SELECT id FROM items WHERE id = ?")
          .get(input.id) as { id: number } | undefined;
        if (!existing) throw new Error("Barang tidak ditemukan.");

        db.prepare(
          `UPDATE items
           SET board_id = ?, name = ?, note = ?, store_url = ?, priority = ?,
               target_date = ?, updated_at = ?
           WHERE id = ?`,
        ).run(input.boardId, name, note, storeUrl, priority, targetDate, timestamp, input.id);

        id = input.id;
      } else {
        const result = db
          .prepare(
            `INSERT INTO items
               (board_id, name, note, store_url, priority, target_date, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            input.boardId,
            name,
            note,
            storeUrl,
            priority,
            targetDate,
            nextOrder("items"),
            timestamp,
            timestamp,
          );

        id = Number(result.lastInsertRowid);
      }

      const variantIds = syncVariants(id, variants);
      syncTags(id, input.tagIds);
      return { id, variantIds };
    });

    return { ok: true, id: saved.id, variantIds: saved.variantIds };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Gagal menyimpan barang.",
    };
  }
}

export function deleteItem(id: number): ActionResult {
  const db = getDb();
  const photos = db
    .prepare("SELECT file FROM photos WHERE item_id = ?")
    .all(id) as unknown as { file: string }[];

  const result = db.prepare("DELETE FROM items WHERE id = ?").run(id);
  if (result.changes === 0) return { ok: false, message: "Barang tidak ditemukan." };

  photos.forEach((photo) => removeUploadedFile(photo.file));
  return { ok: true };
}

export type PinResult = ActionResult & { pinned?: boolean };

export function togglePin(id: number): PinResult {
  const db = getDb();
  const item = db.prepare("SELECT pin FROM items WHERE id = ?").get(id) as
    | { pin: number }
    | undefined;
  if (!item) return { ok: false, message: "Barang tidak ditemukan." };

  if (item.pin === 1) {
    db.prepare("UPDATE items SET pin = 0, pin_rank = NULL, updated_at = ? WHERE id = ?").run(
      nowISO(),
      id,
    );
    return { ok: true, pinned: false };
  }

  const rankRow = db
    .prepare("SELECT COALESCE(MAX(pin_rank), 0) + 1 AS next FROM items WHERE pin = 1")
    .get() as { next: number } | undefined;

  db.prepare("UPDATE items SET pin = 1, pin_rank = ?, updated_at = ? WHERE id = ?").run(
    Number(rankRow?.next ?? 1),
    nowISO(),
    id,
  );

  return { ok: true, pinned: true };
}

export function setAcquired(id: number, acquired: boolean): ActionResult {
  const result = getDb()
    .prepare("UPDATE items SET acquired = ?, acquired_on = ?, updated_at = ? WHERE id = ?")
    .run(acquired ? 1 : 0, acquired ? todayISO() : null, nowISO(), id);

  if (result.changes === 0) return { ok: false, message: "Barang tidak ditemukan." };
  return { ok: true };
}

export function setPurchased(id: number, purchased: boolean): ActionResult {
  const timestamp = nowISO();
  const result = getDb()
    .prepare(
      `UPDATE items
       SET purchased = ?, purchased_on = ?, pin = 0, pin_rank = NULL,
           archived = 0, archived_on = NULL, updated_at = ?
       WHERE id = ?`,
    )
    .run(purchased ? 1 : 0, purchased ? timestamp : null, timestamp, id);

  if (result.changes === 0) return { ok: false, message: "Barang tidak ditemukan." };
  return { ok: true };
}

/**
 * Tanggal target yang sudah lewat dihapus otomatis, sehingga barang kembali
 * tanpa target tanggal. Dijalankan setiap koleksi dimuat.
 */
export function clearOverdueTargetDates(today: string = todayISO()): number {
  const result = getDb()
    .prepare(
      `UPDATE items
       SET target_date = NULL
       WHERE target_date IS NOT NULL AND target_date < ?`,
    )
    .run(today);

  return Number(result.changes);
}

export type MoveItemsResult = ActionResult & { moved?: number };

export function moveItems(itemIds: number[], boardId: number): MoveItemsResult {
  const ids = [
    ...new Set(
      (Array.isArray(itemIds) ? itemIds : [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (ids.length === 0) return { ok: false, message: "Belum ada barang yang dipilih." };

  const db = getDb();
  const board = db
    .prepare("SELECT id FROM boards WHERE id = ?")
    .get(boardId) as { id: number } | undefined;
  if (!board) return { ok: false, message: "Board tujuan tidak ditemukan." };

  const timestamp = nowISO();
  const update = db.prepare("UPDATE items SET board_id = ?, updated_at = ? WHERE id = ?");

  const moved = runInTransaction(() =>
    ids.reduce((total, id) => total + Number(update.run(boardId, timestamp, id).changes), 0),
  );

  if (moved === 0) return { ok: false, message: "Barang yang dipilih sudah tidak ada." };
  return { ok: true, moved };
}

export function setArchived(id: number, archived: boolean): ActionResult {
  const timestamp = nowISO();
  const result = getDb()
    .prepare(
      `UPDATE items
       SET archived = ?, archived_on = ?, pin = 0, pin_rank = NULL, updated_at = ?
       WHERE id = ?`,
    )
    .run(archived ? 1 : 0, archived ? timestamp : null, timestamp, id);

  if (result.changes === 0) return { ok: false, message: "Barang tidak ditemukan." };
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Tabungan                                                            */
/* ------------------------------------------------------------------ */

export type SavingInput = {
  itemId: number;
  amount: number;
  source: string;
  savedOn: string;
};

export type SavingResult = ActionResult & { id?: number };

export function addSaving(input: SavingInput): SavingResult {
  const amount = Math.round(Number(input.amount) || 0);
  if (amount <= 0) return { ok: false, message: "Nominal tabungan harus lebih dari 0." };

  const db = getDb();
  const item = db
    .prepare("SELECT id FROM items WHERE id = ?")
    .get(input.itemId) as { id: number } | undefined;
  if (!item) return { ok: false, message: "Barang tidak ditemukan." };

  const savedOn = cleanDate(input.savedOn) ?? todayISO();
  const source = text(input.source).slice(0, 120);

  const result = db
    .prepare(
      "INSERT INTO savings (item_id, amount, source, saved_on, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(input.itemId, amount, source, savedOn, nowISO());

  db.prepare("UPDATE items SET updated_at = ? WHERE id = ?").run(nowISO(), input.itemId);

  return { ok: true, id: Number(result.lastInsertRowid) };
}

export function deleteSaving(id: number): ActionResult {
  const result = getDb().prepare("DELETE FROM savings WHERE id = ?").run(id);
  if (result.changes === 0) return { ok: false, message: "Catatan tabungan tidak ditemukan." };
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Foto                                                                */
/* ------------------------------------------------------------------ */

/** Foto menempel ke varian; satu varian satu foto, foto lamanya ikut diganti. */
function insertPhoto(
  itemId: number,
  file: string,
  variantId: number | null = null,
): ActionResult & { id?: number } {
  const db = getDb();

  if (variantId !== null) {
    const variant = db
      .prepare("SELECT id FROM variants WHERE id = ? AND item_id = ?")
      .get(variantId, itemId) as { id: number } | undefined;
    if (!variant) throw new Error("Varian tidak ditemukan.");

    const previous = db
      .prepare("SELECT id, file FROM photos WHERE variant_id = ?")
      .all(variantId) as unknown as { id: number; file: string }[];

    for (const photo of previous) {
      db.prepare("DELETE FROM photos WHERE id = ?").run(photo.id);
    }
    previous.forEach((photo) => removeUploadedFile(photo.file));
  }

  const order = db
    .prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM photos WHERE item_id = ?")
    .get(itemId) as { next: number } | undefined;

  const result = db
    .prepare("INSERT INTO photos (item_id, variant_id, file, position) VALUES (?, ?, ?, ?)")
    .run(itemId, variantId, file, Number(order?.next ?? 0));

  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function uploadPhoto(
  itemId: number,
  file: File,
  variantId: number | null = null,
): Promise<ActionResult> {
  const db = getDb();
  const item = db.prepare("SELECT id FROM items WHERE id = ?").get(itemId) as
    | { id: number }
    | undefined;
  if (!item) return { ok: false, message: "Barang tidak ditemukan." };

  try {
    const ref = await saveUploadedFile(file);
    insertPhoto(itemId, ref, variantId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Gagal mengunggah foto.",
    };
  }
}

export async function linkPhoto(
  itemId: number,
  url: string,
  variantId: number | null = null,
): Promise<ActionResult> {
  const db = getDb();
  const item = db.prepare("SELECT id FROM items WHERE id = ?").get(itemId) as
    | { id: number }
    | undefined;
  if (!item) return { ok: false, message: "Barang tidak ditemukan." };

  try {
    const ref = await saveImageFromUrl(url);
    insertPhoto(itemId, ref, variantId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Gagal mengambil foto dari tautan.",
    };
  }
}

export function deletePhoto(id: number): ActionResult {
  const db = getDb();
  const photo = db.prepare("SELECT file FROM photos WHERE id = ?").get(id) as
    | { file: string }
    | undefined;
  if (!photo) return { ok: false, message: "Foto tidak ditemukan." };

  db.prepare("DELETE FROM photos WHERE id = ?").run(id);
  removeUploadedFile(photo.file);
  return { ok: true };
}

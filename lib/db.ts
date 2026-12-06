import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Listo menyimpan semuanya di dalam folder proyek:
 *   data/listo.db     → database SQLite
 *   data/uploads/     → foto yang di-upload (permanen, bukan tautan)
 *
 * Modul `node:sqlite` sudah ada di Node 22.5+/24, jadi tidak ada
 * dependensi native yang perlu dikompilasi saat install.
 */

const DATA_DIR = process.env.LISTO_DATA_DIR ?? path.join(process.cwd(), "data");

export const DB_PATH = path.join(DATA_DIR, "listo.db");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const TAGS_SCHEMA = `
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_name ON tags(name COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS item_tags (
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_item_tags_tag ON item_tags(tag_id, item_id);
`;

const ARCHIVE_SCHEMA = `
ALTER TABLE items ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
ALTER TABLE items ADD COLUMN archived_on TEXT;
`;

const PURCHASE_SCHEMA = `
ALTER TABLE items ADD COLUMN purchased INTEGER NOT NULL DEFAULT 0;
ALTER TABLE items ADD COLUMN purchased_on TEXT;
`;

/** Foto boleh menempel ke satu varian (variant_id) atau ke barang (NULL, data lama). */
const VARIANT_PHOTO_SCHEMA = `
ALTER TABLE photos ADD COLUMN variant_id INTEGER REFERENCES variants(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_photos_variant ON photos(variant_id);
`;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS boards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_boards_category ON boards(category_id, sort_order, id);

CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  store_url TEXT NOT NULL DEFAULT '',
  priority TEXT,
  target_date TEXT,
  pin INTEGER NOT NULL DEFAULT 0,
  pin_rank INTEGER,
  acquired INTEGER NOT NULL DEFAULT 0,
  acquired_on TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  archived_on TEXT,
  purchased INTEGER NOT NULL DEFAULT 0,
  purchased_on TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_board ON items(board_id);

CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  store TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL DEFAULT 0,
  is_chosen INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_variants_item ON variants(item_id, sort_order, id);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_photos_item ON photos(item_id, position, id);

CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  price INTEGER NOT NULL,
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_price_history_variant ON price_history(variant_id, recorded_at);

CREATE TABLE IF NOT EXISTS savings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  saved_on TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_savings_item ON savings(item_id, saved_on);
${TAGS_SCHEMA}`;

/** Contoh isi awal supaya hierarki Kategori → Board langsung terlihat. */
const SEED: { name: string; boards: string[] }[] = [
  { name: "Shopee", boards: ["Pakaian", "Tech"] },
  { name: "Tokopedia", boards: ["Books"] },
  { name: "Offline Store", boards: ["Room Decor"] },
];

export function nowISO(): string {
  return new Date().toISOString();
}

function seed(database: DatabaseSync): void {
  const counts = database
    .prepare("SELECT COUNT(*) AS total FROM categories")
    .get() as { total: number } | undefined;

  if ((counts?.total ?? 0) > 0) return;

  const insertCategory = database.prepare(
    "INSERT INTO categories (name, sort_order, created_at) VALUES (?, ?, ?)",
  );
  const insertBoard = database.prepare(
    "INSERT INTO boards (category_id, name, sort_order, created_at) VALUES (?, ?, ?, ?)",
  );
  const createdAt = nowISO();

  SEED.forEach((category, index) => {
    const result = insertCategory.run(category.name, index, createdAt);
    const categoryId = Number(result.lastInsertRowid);

    category.boards.forEach((board, boardIndex) => {
      insertBoard.run(categoryId, board, boardIndex, createdAt);
    });
  });
}

function openDatabase(): DatabaseSync {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const database = new DatabaseSync(DB_PATH);
  database.exec("PRAGMA journal_mode = WAL;");
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec("PRAGMA busy_timeout = 4000;");

  const versionRow = database
    .prepare("PRAGMA user_version")
    .get() as { user_version?: number } | undefined;
  const version = Number(versionRow?.user_version ?? 0);

  if (version < 1) {
    database.exec(SCHEMA);
    seed(database);
  } else {
    if (version < 2) database.exec(TAGS_SCHEMA);
    if (version < 3) database.exec(ARCHIVE_SCHEMA);
    if (version < 4) database.exec(PURCHASE_SCHEMA);
  }

  if (version < 5) database.exec(VARIANT_PHOTO_SCHEMA);
  database.exec("PRAGMA user_version = 5;");

  return database;
}

export function getDb(): DatabaseSync {
  const cache = globalThis as unknown as { __listoDb?: DatabaseSync };
  if (!cache.__listoDb) cache.__listoDb = openDatabase();
  return cache.__listoDb;
}

/** Dipakai kalau koneksi perlu di-reset (mis. setelah restore di terminal lain). */
export function closeDb(): void {
  const cache = globalThis as unknown as { __listoDb?: DatabaseSync };
  cache.__listoDb?.close();
  cache.__listoDb = undefined;
}

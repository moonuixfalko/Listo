import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { getDb, UPLOAD_DIR } from "./db";

/**
 * Cadangan Listo:
 *   - ZIP  → listo.json + semua foto di uploads/ (pulih total)
 *   - JSON → seluruh tabel saja (foto lokal tidak ikut)
 * Impor menerima keduanya.
 */

type TableSpec = { name: string; columns: string[]; orderBy?: string };

const TABLES: TableSpec[] = [
  { name: "categories", columns: ["id", "name", "sort_order", "created_at"] },
  { name: "boards", columns: ["id", "category_id", "name", "sort_order", "created_at"] },
  { name: "tags", columns: ["id", "name", "sort_order", "created_at"] },
  {
    name: "items",
    columns: [
      "id",
      "board_id",
      "name",
      "note",
      "store_url",
      "priority",
      "target_date",
      "pin",
      "pin_rank",
      "acquired",
      "acquired_on",
      "archived",
      "archived_on",
      "purchased",
      "purchased_on",
      "sort_order",
      "created_at",
      "updated_at",
    ],
  },
  {
    name: "variants",
    columns: [
      "id",
      "item_id",
      "label",
      "color",
      "size",
      "store",
      "url",
      "price",
      "is_chosen",
      "sort_order",
      "created_at",
    ],
  },
  { name: "photos", columns: ["id", "item_id", "file", "position"] },
  { name: "price_history", columns: ["id", "variant_id", "price", "recorded_at"] },
  {
    name: "savings",
    columns: ["id", "item_id", "amount", "source", "saved_on", "created_at"],
  },
  { name: "item_tags", columns: ["item_id", "tag_id"], orderBy: "item_id, tag_id" },
];

type Row = Record<string, unknown>;

type BackupFile = {
  app: "listo";
  version: number;
  exportedAt: string;
  tables: Record<string, Row[]>;
};

type SqlValue = string | number | bigint | null | Uint8Array;

const UPLOAD_ENTRY = /^uploads\/([A-Za-z0-9._-]+)$/;

function dumpTable(spec: TableSpec): Row[] {
  return getDb()
    .prepare(
      `SELECT ${spec.columns.join(", ")} FROM ${spec.name} ORDER BY ${spec.orderBy ?? "id"}`,
    )
    .all() as unknown as Row[];
}

function buildPayload(): BackupFile {
  const tables: Record<string, Row[]> = {};
  for (const spec of TABLES) tables[spec.name] = dumpTable(spec);

  return {
    app: "listo",
    version: 1,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function exportJsonBackup(): string {
  return JSON.stringify(buildPayload(), null, 2);
}

export async function exportZipBackup(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("listo.json", JSON.stringify(buildPayload(), null, 2));

  if (fs.existsSync(UPLOAD_DIR)) {
    const folder = zip.folder("uploads");
    for (const entry of fs.readdirSync(UPLOAD_DIR, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      if (!/^[A-Za-z0-9._-]+$/.test(entry.name) || entry.name.startsWith(".")) continue;
      folder?.file(entry.name, fs.readFileSync(path.join(UPLOAD_DIR, entry.name)));
    }
  }

  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

export type RestoreSummary = {
  categories: number;
  boards: number;
  tags: number;
  items: number;
  variants: number;
  photos: number;
  priceHistory: number;
  savings: number;
  itemTags: number;
  images: number;
};

function isZip(buffer: ArrayBuffer): boolean {
  const view = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
  return view.length >= 2 && view[0] === 0x50 && view[1] === 0x4b;
}

function normaliseValue(value: unknown): SqlValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number" || typeof value === "string" || typeof value === "bigint") {
    return value;
  }
  return null;
}

export async function restoreBackup(
  buffer: ArrayBuffer,
  filename: string,
): Promise<RestoreSummary> {
  const zipLike = /\.zip$/i.test(filename) || isZip(buffer);

  let parsed: BackupFile | null = null;
  const images = new Map<string, Uint8Array>();

  if (zipLike) {
    const zip = await JSZip.loadAsync(buffer);
    const manifest = zip.file("listo.json");
    if (!manifest) {
      throw new Error("Arsip ZIP tidak berisi listo.json.");
    }

    parsed = JSON.parse(await manifest.async("string")) as BackupFile;

    for (const name of Object.keys(zip.files)) {
      if (zip.files[name].dir) continue;
      const match = UPLOAD_ENTRY.exec(name);
      if (!match) continue;
      const base = match[1];
      if (base.startsWith(".")) continue;
      images.set(base, await zip.files[name].async("uint8array"));
    }
  } else {
    const raw = new TextDecoder().decode(new Uint8Array(buffer));
    parsed = JSON.parse(raw) as BackupFile;
  }

  if (!parsed || parsed.app !== "listo") {
    throw new Error("Berkas ini bukan cadangan Listo.");
  }

  const tables = parsed.tables;
  if (!tables || typeof tables !== "object") {
    throw new Error("Struktur cadangan tidak dikenali.");
  }

  const db = getDb();
  const counts = new Map<string, number>();

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const spec of [...TABLES].reverse()) {
      db.prepare(`DELETE FROM ${spec.name}`).run();
    }

    for (const spec of TABLES) {
      const rows = Array.isArray(tables[spec.name]) ? (tables[spec.name] as Row[]) : [];
      let inserted = 0;

      for (const row of rows) {
        const keys = spec.columns.filter(
          (column) => Object.prototype.hasOwnProperty.call(row, column),
        );
        if (keys.length === 0) continue;

        const placeholders = keys.map(() => "?").join(", ");
        const values = keys.map((key) => normaliseValue(row[key]));
        db.prepare(
          `INSERT INTO ${spec.name} (${keys.join(", ")}) VALUES (${placeholders})`,
        ).run(...values);
        inserted += 1;
      }

      counts.set(spec.name, inserted);
    }

    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // sudah dibatalkan
    }
    throw error;
  }

  if (images.size > 0) {
    fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    for (const [name, bytes] of images) {
      fs.writeFileSync(path.join(UPLOAD_DIR, name), bytes);
    }
  }

  return {
    categories: counts.get("categories") ?? 0,
    boards: counts.get("boards") ?? 0,
    tags: counts.get("tags") ?? 0,
    items: counts.get("items") ?? 0,
    variants: counts.get("variants") ?? 0,
    photos: counts.get("photos") ?? 0,
    priceHistory: counts.get("price_history") ?? 0,
    savings: counts.get("savings") ?? 0,
    itemTags: counts.get("item_tags") ?? 0,
    images: images.size,
  };
}

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { UPLOAD_DIR } from "./db";

/** Foto lokal disajikan lewat /api/files/<nama>. */
export const FILE_PREFIX = "/api/files/";

const MAX_BYTES = 8 * 1024 * 1024;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

const SAFE_NAME = /^[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif|avif)$/i;

function extensionFromPath(pathname: string): string | null {
  const ext = pathname.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPE_BY_EXT[ext] ? ext : null;
}

export async function saveUploadedFile(file: File): Promise<string> {
  const ext = EXTENSION_BY_MIME[file.type.toLowerCase()];

  if (!ext) {
    throw new Error("Format foto harus JPG, PNG, WEBP, GIF, atau AVIF.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (bytes.byteLength === 0) {
    throw new Error("Berkas foto kosong.");
  }

  if (bytes.byteLength > MAX_BYTES) {
    throw new Error("Ukuran foto maksimal 8 MB.");
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), bytes);

  return `${FILE_PREFIX}${name}`;
}

/**
 * Foto dari tautan toko: coba salin ke disk agar tetap tampil saat offline.
 * Kalau gagal (tidak ada internet / bukan gambar), simpan tautannya apa adanya.
 */
export async function saveImageFromUrl(rawUrl: string): Promise<string> {
  const value = rawUrl.trim();

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("Tautan foto tidak valid.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Tautan foto harus diawali http atau https.");
  }

  try {
    const response = await fetch(parsed, {
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });

    if (!response.ok) return value;

    const mime = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const ext = EXTENSION_BY_MIME[mime] ?? extensionFromPath(parsed.pathname);
    if (!ext) return value;

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return value;

    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), bytes);

    return `${FILE_PREFIX}${name}`;
  } catch {
    return value;
  }
}

/** Nama berkas yang aman di dalam data/uploads, atau null. */
export function resolveUploadName(name: string): string | null {
  const base = path.basename(name);
  if (!SAFE_NAME.test(base)) return null;
  return base;
}

export function contentTypeForName(name: string): string {
  const ext = path.extname(name).slice(1).toLowerCase();
  return CONTENT_TYPE_BY_EXT[ext] ?? "application/octet-stream";
}

/** Hapus berkas lokal yang dirujuk (abaikan tautan luar). */
export function removeUploadedFile(ref: string): void {
  if (!ref.startsWith(FILE_PREFIX)) return;

  const name = resolveUploadName(ref.slice(FILE_PREFIX.length));
  if (!name) return;

  try {
    fs.rmSync(path.join(UPLOAD_DIR, name), { force: true });
  } catch {
    // Foto mungkin sudah tidak ada; abaikan.
  }
}

export function uploadNameFromRef(ref: string): string | null {
  if (!ref.startsWith(FILE_PREFIX)) return null;
  return resolveUploadName(ref.slice(FILE_PREFIX.length));
}

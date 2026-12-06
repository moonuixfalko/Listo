/* Uang disimpan sebagai bilangan bulat rupiah (tanpa sen). */

const grouped = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  const rounded = Number.isFinite(value) ? Math.round(value) : 0;
  return `Rp ${grouped.format(rounded)}`;
}

/** Versi pendek untuk ringkasan ruang sempit: Rp 1,2 jt / Rp 250 rb. */
export function formatRupiahShort(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(rounded);

  if (abs >= 1_000_000_000) {
    return `Rp ${trimZero(rounded / 1_000_000_000)} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${trimZero(rounded / 1_000_000)} jt`;
  }
  if (abs >= 10_000) {
    return `Rp ${trimZero(rounded / 1_000)} rb`;
  }
  return formatRupiah(rounded);
}

function trimZero(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "").replace(".", ",");
}

/**
 * Menerima "50000", "50.000", "50 rb", "1,2 juta", "Rp 250.000".
 * Titik = pemisah ribuan, koma = desimal (gaya Indonesia), kecuali
 * pada singkatan seperti "1.2jt" yang jelas desimal.
 */
export function parseRupiah(raw: string): number {
  if (!raw) return 0;

  let text = raw.toLowerCase().replace(/rp/g, "").replace(/\s/g, "");
  if (!text) return 0;

  let multiplier = 1;
  const suffix = text.match(/(ribu|rb|juta|jt|juta|k|m)$/);
  if (suffix) {
    const unit = suffix[1];
    if (unit === "m") multiplier = 1_000_000_000;
    else if (unit.startsWith("j")) multiplier = 1_000_000;
    else multiplier = 1_000;
    text = text.slice(0, text.length - unit.length);
  }

  if (!text) return 0;

  const decimalDots = multiplier > 1 && !text.includes(",") && /^\d+\.\d{1,2}$/.test(text);
  const normalised = decimalDots ? text : text.replace(/\./g, "").replace(",", ".");

  const number = Number.parseFloat(normalised);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * multiplier);
}

/** Tampilkan angka bulat tanpa pemisah, untuk isi input form. */
export function moneyInputValue(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return String(Math.round(value));
}

export function parseISODate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.slice(0, 10));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateID(iso: string | null | undefined): string {
  const date = parseISODate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeID(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Selisih hari kalender (dari - ke), dihitung lokal tanpa jam. */
export function daysBetween(fromISO: string, toISO: string): number | null {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  if (!from || !to) return null;
  const day = 86_400_000;
  return Math.round((to.getTime() - from.getTime()) / day);
}

/**
 * Membuat aset logo Listo dari gambar referensi pemilik proyek.
 *
 * Gambar sumber: monogram hitam di atas latar terang. Skrip ini:
 *   1. mengubah luminance → alpha (latar terang jadi transparan),
 *   2. memotong rapat ke bentuk logo,
 *   3. mewarnai ulang dengan warna tema (tan), lalu menulis PNG,
 *   4. menyusun favicon espresso + logo tan untuk app/icon.png & apple-icon.png.
 *
 * Jalankan sekali (tidak dibutuhkan saat runtime):
 *   node scripts/make-mark.mjs <gambar-sumber>
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const TAN = [226, 191, 143]; // #e2bf8f
const ESPRESSO = { r: 26, g: 17, b: 11, alpha: 1 }; // #1a110b

const source = process.argv[2];

if (!source || !fs.existsSync(source)) {
  throw new Error("Sumber logo belum ada. Contoh: node scripts/make-mark.mjs gambar.webp");
}

const MARK_OUT = path.join("public", "listo-mark.png");
const ALPHA_CUTOFF = 12;

const { data, info } = await sharp(source)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width, height, channels } = info;
const alpha = new Uint8Array(width * height);

let minX = width;
let minY = height;
let maxX = -1;
let maxY = -1;

for (let index = 0; index < width * height; index += 1) {
  const offset = index * channels;
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  let value = Math.round((1 - luminance / 255) * 255);
  if (value < ALPHA_CUTOFF) value = 0;

  alpha[index] = Math.min(255, Math.max(0, value));

  if (alpha[index] > 0) {
    const x = index % width;
    const y = Math.floor(index / width);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
}

if (maxX < 0) {
  throw new Error("Bentuk logo tidak terdeteksi pada gambar sumber.");
}

const pad = 2;
minX = Math.max(0, minX - pad);
minY = Math.max(0, minY - pad);
const cropWidth = Math.min(width, maxX + pad + 1) - minX;
const cropHeight = Math.min(height, maxY + pad + 1) - minY;

const rgba = Buffer.alloc(cropWidth * cropHeight * 4);

for (let y = 0; y < cropHeight; y += 1) {
  for (let x = 0; x < cropWidth; x += 1) {
    const sourceIndex = (minY + y) * width + (minX + x);
    const target = (y * cropWidth + x) * 4;
    rgba[target] = TAN[0];
    rgba[target + 1] = TAN[1];
    rgba[target + 2] = TAN[2];
    rgba[target + 3] = alpha[sourceIndex];
  }
}

await sharp(rgba, {
  raw: { width: cropWidth, height: cropHeight, channels: 4 },
})
  .resize({ height: 720, kernel: "lanczos3" })
  .png()
  .toFile(MARK_OUT);

async function writeIcon(size, output) {
  const mark = await sharp(MARK_OUT)
    .resize({ height: Math.round(size * 0.56), kernel: "lanczos3" })
    .toBuffer();

  await sharp({
    create: { width: size, height: size, channels: 4, background: ESPRESSO },
  })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(output);
}

await writeIcon(128, path.join("app", "icon.png"));
await writeIcon(180, path.join("app", "apple-icon.png"));

console.log(
  `Logo siap: ${MARK_OUT} (${cropWidth}x${cropHeight} dipotong, 720px tinggi) + app/icon.png + app/apple-icon.png`,
);

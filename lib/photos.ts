import type { ItemDTO, PhotoDTO } from "./types";

/**
 * Foto utama barang: foto varian yang jadi target, lalu varian pertama,
 * lalu foto barang lama yang belum menempel ke varian.
 */
export function coverPhoto(item: ItemDTO): string | null {
  const chosen = item.variants.find((variant) => variant.chosen) ?? item.variants[0];
  if (chosen) {
    const variantPhoto = item.photos.find((photo) => photo.variantId === chosen.id);
    if (variantPhoto) return variantPhoto.file;
  }

  return item.photos[0]?.file ?? null;
}

/** Semua foto barang urut varian, fallback ke foto lama yang tidak punya varian. */
export function itemPhotos(item: ItemDTO): PhotoDTO[] {
  const ordered: PhotoDTO[] = [];

  for (const variant of item.variants) {
    const photo = item.photos.find((entry) => entry.variantId === variant.id);
    if (photo) ordered.push(photo);
  }

  return ordered.length > 0 ? ordered : item.photos;
}

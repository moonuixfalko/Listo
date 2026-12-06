export type Priority = "must" | "high" | "medium" | "low";

export type VariantDTO = {
  id: number;
  label: string;
  color: string;
  size: string;
  store: string;
  url: string;
  price: number;
  chosen: boolean;
};

export type PhotoDTO = { id: number; file: string; variantId: number | null };

export type TagDTO = { id: number; name: string };
export type TagOption = TagDTO & { count: number };

export type SavingEntry = {
  id: number;
  amount: number;
  source: string;
  savedOn: string;
  createdAt: string;
};

export type PriceEvent = {
  id: number;
  variantId: number;
  variantLabel: string;
  price: number;
  recordedAt: string;
};

export type ItemDTO = {
  id: number;
  boardId: number;
  boardName: string;
  categoryId: number;
  categoryName: string;
  tags: TagDTO[];
  name: string;
  note: string;
  storeUrl: string;
  priority: Priority | null;
  targetDate: string | null;
  pinned: boolean;
  pinRank: number | null;
  acquired: boolean;
  acquiredOn: string | null;
  archived: boolean;
  archivedOn: string | null;
  purchased: boolean;
  purchasedOn: string | null;
  createdAt: string;
  photos: PhotoDTO[];
  variants: VariantDTO[];
  savings: SavingEntry[];
  priceHistory: PriceEvent[];
};

export type BoardDTO = {
  id: number;
  categoryId: number;
  name: string;
  itemCount: number;
};

export type CategoryDTO = {
  id: number;
  name: string;
  boards: BoardDTO[];
};

export type Collection = {
  categories: CategoryDTO[];
  items: ItemDTO[];
  tags: TagOption[];
};

export type VariantInput = {
  id?: number;
  label: string;
  color: string;
  size: string;
  store: string;
  url: string;
  price: number;
  chosen: boolean;
};

export type ItemInput = {
  id?: number;
  boardId: number;
  name: string;
  note: string;
  storeUrl: string;
  priority: Priority | null;
  targetDate: string | null;
  variants: VariantInput[];
  tagIds?: number[];
};

export type ActionResult = {
  ok: boolean;
  message?: string;
};

export type SaveItemResult = ActionResult & {
  id?: number;
  /** id varian sesuai urutan input, dipakai untuk mengunggah foto per varian. */
  variantIds?: number[];
};

export type CategoryFilter = {
  q: string;
  categoryId: number | null;
  boardId: number | null;
  tagId: number | null;
  view: "catalog" | "archive" | "purchased";
  status: "all" | "progress" | "acquired";
  priority: Priority | null;
  minPrice: number | null;
  maxPrice: number | null;
  sort: "newest" | "price_asc" | "price_desc" | "priority";
};

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  createTagAction,
  deletePhotoAction,
  linkPhotoAction,
  saveItemAction,
  uploadPhotoAction,
} from "@/app/actions";
import { moneyInputValue, parseRupiah } from "@/lib/money";
import type { Priority, VariantInput } from "@/lib/types";
import Modal from "./Modal";
import { useShell } from "./shell-context";
import { IconClose, IconPlus, IconTrash } from "./icons";

type VariantPhoto = { id: number; file: string };

type VariantDraft = {
  key: string;
  id?: number;
  label: string;
  color: string;
  size: string;
  store: string;
  price: string;
  photo: VariantPhoto | null;
  photoFile: File | null;
  photoUrl: string;
  removePhoto: boolean;
};

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "must", label: "Must Have" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

let draftCounter = 0;

function nextKey(): string {
  draftCounter += 1;
  return `draft-${draftCounter}`;
}

function emptyVariant(): VariantDraft {
  return {
    key: nextKey(),
    label: "",
    color: "",
    size: "",
    store: "",
    price: "",
    photo: null,
    photoFile: null,
    photoUrl: "",
    removePhoto: false,
  };
}

export default function ItemFormModal() {
  const router = useRouter();
  const { form, closeForm, collection, boardOptions, showNotice } = useShell();

  const editingItem =
    form?.mode === "edit"
      ? collection.items.find((item) => item.id === form.itemId)
      : undefined;

  const [boardId, setBoardId] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [storeUrl, setStoreUrl] = useState("");
  const [priority, setPriority] = useState<"" | Priority>("");
  const [targetDate, setTargetDate] = useState("");
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [chosenIndex, setChosenIndex] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [tagPending, setTagPending] = useState(false);

  useEffect(() => {
    if (!form) return;

    if (form.mode === "edit") {
      const item = collection.items.find((entry) => entry.id === form.itemId);
      setName(item?.name ?? "");
      setNote(item?.note ?? "");
      setStoreUrl(item?.storeUrl ?? "");
      setPriority(item?.priority ?? "");
      setTargetDate(item?.targetDate ?? "");
      setBoardId(String(item?.boardId ?? ""));
      setTagIds(item ? item.tags.map((tag) => tag.id) : []);

      const variantPhotos = item?.photos ?? [];
      const drafts = item
        ? item.variants.map((variant) => ({
            key: nextKey(),
            id: variant.id,
            label: variant.label,
            color: variant.color,
            size: variant.size,
            store: variant.store,
            price: moneyInputValue(variant.price),
            photo:
              variantPhotos.find((photo) => photo.variantId === variant.id) ?? null,
            photoFile: null,
            photoUrl: "",
            removePhoto: false,
          }))
        : [emptyVariant()];

      setVariants(drafts.length > 0 ? drafts : [emptyVariant()]);
      setChosenIndex(
        Math.max(
          0,
          item?.variants.findIndex((variant) => variant.chosen) ?? 0,
        ),
      );
    } else {
      setName("");
      setNote("");
      setStoreUrl("");
      setPriority("");
      setTargetDate("");
      setTagIds([]);
      setBoardId(String(form.boardId ?? boardOptions[0]?.id ?? ""));
      setVariants([emptyVariant()]);
      setChosenIndex(0);
    }

    setError(null);
    setPending(false);
  }, [form]);

  const open = Boolean(form);

  const submitNewTag = async (event: FormEvent) => {
    event.preventDefault();
    setTagPending(true);
    setTagError(null);

    const result = await createTagAction(newTagName);

    setTagPending(false);

    if (!result.ok) {
      setTagError(result.message ?? "Gagal menambah tag.");
      return;
    }

    setNewTagName("");
    setAddingTag(false);
    router.refresh();
  };

  const updateVariant = (key: string, patch: Partial<VariantDraft>) => {
    setVariants((current) =>
      current.map((variant) =>
        variant.key === key ? { ...variant, ...patch } : variant,
      ),
    );
  };

  const addVariant = () => setVariants((current) => [...current, emptyVariant()]);

  const removeVariant = (key: string) => {
    setVariants((current) => {
      if (current.length <= 1) return current;
      const index = current.findIndex((variant) => variant.key === key);
      const next = current.filter((variant) => variant.key !== key);
      setChosenIndex((currentIndex) => {
        if (index === -1) return currentIndex;
        if (index === currentIndex) return 0;
        return index < currentIndex ? currentIndex - 1 : currentIndex;
      });
      return next;
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    const numericBoard = Number(boardId);
    if (!numericBoard) {
      setError("Pilih board dulu. Buat di halaman Category kalau belum ada.");
      return;
    }

    if (!name.trim()) {
      setError("Nama barang belum diisi.");
      return;
    }

    const payload: VariantInput[] = variants.map((variant, index) => ({
      id: variant.id,
      label: variant.label,
      color: variant.color,
      size: variant.size,
      store: variant.store,
      url: "",
      price: parseRupiah(variant.price),
      chosen: index === chosenIndex,
    }));

    setPending(true);
    setError(null);

    const result = await saveItemAction({
      id: form?.mode === "edit" ? form.itemId : undefined,
      boardId: numericBoard,
      name: name.trim(),
      note,
      storeUrl,
      priority: priority === "" ? null : priority,
      targetDate: targetDate || null,
      variants: payload,
      tagIds,
    });

    if (!result.ok || !result.id) {
      setPending(false);
      setError(result.message ?? "Gagal menyimpan barang.");
      return;
    }

    const itemId = result.id;
    const variantIds = result.variantIds ?? [];
    const issues: string[] = [];

    for (const [index, variant] of variants.entries()) {
      const variantId = variantIds[index] ?? variant.id ?? null;
      if (variantId === null) continue;

      if (variant.photoFile) {
        const data = new FormData();
        data.append("photo", variant.photoFile);
        const response = await uploadPhotoAction(itemId, data, variantId);
        if (!response.ok) issues.push(response.message ?? "foto varian gagal diunggah");
        continue;
      }

      if (variant.photoUrl.trim()) {
        const response = await linkPhotoAction(itemId, variant.photoUrl.trim(), variantId);
        if (!response.ok) issues.push(response.message ?? "tautan foto varian gagal");
        continue;
      }

      if (variant.removePhoto && variant.photo) {
        const response = await deletePhotoAction(variant.photo.id);
        if (!response.ok) issues.push(response.message ?? "foto varian gagal dihapus");
      }
    }

    setPending(false);
    closeForm();
    router.refresh();

    if (issues.length > 0) {
      showNotice(
        `Barang tersimpan, tetapi ${issues.length} foto bermasalah: ${issues[0]}`,
      );
    }
  };

  return (
    <Modal open={open} onClose={closeForm} label="Formulir barang" wide>
      <form onSubmit={submit} className="p-6 pt-14 md:p-10 md:pt-16">
        <p className="font-sans text-[11px] text-ink-soft">
          {editingItem ? "Ubah keinginan" : "Keinginan baru"}
        </p>
        <h2 className="mt-1 font-display text-[30px] leading-none text-ink md:text-[40px]">
          {editingItem ? editingItem.name : "Tambah barang"}
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="font-sans text-[11px] text-ink-soft">Board</span>
            <select
              value={boardId}
              onChange={(event) => setBoardId(event.target.value)}
              className="mt-1 h-11 w-full cursor-pointer border-b border-ink/25 bg-transparent font-sans text-[14px] text-ink focus:border-ochre focus:outline-none"
            >
              <option value="">Pilih board…</option>
              {collection.categories.map((category) => (
                <optgroup key={category.id} label={category.name}>
                  {category.boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {category.name} / {board.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="font-sans text-[11px] text-ink-soft">Nama barang</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Sepatu lari, lampu meja…"
              className="mt-1 h-11 w-full border-b border-ink/25 bg-transparent font-sans text-[14px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-5">
          <p className="font-sans text-[11px] text-ink-soft">Prioritas (opsional)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPriority("")}
              aria-pressed={priority === ""}
              className={`rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                priority === ""
                  ? "border-espresso bg-espresso text-cream"
                  : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
              }`}
            >
              Tanpa
            </button>

            {PRIORITY_OPTIONS.map((option) => {
              const active = priority === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPriority(option.value)}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                    active
                      ? "border-espresso bg-espresso text-cream"
                      : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-sans text-[11px] text-ink-soft">Tag (opsional)</p>
            <button
              type="button"
              onClick={() => {
                setAddingTag((current) => !current);
                setTagError(null);
              }}
              aria-expanded={addingTag}
              className="inline-flex items-center gap-1 font-sans text-[11px] text-ink-soft underline-offset-4 transition-colors duration-500 ease-[var(--ease-listo)] hover:text-ink hover:underline"
            >
              <IconPlus className="h-3 w-3" />
              Tag baru
            </button>
          </div>

          {addingTag ? (
            <form onSubmit={submitNewTag} className="mt-2">
              <label htmlFor="tag-form-baru" className="sr-only">
                Nama tag baru
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="tag-form-baru"
                  value={newTagName}
                  onChange={(event) => setNewTagName(event.target.value)}
                  placeholder="Hadiah, Skincare…"
                  autoComplete="off"
                  className="h-9 w-full max-w-[220px] border-b border-ink/25 bg-transparent font-sans text-[12px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={tagPending}
                  className="h-9 shrink-0 rounded-full bg-espresso px-3 font-sans text-[11px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:opacity-60"
                >
                  {tagPending ? "…" : "Simpan tag"}
                </button>
              </div>
              {tagError ? (
                <p role="alert" className="mt-2 font-sans text-[11px] text-rust">
                  {tagError}
                </p>
              ) : null}
            </form>
          ) : null}

          {collection.tags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {collection.tags.map((tag) => {
                const active = tagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      setTagIds((current) =>
                        active
                          ? current.filter((id) => id !== tag.id)
                          : [...current, tag.id],
                      )
                    }
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1.5 font-sans text-[12px] transition-colors duration-500 ease-[var(--ease-listo)] ${
                      active
                        ? "border-espresso bg-espresso text-cream"
                        : "border-ink/25 text-ink-soft hover:border-ink/60 hover:text-ink"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 font-sans text-[12px] text-ink-soft">
              Belum ada tag. Tambah lewat tombol “Tag baru” di atas, langsung
              bisa dipakai untuk barang ini.
            </p>
          )}
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="font-sans text-[11px] text-ink-soft">
              Target tanggal (opsional)
            </span>
            <input
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              className="mt-1 h-11 w-full border-b border-ink/25 bg-transparent font-sans text-[14px] text-ink focus:border-ochre focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="font-sans text-[11px] text-ink-soft">
              Tautan toko (opsional)
            </span>
            <input
              value={storeUrl}
              onChange={(event) => setStoreUrl(event.target.value)}
              placeholder="https://…"
              inputMode="url"
              className="mt-1 h-11 w-full border-b border-ink/25 bg-transparent font-sans text-[14px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
            />
          </label>
        </div>

        <label className="mt-5 block">
          <span className="font-sans text-[11px] text-ink-soft">
            Why I want this
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="Alasan singkat kenapa barang ini masuk wishlist."
            className="mt-1 w-full border-b border-ink/25 bg-transparent font-sans text-[14px] leading-relaxed text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
          />
        </label>

        <div className="mt-6 border-t rule-ink pt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-[18px] text-ink">
              Varian & harga
            </p>
            <button
              type="button"
              onClick={addVariant}
              className="inline-flex items-center gap-1.5 font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
            >
              <IconPlus className="h-3.5 w-3.5" />
              Tambah varian
            </button>
          </div>

          <p className="mt-1 font-sans text-[11px] text-ink-soft">
            Satu varian dipilih sebagai target tabungan (harga yang dipakai untuk
            progres). Tiap varian menyimpan fotonya sendiri.
          </p>

          <div className="mt-3 space-y-3">
            {variants.map((variant, index) => (
              <div key={variant.key} className="border border-ink/15 p-3">
                <div className="flex items-start justify-between gap-3">
                  <label className="inline-flex items-center gap-2 font-sans text-[11px] text-ink-soft">
                    <input
                      type="radio"
                      name="varian-target"
                      checked={index === chosenIndex}
                      onChange={() => setChosenIndex(index)}
                      className="h-3.5 w-3.5 accent-ochre"
                    />
                    Target
                  </label>

                  <button
                    type="button"
                    onClick={() => removeVariant(variant.key)}
                    disabled={variants.length <= 1}
                    aria-label="Hapus varian"
                    className="text-ink-soft transition-colors duration-500 ease-[var(--ease-listo)] hover:text-rust disabled:opacity-30"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <input
                    value={variant.label}
                    onChange={(event) =>
                      updateVariant(variant.key, { label: event.target.value })
                    }
                    placeholder="Label (mis. Botol besar)"
                    aria-label="Label varian"
                    className="h-9 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                  />
                  <input
                    value={variant.price}
                    onChange={(event) =>
                      updateVariant(variant.key, { price: event.target.value })
                    }
                    placeholder="Harga (Rp)"
                    inputMode="numeric"
                    aria-label="Harga varian"
                    className="h-9 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none tnum"
                  />
                  <input
                    value={variant.color}
                    onChange={(event) =>
                      updateVariant(variant.key, { color: event.target.value })
                    }
                    placeholder="Warna"
                    aria-label="Warna varian"
                    className="h-9 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                  />
                  <input
                    value={variant.size}
                    onChange={(event) =>
                      updateVariant(variant.key, { size: event.target.value })
                    }
                    placeholder="Ukuran"
                    aria-label="Ukuran varian"
                    className="h-9 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                  />
                  <input
                    value={variant.store}
                    onChange={(event) =>
                      updateVariant(variant.key, { store: event.target.value })
                    }
                    placeholder="Toko"
                    aria-label="Toko varian"
                    className="h-9 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-3">
                  {variant.photo && !variant.removePhoto ? (
                    <span className="inline-flex items-center gap-2 border border-ink/15 px-2 py-1 font-sans text-[11px] text-ink-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={variant.photo.file}
                        alt=""
                        className="h-8 w-8 object-cover"
                      />
                      Foto tersimpan
                      <button
                        type="button"
                        onClick={() =>
                          updateVariant(variant.key, { removePhoto: true })
                        }
                        aria-label="Hapus foto varian ini"
                        className="text-ink-soft hover:text-rust"
                      >
                        <IconClose className="h-3 w-3" />
                      </button>
                    </span>
                  ) : null}

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/30 px-3 py-1.5 font-sans text-[11px] text-ink transition-colors duration-500 ease-[var(--ease-listo)] hover:border-ink/70">
                    <IconPlus className="h-3 w-3" />
                    {variant.photoFile ? "Ganti foto" : "Pilih foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={(event) => {
                        const picked = event.target.files?.[0] ?? null;
                        if (picked) {
                          updateVariant(variant.key, {
                            photoFile: picked,
                            removePhoto: false,
                          });
                        }
                        event.target.value = "";
                      }}
                      className="sr-only"
                      aria-label={`Pilih foto untuk varian ${variant.label || index + 1}`}
                    />
                  </label>

                  {variant.photoFile ? (
                    <span className="max-w-[160px] truncate font-sans text-[11px] text-ink-soft">
                      {variant.photoFile.name}
                    </span>
                  ) : null}

                  {variant.removePhoto ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateVariant(variant.key, { removePhoto: false })
                      }
                      className="font-sans text-[11px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                    >
                      Batalkan hapus
                    </button>
                  ) : null}

                  <input
                    value={variant.photoUrl}
                    onChange={(event) =>
                      updateVariant(variant.key, { photoUrl: event.target.value })
                    }
                    placeholder="atau tautan gambar https://…"
                    aria-label="Tautan gambar varian"
                    inputMode="url"
                    className="h-9 min-w-[180px] flex-1 border-b border-ink/20 bg-transparent font-sans text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-ochre focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-4 font-sans text-[12px] text-rust">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t rule-ink pt-4">
          <button
            type="submit"
            disabled={pending}
            className="group inline-flex items-center gap-3 rounded-full bg-espresso px-5 py-2.5 font-sans text-[13px] text-cream transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-espresso-soft disabled:opacity-60"
          >
            {pending ? "Menyimpan…" : "Simpan barang"}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream/15 transition-transform duration-500 ease-[var(--ease-listo)] group-hover:-translate-y-px group-hover:translate-x-0.5">
              <IconPlus className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={closeForm}
            className="font-sans text-[12px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            Batal
          </button>
        </div>
      </form>
    </Modal>
  );
}

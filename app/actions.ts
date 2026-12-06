"use server";

import { revalidatePath } from "next/cache";
import * as store from "@/lib/mutations";
import type {
  ActionResult,
  ItemInput,
  SaveItemResult,
} from "@/lib/types";

function refresh(): void {
  revalidatePath("/", "layout");
}

export async function createCategoryAction(name: string) {
  const result = store.createCategory(name);
  if (result.ok) refresh();
  return result;
}

export async function renameCategoryAction(id: number, name: string) {
  const result = store.renameCategory(id, name);
  if (result.ok) refresh();
  return result;
}

export async function deleteCategoryAction(id: number) {
  const result = store.deleteCategory(id);
  if (result.ok) refresh();
  return result;
}

export async function createBoardAction(categoryId: number, name: string) {
  const result = store.createBoard(categoryId, name);
  if (result.ok) refresh();
  return result;
}

export async function renameBoardAction(id: number, name: string) {
  const result = store.renameBoard(id, name);
  if (result.ok) refresh();
  return result;
}

export async function deleteBoardAction(id: number) {
  const result = store.deleteBoard(id);
  if (result.ok) refresh();
  return result;
}

export async function createTagAction(name: string) {
  const result = store.createTag(name);
  if (result.ok) refresh();
  return result;
}

export async function deleteTagAction(id: number) {
  const result = store.deleteTag(id);
  if (result.ok) refresh();
  return result;
}

export async function saveItemAction(input: ItemInput): Promise<SaveItemResult> {
  const result = store.saveItem(input);
  if (result.ok) refresh();
  return result;
}

export async function deleteItemAction(id: number) {
  const result = store.deleteItem(id);
  if (result.ok) refresh();
  return result;
}

export async function togglePinAction(id: number) {
  const result = store.togglePin(id);
  if (result.ok) refresh();
  return result;
}

export async function setAcquiredAction(id: number, acquired: boolean) {
  const result = store.setAcquired(id, acquired);
  if (result.ok) refresh();
  return result;
}

export async function setPurchasedAction(id: number, purchased: boolean) {
  const result = store.setPurchased(id, purchased);
  if (result.ok) refresh();
  return result;
}

export async function moveItemsAction(ids: number[], boardId: number) {
  const result = store.moveItems(ids, boardId);
  if (result.ok) refresh();
  return result;
}

export async function setArchivedAction(id: number, archived: boolean) {
  const result = store.setArchived(id, archived);
  if (result.ok) refresh();
  return result;
}

export async function addSavingAction(input: store.SavingInput) {
  const result = store.addSaving(input);
  if (result.ok) refresh();
  return result;
}

export async function deleteSavingAction(id: number) {
  const result = store.deleteSaving(id);
  if (result.ok) refresh();
  return result;
}

export async function uploadPhotoAction(
  itemId: number,
  formData: FormData,
  variantId: number | null = null,
): Promise<ActionResult> {
  const file = formData.get("photo");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih berkas foto dulu." };
  }

  const result = await store.uploadPhoto(itemId, file, variantId);
  if (result.ok) refresh();
  return result;
}

export async function linkPhotoAction(
  itemId: number,
  url: string,
  variantId: number | null = null,
) {
  const result = await store.linkPhoto(itemId, url, variantId);
  if (result.ok) refresh();
  return result;
}

export async function deletePhotoAction(id: number) {
  const result = store.deletePhoto(id);
  if (result.ok) refresh();
  return result;
}

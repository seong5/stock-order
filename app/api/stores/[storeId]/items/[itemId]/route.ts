// 품목 하나의 수정과 삭제 API (주소의 매장에 속한 품목만 다룬다)

import { MESSAGES, emptyResponse, errorResponse, jsonResponse, readJsonBody, serverErrorResponse } from "@/lib/api";
import { ITEM_COLUMNS, parseItemPatch, toItem, toRow, type ItemRow } from "@/lib/items";
import { isUuid, isValidStoreId } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";

type Context = RouteContext<"/api/stores/[storeId]/items/[itemId]">;

export async function PATCH(request: Request, ctx: Context) {
  const { storeId, itemId } = await ctx.params;
  if (!isValidStoreId(storeId)) return errorResponse(404, MESSAGES.storeNotFound);
  if (!isUuid(itemId)) return errorResponse(404, MESSAGES.itemNotFound);

  const parsed = parseItemPatch(await readJsonBody(request));
  if (!parsed.ok) return errorResponse(400, parsed.message);

  const quantityChecked = parsed.value.currentQty !== undefined;
  const changes = {
    ...toRow(parsed.value),
    ...(quantityChecked ? { updated_at: new Date().toISOString() } : {}),
  };

  try {
    const { data, error } = await getSupabase()
      .from("items")
      .update(changes)
      .eq("id", itemId)
      .eq("store_id", storeId)
      .select(ITEM_COLUMNS)
      .returns<ItemRow[]>()
      .maybeSingle();
    if (error) return serverErrorResponse("items.update", MESSAGES.saveFailed, error);
    if (!data) return errorResponse(404, MESSAGES.itemNotFound);

    return jsonResponse({ item: toItem(data) });
  } catch (error) {
    return serverErrorResponse("items.update", MESSAGES.saveFailed, error);
  }
}

export async function DELETE(_request: Request, ctx: Context) {
  const { storeId, itemId } = await ctx.params;
  if (!isValidStoreId(storeId)) return errorResponse(404, MESSAGES.storeNotFound);
  if (!isUuid(itemId)) return errorResponse(404, MESSAGES.itemNotFound);

  try {
    const { data, error } = await getSupabase()
      .from("items")
      .delete()
      .eq("id", itemId)
      .eq("store_id", storeId)
      .select("id");
    if (error) return serverErrorResponse("items.delete", MESSAGES.deleteFailed, error);
    if (data.length === 0) return errorResponse(404, MESSAGES.itemNotFound);

    return emptyResponse();
  } catch (error) {
    return serverErrorResponse("items.delete", MESSAGES.deleteFailed, error);
  }
}

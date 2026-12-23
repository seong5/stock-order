// 빈 매장에 예시 품목을 한 번에 채우는 API

import { MESSAGES, errorResponse, jsonResponse, serverErrorResponse } from "@/lib/api";
import { ITEM_COLUMNS, sortItems, toItem, toRow, type ItemRow } from "@/lib/items";
import { SAMPLE_ITEMS } from "@/lib/sample-items";
import { isValidStoreId } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";

export async function POST(_request: Request, ctx: RouteContext<"/api/stores/[storeId]/items/sample">) {
  const { storeId } = await ctx.params;
  if (!isValidStoreId(storeId)) return errorResponse(404, MESSAGES.storeNotFound);

  try {
    const supabase = getSupabase();

    const { count, error: countError } = await supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId);
    if (countError) return serverErrorResponse("items.sample.count", MESSAGES.saveFailed, countError);
    if ((count ?? 0) > 0) return errorResponse(409, "이미 품목이 있는 매장에는 예시 품목을 넣을 수 없습니다.");

    const { data, error } = await supabase
      .from("items")
      .insert(SAMPLE_ITEMS.map((item) => ({ ...toRow(item), store_id: storeId })))
      .select(ITEM_COLUMNS)
      .returns<ItemRow[]>();
    if (error) return serverErrorResponse("items.sample.create", MESSAGES.saveFailed, error);

    return jsonResponse({ items: sortItems(data.map(toItem)) }, 201);
  } catch (error) {
    return serverErrorResponse("items.sample.create", MESSAGES.saveFailed, error);
  }
}

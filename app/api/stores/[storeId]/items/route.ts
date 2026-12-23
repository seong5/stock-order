// 매장의 품목 조회와 등록 API

import { MESSAGES, errorResponse, jsonResponse, readJsonBody, serverErrorResponse } from "@/lib/api";
import { ITEM_COLUMNS, LIMITS, parseNewItem, sortItems, toItem, toRow, type ItemRow } from "@/lib/items";
import { isValidStoreId } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";

type Context = RouteContext<"/api/stores/[storeId]/items">;

export async function GET(_request: Request, ctx: Context) {
  const { storeId } = await ctx.params;
  if (!isValidStoreId(storeId)) return errorResponse(404, MESSAGES.storeNotFound);

  try {
    const { data, error } = await getSupabase()
      .from("items")
      .select(ITEM_COLUMNS)
      .eq("store_id", storeId)
      .returns<ItemRow[]>();
    if (error) return serverErrorResponse("items.list", MESSAGES.loadFailed, error);

    return jsonResponse({ items: sortItems(data.map(toItem)) });
  } catch (error) {
    return serverErrorResponse("items.list", MESSAGES.loadFailed, error);
  }
}

export async function POST(request: Request, ctx: Context) {
  const { storeId } = await ctx.params;
  if (!isValidStoreId(storeId)) return errorResponse(404, MESSAGES.storeNotFound);

  const parsed = parseNewItem(await readJsonBody(request));
  if (!parsed.ok) return errorResponse(400, parsed.message);

  try {
    const supabase = getSupabase();

    const { count, error: countError } = await supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId);
    if (countError) return serverErrorResponse("items.count", MESSAGES.saveFailed, countError);
    if ((count ?? 0) >= LIMITS.itemsPerStore) {
      return errorResponse(409, `품목은 최대 ${LIMITS.itemsPerStore}개까지 등록할 수 있습니다.`);
    }

    const { data, error } = await supabase
      .from("items")
      .insert({ ...toRow(parsed.value), store_id: storeId })
      .select(ITEM_COLUMNS)
      .returns<ItemRow[]>()
      .single();
    if (error) return serverErrorResponse("items.create", MESSAGES.saveFailed, error);

    return jsonResponse({ item: toItem(data) }, 201);
  } catch (error) {
    return serverErrorResponse("items.create", MESSAGES.saveFailed, error);
  }
}

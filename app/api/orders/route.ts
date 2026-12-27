// 주문 기록 조회, 주문 완료(기록 남기고 발주에서 빼기), 되돌리기(기록 지우고 다시 담기) API

import { MESSAGES, errorResponse, jsonResponse, readJsonBody, serverErrorResponse } from "@/lib/api";
import { ITEM_COLUMNS, toItem, type ItemRow } from "@/lib/items";
import { normalizeSupplier } from "@/lib/order";
import { ORDER_COLUMNS, ORDER_LIMITS, keepSince, parseOrderIds, parseOrderLines, toOrder, type OrderRow } from "@/lib/orders";
import { getStoreId, isUuid } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("orders")
      .select(ORDER_COLUMNS)
      .eq("store_id", getStoreId())
      .gte("ordered_at", keepSince())
      .order("ordered_at", { ascending: false })
      .limit(ORDER_LIMITS.listSize)
      .returns<OrderRow[]>();
    if (error) return serverErrorResponse("orders.list", MESSAGES.loadFailed, error);

    return jsonResponse({ orders: data.map(toOrder) });
  } catch (error) {
    return serverErrorResponse("orders.list", MESSAGES.loadFailed, error);
  }
}

export async function POST(request: Request) {
  const parsed = parseOrderLines(await readJsonBody(request));
  if (!parsed.ok) return errorResponse(400, parsed.message);

  const lines = parsed.value;
  const itemIds = lines.map((line) => line.itemId);
  if (!itemIds.every(isUuid)) return errorResponse(404, MESSAGES.itemNotFound);

  try {
    const supabase = getSupabase();
    const storeId = getStoreId();

    const { data: found, error: findError } = await supabase
      .from("items")
      .select("id, name, supplier")
      .eq("store_id", storeId)
      .in("id", itemIds)
      .returns<Pick<ItemRow, "id" | "name" | "supplier">[]>();
    if (findError) return serverErrorResponse("orders.items", MESSAGES.saveFailed, findError);
    if (found.length !== itemIds.length) return errorResponse(404, MESSAGES.itemNotFound);

    const qtyByItem = new Map(lines.map((line) => [line.itemId, line.qty]));
    const { data: orders, error: insertError } = await supabase
      .from("orders")
      .insert(
        found.map((item) => ({
          store_id: storeId,
          item_id: item.id,
          name: item.name,
          supplier: normalizeSupplier(item.supplier),
          qty: qtyByItem.get(item.id),
        })),
      )
      .select(ORDER_COLUMNS)
      .returns<OrderRow[]>();
    if (insertError) return serverErrorResponse("orders.create", MESSAGES.saveFailed, insertError);

    const { data: items, error: clearError } = await supabase
      .from("items")
      .update({ order_qty: null })
      .eq("store_id", storeId)
      .in("id", itemIds)
      .select(ITEM_COLUMNS)
      .returns<ItemRow[]>();
    if (clearError) {
      await supabase
        .from("orders")
        .delete()
        .eq("store_id", storeId)
        .in(
          "id",
          orders.map((order) => order.id),
        );
      return serverErrorResponse("orders.clear", MESSAGES.saveFailed, clearError);
    }

    const { error: cleanupError } = await supabase
      .from("orders")
      .delete()
      .eq("store_id", storeId)
      .lt("ordered_at", keepSince());
    if (cleanupError) serverErrorResponse("orders.cleanup", MESSAGES.saveFailed, cleanupError);

    return jsonResponse({ orders: orders.map(toOrder), items: items.map(toItem) }, 201);
  } catch (error) {
    return serverErrorResponse("orders.create", MESSAGES.saveFailed, error);
  }
}

export async function DELETE(request: Request) {
  const parsed = parseOrderIds(await readJsonBody(request));
  if (!parsed.ok) return errorResponse(400, parsed.message);

  const orderIds = parsed.value;
  if (!orderIds.every(isUuid)) return errorResponse(404, MESSAGES.orderNotFound);

  try {
    const supabase = getSupabase();
    const storeId = getStoreId();

    const { data: orders, error: findError } = await supabase
      .from("orders")
      .select(ORDER_COLUMNS)
      .eq("store_id", storeId)
      .in("id", orderIds)
      .returns<OrderRow[]>();
    if (findError) return serverErrorResponse("orders.find", MESSAGES.saveFailed, findError);
    if (orders.length === 0) return errorResponse(404, MESSAGES.orderNotFound);

    const restored = await Promise.all(
      orders
        .filter((order) => order.item_id !== null)
        .map((order) =>
          supabase
            .from("items")
            .update({ order_qty: order.qty })
            .eq("store_id", storeId)
            .eq("id", order.item_id)
            .select(ITEM_COLUMNS)
            .returns<ItemRow[]>(),
        ),
    );
    const restoreError = restored.find((result) => result.error)?.error;
    if (restoreError) return serverErrorResponse("orders.restore", MESSAGES.saveFailed, restoreError);

    const { error: deleteError } = await supabase
      .from("orders")
      .delete()
      .eq("store_id", storeId)
      .in(
        "id",
        orders.map((order) => order.id),
      );
    if (deleteError) return serverErrorResponse("orders.undo", MESSAGES.saveFailed, deleteError);

    return jsonResponse({ items: restored.flatMap((result) => result.data ?? []).map(toItem) });
  } catch (error) {
    return serverErrorResponse("orders.undo", MESSAGES.saveFailed, error);
  }
}

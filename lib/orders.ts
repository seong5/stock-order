// 주문 기록 타입, 입력 검증, 날짜·거래처별 묶기, 품목별 최근 주문 찾기

import { LIMITS, type ParseResult } from "./items";
import { daysAgo, formatDay } from "./time";

export const ORDER_LIMITS = {
  keepDays: 90,
  recentDays: 7,
  listSize: 1000,
} as const;

export type OrderRecord = {
  id: string;
  itemId: string | null;
  name: string;
  supplier: string | null;
  qty: number;
  orderedAt: string;
};

export type OrderRow = {
  id: string;
  item_id: string | null;
  name: string;
  supplier: string | null;
  qty: number;
  ordered_at: string;
};

export type OrderLineInput = { itemId: string; qty: number };

export type OrderSupplierGroup = { supplier: string | null; orders: OrderRecord[] };
export type OrderDay = { key: string; label: string; count: number; groups: OrderSupplierGroup[] };

export const ORDER_COLUMNS = "id, item_id, name, supplier, qty, ordered_at";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const INVALID = "입력값을 확인해 주세요.";

const fail = (message: string) => ({ ok: false, message }) as const;
const pass = <T>(value: T) => ({ ok: true, value }) as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isListWithinLimit(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0 && value.length <= LIMITS.itemsPerStore;
}

export function parseOrderLines(body: unknown): ParseResult<OrderLineInput[]> {
  if (!isRecord(body) || !isListWithinLimit(body.lines)) return fail(INVALID);

  const lines: OrderLineInput[] = [];
  const seen = new Set<string>();
  for (const line of body.lines) {
    if (!isRecord(line) || typeof line.itemId !== "string" || seen.has(line.itemId)) return fail(INVALID);

    const { qty } = line;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > LIMITS.maxQty) {
      return fail(`발주 수량은 1 이상 ${LIMITS.maxQty} 이하의 정수여야 합니다.`);
    }
    seen.add(line.itemId);
    lines.push({ itemId: line.itemId, qty });
  }
  return pass(lines);
}

export function parseOrderIds(body: unknown): ParseResult<string[]> {
  if (!isRecord(body) || !isListWithinLimit(body.orderIds)) return fail(INVALID);

  const ids = body.orderIds;
  if (!ids.every((id): id is string => typeof id === "string")) return fail(INVALID);
  return pass([...new Set(ids)]);
}

export function toOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    itemId: row.item_id,
    name: row.name,
    supplier: row.supplier,
    qty: row.qty,
    orderedAt: row.ordered_at,
  };
}

export function sortOrders(orders: OrderRecord[]): OrderRecord[] {
  return [...orders].sort(
    (a, b) => b.orderedAt.localeCompare(a.orderedAt) || a.name.localeCompare(b.name, "ko") || a.id.localeCompare(b.id),
  );
}

export function keepSince(now: Date = new Date()): string {
  return new Date(now.getTime() - ORDER_LIMITS.keepDays * 86_400_000).toISOString();
}

export function ordersToday(orders: OrderRecord[], now: Date = new Date()): OrderRecord[] {
  return sortOrders(orders.filter((order) => daysAgo(order.orderedAt, now) === 0));
}

export function groupOrdersByDay(orders: OrderRecord[], now: Date = new Date()): OrderDay[] {
  const days = new Map<string, OrderDay>();

  for (const order of sortOrders(orders)) {
    const date = new Date(order.orderedAt);
    if (Number.isNaN(date.getTime())) continue;

    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const day = days.get(key) ?? {
      key,
      label: `${formatDay(order.orderedAt, now)} (${WEEKDAYS[date.getDay()]})`,
      count: 0,
      groups: [],
    };
    days.set(key, day);

    let group = day.groups.find((candidate) => candidate.supplier === order.supplier);
    if (!group) {
      group = { supplier: order.supplier, orders: [] };
      day.groups.push(group);
    }
    group.orders.push(order);
    day.count += 1;
  }

  return [...days.values()].map((day) => ({
    ...day,
    groups: [...day.groups.filter((group) => group.supplier !== null), ...day.groups.filter((group) => group.supplier === null)],
  }));
}

export function latestOrderByItem(orders: OrderRecord[], now: Date = new Date()): Map<string, OrderRecord> {
  const latest = new Map<string, OrderRecord>();

  for (const order of sortOrders(orders)) {
    if (order.itemId === null || latest.has(order.itemId)) continue;

    const days = daysAgo(order.orderedAt, now);
    if (days !== null && days < ORDER_LIMITS.recentDays) latest.set(order.itemId, order);
  }
  return latest;
}

export function formatRecentOrder(order: OrderRecord, now: Date = new Date()): string {
  return `${formatDay(order.orderedAt, now)} 주문 · ${order.qty}개`;
}

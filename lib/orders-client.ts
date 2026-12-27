// 브라우저에서 주문 기록 API를 부르는 함수

import type { Item } from "./items";
import { request } from "./items-client";
import type { OrderLineInput, OrderRecord } from "./orders";

const ORDERS_URL = "/api/orders";

export const ordersApi = {
  list: () => request<{ orders: OrderRecord[] }>(ORDERS_URL, "GET"),
  create: (lines: OrderLineInput[]) =>
    request<{ orders: OrderRecord[]; items: Item[] }>(ORDERS_URL, "POST", { lines }),
  undo: (orderIds: string[]) => request<{ items: Item[] }>(ORDERS_URL, "DELETE", { orderIds }),
};

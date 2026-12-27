// 주문 기록을 불러오고, 방금 남기거나 되돌린 기록을 화면에 반영한다
"use client";

import { useCallback, useEffect, useState } from "react";
import type { LoadState } from "@/components/useItems";
import { ordersApi } from "@/lib/orders-client";
import type { OrderRecord } from "@/lib/orders";

export function useOrders() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    ordersApi.list().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setOrders((current) => {
          const loaded = new Set(result.data.orders.map((order) => order.id));
          return [...current.filter((order) => !loaded.has(order.id)), ...result.data.orders];
        });
        setLoad({ status: "ready" });
      } else {
        setLoad({ status: "error", message: result.message });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  const retry = useCallback(() => {
    setLoad({ status: "loading" });
    setReloadCount((count) => count + 1);
  }, []);

  const add = useCallback((added: OrderRecord[]) => {
    setOrders((current) => [...added, ...current]);
  }, []);

  const remove = useCallback((orderIds: string[]) => {
    setOrders((current) => current.filter((order) => !orderIds.includes(order.id)));
  }, []);

  return { orders, load, retry, add, remove };
}

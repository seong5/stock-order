// 매장 품목을 불러오고, 변경을 화면에 먼저 반영한 뒤 저장한다 (실패하면 되돌린다)
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { itemsApi } from "@/lib/items-client";
import type { Item, ItemInput } from "@/lib/items";

export type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ready" };

const SAVE_DELAY_MS = 300;

export function useItems(storeId: string) {
  const [items, setItems] = useState<Item[]>([]);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0);
  const [saveError, setSaveError] = useState("");

  const confirmed = useRef(new Map<string, Item>());
  const pending = useRef(new Map<string, Partial<ItemInput>>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const latestRequest = useRef(new Map<string, number>());

  useEffect(() => {
    let cancelled = false;
    itemsApi.list(storeId).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        confirmed.current = new Map(result.data.items.map((item) => [item.id, item]));
        setItems(result.data.items);
        setLoad({ status: "ready" });
      } else {
        setLoad({ status: "error", message: result.message });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storeId, reloadCount]);

  const retry = useCallback(() => {
    setLoad({ status: "loading" });
    setReloadCount((count) => count + 1);
  }, []);

  const replaceItem = useCallback((item: Item) => {
    setItems((current) => current.map((it) => (it.id === item.id ? item : it)));
  }, []);

  const flush = useCallback(
    async (itemId: string) => {
      const changes = pending.current.get(itemId);
      if (!changes) return;
      pending.current.delete(itemId);
      timers.current.delete(itemId);

      const requestNumber = (latestRequest.current.get(itemId) ?? 0) + 1;
      latestRequest.current.set(itemId, requestNumber);

      const result = await itemsApi.update(storeId, itemId, changes);
      if (result.ok) confirmed.current.set(itemId, result.data.item);

      const superseded = pending.current.has(itemId) || latestRequest.current.get(itemId) !== requestNumber;
      if (superseded) return;

      const lastSaved = confirmed.current.get(itemId);
      if (lastSaved) replaceItem(lastSaved);
      if (!result.ok) {
        setSaveError(`"${lastSaved?.name ?? "품목"}" 변경을 저장하지 못해 되돌렸습니다. ${result.message}`);
      }
    },
    [storeId, replaceItem],
  );

  const change = useCallback(
    (itemId: string, changes: Partial<ItemInput>) => {
      setSaveError("");
      setItems((current) => current.map((it) => (it.id === itemId ? { ...it, ...changes } : it)));
      pending.current.set(itemId, { ...pending.current.get(itemId), ...changes });

      clearTimeout(timers.current.get(itemId));
      timers.current.set(
        itemId,
        setTimeout(() => void flush(itemId), SAVE_DELAY_MS),
      );
    },
    [flush],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    const waiting = pending.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
      for (const [itemId, changes] of waiting) void itemsApi.update(storeId, itemId, changes);
      activeTimers.clear();
      waiting.clear();
    };
  }, [storeId]);

  const setItemsAndConfirm = useCallback((next: Item[]) => {
    confirmed.current = new Map(next.map((item) => [item.id, item]));
    setItems(next);
  }, []);

  return { items, load, retry, change, saveError, clearSaveError: () => setSaveError(""), setItems: setItemsAndConfirm };
}

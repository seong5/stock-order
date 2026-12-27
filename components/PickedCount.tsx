// 발주에 담은 품목 수를 메뉴와 화면이 함께 쓰도록 전달한다 (메뉴의 "발주 목록" 배지에 쓴다)
"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { itemsApi } from "@/lib/items-client";
import { summarizeItems } from "@/lib/items";

type PickedCount = { count: number | null; setCount: (count: number) => void };

const PickedCountContext = createContext<PickedCount>({ count: null, setCount: () => {} });

export function PickedCountProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState<number | null>(null);

  return <PickedCountContext.Provider value={{ count, setCount }}>{children}</PickedCountContext.Provider>;
}

export function usePickedCount(): number | null {
  return useContext(PickedCountContext).count;
}

export function useReportPickedCount(count: number | null) {
  const { setCount } = useContext(PickedCountContext);

  useEffect(() => {
    if (count !== null) setCount(count);
  }, [count, setCount]);
}

export function useLoadPickedCount() {
  const { count, setCount } = useContext(PickedCountContext);
  const known = count !== null;

  useEffect(() => {
    if (known) return;

    let cancelled = false;
    itemsApi.list().then((result) => {
      if (!cancelled && result.ok) setCount(summarizeItems(result.data.items).picked);
    });
    return () => {
      cancelled = true;
    };
  }, [known, setCount]);
}

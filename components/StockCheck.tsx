// 재고 체크 화면: 품목마다 발주 담기, 수량을 세는 품목은 현재고 입력
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyStepper } from "@/components/QtyStepper";
import { useItems } from "@/components/useItems";
import { STORAGES, STORAGE_LABELS, isQtyManaged, isShort, type Item } from "@/lib/items";
import { suggestOrderQty } from "@/lib/order";
import { formatCheckedAt } from "@/lib/time";

export function StockCheck({ storeId }: { storeId: string }) {
  const { items, load, retry, change, saveError, clearSaveError } = useItems(storeId);
  const [query, setQuery] = useState("");

  if (load.status === "loading") return <ItemsLoading />;
  if (load.status === "error") return <ItemsLoadError load={load} onRetry={retry} />;

  if (items.length === 0) {
    return (
      <section className="flex flex-col gap-3 rounded-xl border border-dashed border-border p-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">아직 등록한 품목이 없습니다</h2>
          <p className="text-sm text-muted">품목을 등록하면 여기에서 떨어진 품목을 눌러 발주에 담을 수 있습니다.</p>
        </div>
        <Link
          href={`/${storeId}/items`}
          className="flex h-14 items-center justify-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground"
        >
          품목 등록하러 가기
        </Link>
      </section>
    );
  }

  const keyword = query.trim().toLowerCase();
  const visible = keyword ? items.filter((item) => item.name.toLowerCase().includes(keyword)) : items;
  const pickedCount = items.filter((item) => item.orderQty !== null).length;

  function togglePick(item: Item) {
    change(item.id, { orderQty: item.orderQty === null ? suggestOrderQty(item.minQty, item.currentQty) : null });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="stock-search" className="sr-only">
          품목 이름 검색
        </label>
        <input
          id="stock-search"
          type="search"
          value={query}
          placeholder="품목 이름 검색"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 w-full rounded-lg border border-border bg-surface px-3 text-base"
        />
      </div>

      <Link
        href={`/${storeId}/order`}
        className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 font-semibold"
      >
        <span>{pickedCount > 0 ? `발주에 담은 품목 ${pickedCount}개` : "발주에 담은 품목이 없습니다"}</span>
        <span className="shrink-0 text-accent">발주 목록 ›</span>
      </Link>

      {visible.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-5 text-center text-muted">
          &quot;{query.trim()}&quot;에 맞는 품목이 없습니다.
        </p>
      )}

      {STORAGES.map((storage) => {
        const group = visible.filter((item) => item.storage === storage);
        if (group.length === 0) return null;

        return (
          <section key={storage} className="flex flex-col gap-2">
            <h2 className="sticky top-0 z-[1] -mx-4 bg-background px-4 py-2 text-sm font-semibold text-muted">
              {STORAGE_LABELS[storage]} {group.length}
            </h2>
            <ul className="flex flex-col gap-2">
              {group.map((item) => {
                const picked = item.orderQty !== null;

                return (
                  <li key={item.id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-semibold break-keep">{item.name}</span>
                        {isQtyManaged(item) && (
                          <span className="text-sm text-muted">
                            기준 {item.minQty}
                            {isShort(item) && <span className="font-semibold text-danger"> · 부족</span>}
                            {" · "}
                            {formatCheckedAt(item.updatedAt)} 체크
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-pressed={picked}
                        onClick={() => togglePick(item)}
                        className={`h-12 shrink-0 rounded-lg px-4 font-semibold ${
                          picked ? "bg-accent text-accent-foreground" : "border border-border"
                        }`}
                      >
                        {picked ? `담음 ${item.orderQty}` : "발주 담기"}
                      </button>
                    </div>
                    {isQtyManaged(item) && (
                      <QtyStepper
                        id={`stock-qty-${item.id}`}
                        label={`${item.name} 현재고`}
                        value={item.currentQty}
                        onChange={(currentQty) => change(item.id, { currentQty })}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <SaveErrorToast message={saveError} onClose={clearSaveError} />
    </div>
  );
}

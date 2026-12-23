// 재고 체크 화면: 요약과 필터, 보관 위치별 표(모바일은 행)에서 현재고 입력과 발주 담기
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyStepper } from "@/components/QtyStepper";
import { useItems } from "@/components/useItems";
import {
  STORAGES,
  STORAGE_LABELS,
  isQtyManaged,
  isShort,
  shortageQty,
  summarizeItems,
  type Item,
  type ItemsSummary,
} from "@/lib/items";
import { NO_SUPPLIER_LABEL, suggestOrderQty } from "@/lib/order";
import { formatCheckedAt } from "@/lib/time";

type FilterKind = keyof ItemsSummary;
type Filter = { kind: FilterKind; ids: Set<string> | null };

const FILTERS: { kind: FilterKind; label: string; empty: string }[] = [
  { kind: "total", label: "전체", empty: "" },
  { kind: "short", label: "부족", empty: "부족한 품목이 없습니다." },
  { kind: "picked", label: "담음", empty: "발주에 담은 품목이 없습니다." },
];

const ROW_GRID =
  "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-2 md:grid-cols-[minmax(0,1fr)_9.5rem_3.5rem_3.5rem_5.5rem] md:gap-x-3 lg:gap-x-5 lg:grid-cols-[minmax(0,1fr)_9.5rem_3.5rem_3.5rem_8rem_7rem_5.5rem]";

function matches(item: Item, kind: FilterKind): boolean {
  if (kind === "short") return isShort(item);
  if (kind === "picked") return item.orderQty !== null;
  return true;
}

export function StockCheck() {
  const { items, load, retry, change, saveError, clearSaveError } = useItems();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>({ kind: "total", ids: null });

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
          href="/items"
          className="flex h-14 items-center justify-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground md:max-w-xs"
        >
          품목 등록하러 가기
        </Link>
      </section>
    );
  }

  const summary = summarizeItems(items);
  const keyword = query.trim().toLowerCase();
  const visible = items.filter(
    (item) => (filter.ids === null || filter.ids.has(item.id)) && item.name.toLowerCase().includes(keyword),
  );
  const activeFilter = FILTERS.find((candidate) => candidate.kind === filter.kind);

  function selectFilter(kind: FilterKind) {
    const ids = kind === "total" ? null : new Set(items.filter((item) => matches(item, kind)).map((item) => item.id));
    setFilter({ kind, ids });
  }

  function togglePick(item: Item) {
    change(item.id, { orderQty: item.orderQty === null ? suggestOrderQty(item.minQty, item.currentQty) : null });
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="품목 골라 보기" className="grid grid-cols-3 gap-2 md:gap-3">
        {FILTERS.map(({ kind, label }) => {
          const active = filter.kind === kind;
          const alert = kind === "short" && summary.short > 0;

          return (
            <button
              key={kind}
              type="button"
              aria-pressed={active}
              onClick={() => selectFilter(kind)}
              className={`flex h-16 flex-col items-start justify-center rounded-xl border bg-surface px-3 text-left md:h-20 md:px-4 ${
                active ? "border-accent ring-1 ring-accent" : "border-border"
              }`}
            >
              <span className="text-sm text-muted">{label}</span>
              <span className={`text-xl font-bold tabular-nums md:text-2xl ${alert ? "text-danger" : ""}`}>
                {summary[kind]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2 md:gap-3">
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
          className="h-12 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-base"
        />
        <Link
          href="/order"
          className="flex h-12 shrink-0 items-center rounded-lg border border-border bg-surface px-4 font-semibold text-accent"
        >
          발주 목록 ›
        </Link>
      </div>

      {visible.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-5 text-center text-muted">
          {keyword ? `"${query.trim()}"에 맞는 품목이 없습니다.` : activeFilter?.empty}
        </p>
      )}

      {visible.length > 0 && (
        <div className="flex flex-col gap-2">
          <div
            aria-hidden="true"
            className={`${ROW_GRID} sticky top-0 z-[2] hidden h-9 border-b border-border bg-background px-[calc(1rem+1px)] text-sm font-semibold text-muted md:grid`}
          >
            <span>품목</span>
            <span className="text-center">현재고</span>
            <span className="text-right">기준</span>
            <span className="text-right">부족</span>
            <span className="hidden lg:block">마지막 체크</span>
            <span className="hidden lg:block">거래처</span>
            <span className="text-center">발주</span>
          </div>

          {STORAGES.map((storage) => {
            const group = visible.filter((item) => item.storage === storage);
            if (group.length === 0) return null;

            return (
              <section key={storage} className="flex flex-col">
                <h2 className="sticky top-0 z-[1] -mx-4 bg-background px-4 py-2 text-sm font-semibold text-muted md:top-9 md:mx-0 md:px-0">
                  {STORAGE_LABELS[storage]} {group.length}
                </h2>
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                  {group.map((item) => (
                    <StockRow key={item.id} item={item} onChange={change} onTogglePick={togglePick} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <SaveErrorToast message={saveError} onClose={clearSaveError} />
    </div>
  );
}

type RowProps = {
  item: Item;
  onChange: (itemId: string, changes: { currentQty: number }) => void;
  onTogglePick: (item: Item) => void;
};

function StockRow({ item, onChange, onTogglePick }: RowProps) {
  const managed = isQtyManaged(item);
  const short = shortageQty(item);
  const picked = item.orderQty !== null;
  const checkedAt = managed ? formatCheckedAt(item.updatedAt) : "";
  const supplier = item.supplier ?? NO_SUPPLIER_LABEL;

  return (
    <li
      className={`${ROW_GRID} px-3 py-2 md:min-h-14 md:px-4 ${
        short > 0 ? "bg-danger/5 shadow-[inset_3px_0_0_var(--danger)]" : ""
      }`}
    >
      <div className={`flex min-w-0 flex-col ${managed ? "col-span-3" : "col-span-2"} md:col-span-1`}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-semibold break-keep">{item.name}</span>
          {checkedAt && <span className="shrink-0 text-xs text-muted md:hidden">{checkedAt}</span>}
        </div>
        <span className="hidden truncate text-sm text-muted md:block lg:hidden">
          {checkedAt && `${checkedAt} · `}
          {supplier}
        </span>
      </div>

      {managed ? (
        <>
          <div className="flex min-w-0 flex-col text-sm leading-tight text-muted md:hidden">
            <span>기준 {item.minQty}</span>
            {short > 0 && <span className="font-semibold text-danger">부족 {short}</span>}
          </div>
          <div className="w-[9.5rem]">
            <QtyStepper
              compact
              id={`stock-qty-${item.id}`}
              label={`${item.name} 현재고`}
              value={item.currentQty}
              onChange={(currentQty) => onChange(item.id, { currentQty })}
            />
          </div>
        </>
      ) : (
        <span className="hidden text-center text-sm text-muted md:block">세지 않음</span>
      )}

      <span className="hidden text-right tabular-nums md:block">{managed ? item.minQty : "–"}</span>
      <span className="hidden text-right tabular-nums md:block">
        {short > 0 ? (
          <span className="font-bold text-danger">
            <span className="sr-only">부족 </span>
            {short}
          </span>
        ) : (
          <span className="text-muted">–</span>
        )}
      </span>
      <span className="hidden text-sm text-muted lg:block">{checkedAt || "–"}</span>
      <span className="hidden truncate text-sm text-muted lg:block">{supplier}</span>

      <button
        type="button"
        aria-pressed={picked}
        aria-label={`${item.name} 발주 담기`}
        onClick={() => onTogglePick(item)}
        className={`h-11 min-w-16 shrink-0 rounded-lg px-2 font-semibold md:w-full ${
          picked ? "bg-accent text-accent-foreground" : "border border-border"
        }`}
      >
        {picked ? `담음 ${item.orderQty}` : "담기"}
      </button>
    </li>
  );
}

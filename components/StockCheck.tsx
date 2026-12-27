// 재고 체크 화면: 보관 위치 탭과 거래처·상태 필터, 표(모바일은 행)에서 현재고 입력과 발주 담기, 최근 주문한 품목 표시, 담은 품목이 있으면 발주 목록으로 가는 하단 바
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyInput } from "@/components/QtyInput";
import { useItems } from "@/components/useItems";
import { useOrders } from "@/components/useOrders";
import {
  STORAGES,
  STORAGE_LABELS,
  isQtyManaged,
  isShort,
  shortageQty,
  summarizeItems,
  type Item,
  type Storage,
} from "@/lib/items";
import { NO_SUPPLIER_LABEL, countSuppliers, normalizeSupplier, suggestOrderQty } from "@/lib/order";
import { formatRecentOrder, latestOrderByItem, type OrderRecord } from "@/lib/orders";
import { formatCheckedAt } from "@/lib/time";

type StatusKind = "short" | "picked";
type StatusFilter = { kind: StatusKind; ids: Set<string> } | null;

const STATUS_FILTERS: { kind: StatusKind; label: string }[] = [
  { kind: "short", label: "부족" },
  { kind: "picked", label: "담음" },
];

const ALL_SUPPLIERS = "all";

function supplierKey(supplier: string | null): string {
  return supplier === null ? "none" : `name:${supplier}`;
}

const ROW_BASE = "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 md:gap-x-4";
const ROW_GRID_COUNTED = `${ROW_BASE} md:grid-cols-[minmax(0,1fr)_4.5rem_3.5rem_3.5rem_5.5rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_4.5rem_3.5rem_3.5rem_minmax(0,1fr)_5.5rem]`;
const ROW_GRID_UNCOUNTED = `${ROW_BASE} md:grid-cols-[minmax(0,1fr)_5.5rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_5.5rem]`;

function matches(item: Item, kind: StatusKind): boolean {
  return kind === "short" ? isShort(item) : item.orderQty !== null;
}

export function StockCheck() {
  const { items, load, retry, change, saveError, clearSaveError } = useItems();
  const { orders } = useOrders();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Storage | "all">("all");
  const [status, setStatus] = useState<StatusFilter>(null);
  const [supplierChoice, setSupplierChoice] = useState(ALL_SUPPLIERS);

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
  const counted = items.some(isQtyManaged);
  const rowGrid = counted ? ROW_GRID_COUNTED : ROW_GRID_UNCOUNTED;
  const lastOrders = latestOrderByItem(orders);
  const keyword = query.trim().toLowerCase();
  const suppliers = countSuppliers(items).map(({ supplier, count }) => ({
    key: supplierKey(supplier),
    label: supplier ?? NO_SUPPLIER_LABEL,
    count,
  }));
  const supplierFilter = suppliers.some(({ key }) => key === supplierChoice) ? supplierChoice : ALL_SUPPLIERS;
  const visible = items.filter(
    (item) =>
      (tab === "all" || item.storage === tab) &&
      (supplierFilter === ALL_SUPPLIERS || supplierKey(normalizeSupplier(item.supplier)) === supplierFilter) &&
      (status === null || status.ids.has(item.id)) &&
      item.name.toLowerCase().includes(keyword),
  );
  const tabs = [
    { value: "all" as const, label: "전체", count: summary.total },
    ...STORAGES.map((storage) => ({
      value: storage,
      label: STORAGE_LABELS[storage],
      count: items.filter((item) => item.storage === storage).length,
    })),
  ];

  function toggleStatus(kind: StatusKind) {
    if (status?.kind === kind) return setStatus(null);
    setStatus({ kind, ids: new Set(items.filter((item) => matches(item, kind)).map((item) => item.id)) });
  }

  function togglePick(item: Item) {
    change(item.id, { orderQty: item.orderQty === null ? suggestOrderQty(item.minQty, item.currentQty) : null });
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="보관 위치" className="-mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 md:-mx-1 md:px-1">
        {tabs.map(({ value, label, count }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`h-11 shrink-0 rounded-lg px-4 font-semibold ${
              tab === value ? "bg-foreground text-background" : "border border-border bg-surface text-muted"
            }`}
          >
            {label} <span className="font-normal tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
        <div className="flex gap-2 md:flex-1">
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
            className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-base"
          />
          {suppliers.length > 1 && (
            <>
              <label htmlFor="stock-supplier" className="sr-only">
                거래처로 골라 보기
              </label>
              <select
                id="stock-supplier"
                value={supplierFilter}
                onChange={(event) => setSupplierChoice(event.target.value)}
                className={`h-11 max-w-[45%] shrink-0 rounded-lg border px-2 text-base font-semibold ${
                  supplierFilter === ALL_SUPPLIERS ? "border-border bg-surface" : "border-accent bg-accent/10 text-accent"
                }`}
              >
                <option value={ALL_SUPPLIERS}>거래처 전체</option>
                {suppliers.map(({ key, label, count }) => (
                  <option key={key} value={key}>
                    {label} {count}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div role="group" aria-label="상태로 골라 보기" className="flex items-center gap-2">
          {STATUS_FILTERS.map(({ kind, label }) => {
            const active = status?.kind === kind;
            const alert = kind === "short" && summary.short > 0;

            return (
              <button
                key={kind}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStatus(kind)}
                className={`flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${
                  active ? "border-accent bg-accent/10 text-accent" : "border-border bg-surface"
                }`}
              >
                {label}
                <span className={`tabular-nums ${alert && !active ? "text-danger" : ""}`}>{summary[kind]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-5 text-center text-muted">
          {keyword ? `"${query.trim()}"에 맞는 품목이 없습니다.` : "조건에 맞는 품목이 없습니다."}
        </p>
      ) : (
        <div className="flex flex-col">
          <div
            aria-hidden="true"
            className={`${rowGrid} sticky top-0 z-[2] hidden h-9 border-b border-border bg-background px-4 text-xs font-semibold text-muted md:grid`}
          >
            <span>품목</span>
            <span className="hidden lg:block">거래처</span>
            {counted && (
              <>
                <span className="text-center">현재고</span>
                <span className="text-center">기준</span>
                <span className="text-center">부족</span>
                <span className="hidden lg:block">마지막 체크</span>
              </>
            )}
            <span className="text-center">발주</span>
          </div>

          {STORAGES.map((storage) => {
            const group = visible.filter((item) => item.storage === storage);
            if (group.length === 0) return null;

            return (
              <section key={storage} className="flex flex-col">
                {tab === "all" && (
                  <h2 className="sticky top-0 z-[1] -mx-4 border-b border-border bg-background px-4 pt-4 pb-1.5 text-lg font-bold text-foreground md:top-9 md:mx-0 md:pt-5">
                    {STORAGE_LABELS[storage]} <span className="font-normal text-muted tabular-nums">{group.length}</span>
                  </h2>
                )}
                <ul className="flex flex-col">
                  {group.map((item) => (
                    <StockRow
                      key={item.id}
                      item={item}
                      lastOrder={lastOrders.get(item.id)}
                      counted={counted}
                      onChange={change}
                      onTogglePick={togglePick}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {summary.picked > 0 && (
        <Link
          href="/order"
          className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[3] mt-2 flex h-14 items-center justify-between gap-3 rounded-xl bg-accent px-5 font-semibold text-accent-foreground shadow-lg hover:bg-accent/90 md:bottom-4"
        >
          <span>
            담은 품목 <span className="tabular-nums">{summary.picked}</span>개
          </span>
          <span aria-hidden="true" className="text-sm">
            발주 목록 보기 ›
          </span>
          <span className="sr-only">발주 목록 보기</span>
        </Link>
      )}

      <SaveErrorToast message={saveError} onClose={clearSaveError} raised={summary.picked > 0} />
    </div>
  );
}

type RowProps = {
  item: Item;
  lastOrder: OrderRecord | undefined;
  counted: boolean;
  onChange: (itemId: string, changes: { currentQty: number }) => void;
  onTogglePick: (item: Item) => void;
};

function StockRow({ item, lastOrder, counted, onChange, onTogglePick }: RowProps) {
  const managed = isQtyManaged(item);
  const short = shortageQty(item);
  const picked = item.orderQty !== null;
  const checkedAt = managed ? formatCheckedAt(item.updatedAt) : "";
  const supplier = item.supplier ?? NO_SUPPLIER_LABEL;

  return (
    <li
      className={`${counted ? ROW_GRID_COUNTED : ROW_GRID_UNCOUNTED} rounded-lg px-3 py-2.5 md:min-h-12 md:px-4 md:py-1 ${
        picked
          ? "bg-accent/10"
          : short > 0
            ? "bg-danger/5 shadow-[inset_3px_0_0_var(--danger)]"
            : "md:hover:bg-subtle"
      }`}
    >
      <div className={`flex min-w-0 flex-col ${managed ? "" : "col-span-2 md:col-span-1"}`}>
        <span className="font-semibold break-keep md:font-medium">
          {picked && (
            <span aria-hidden="true" className="mr-1 font-bold text-accent">
              ✓
            </span>
          )}
          {item.name}
        </span>
        {managed && (
          <span className="text-sm text-muted md:hidden">
            기준 {item.minQty}
            {short > 0 && <span className="font-semibold text-danger"> · 부족 {short}</span>}
            {checkedAt && ` · ${checkedAt}`}
          </span>
        )}
        <span className="hidden truncate text-xs text-muted md:block lg:hidden">
          {checkedAt && `${checkedAt} · `}
          {supplier}
        </span>
        {lastOrder && <span className="text-xs font-semibold text-accent">{formatRecentOrder(lastOrder)}</span>}
      </div>

      <span className="hidden truncate text-sm text-muted lg:block">{supplier}</span>

      {managed ? (
        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="text-xs text-muted md:hidden">
            현재
          </span>
          <QtyInput
            id={`stock-qty-${item.id}`}
            label={`${item.name} 현재고`}
            value={item.currentQty}
            onChange={(currentQty) => onChange(item.id, { currentQty })}
            className="h-11 w-14 text-base md:h-9 md:w-full"
          />
        </div>
      ) : (
        counted && <span className="hidden text-center text-xs text-muted md:block">세지 않음</span>
      )}

      {counted && (
        <>
          <span className="hidden text-center tabular-nums md:block">{managed ? item.minQty : ""}</span>
          <span className="hidden text-center font-bold text-danger tabular-nums md:block">
            {short > 0 && (
              <>
                <span className="sr-only">부족 </span>
                {short}
              </>
            )}
          </span>
          <span className="hidden truncate text-sm text-muted lg:block">{checkedAt}</span>
        </>
      )}

      <button
        type="button"
        aria-pressed={picked}
        aria-label={`${item.name} 발주 담기`}
        onClick={() => onTogglePick(item)}
        className={`h-11 min-w-16 shrink-0 rounded-lg border border-accent px-2 font-semibold whitespace-nowrap md:h-9 md:w-full md:text-sm ${
          picked ? "bg-surface text-accent" : "bg-accent text-accent-foreground"
        }`}
      >
        {picked ? "담기 취소" : "담기"}
      </button>
    </li>
  );
}

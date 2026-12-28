// 발주 목록 화면: 담은 품목을 거래처별 표로 묶고 수량 조절, 상품 보기, 빼기(기록 없이 담기 취소), 품목별·거래처별 주문 완료(주문 기록에 남김), 오늘 주문한 품목, 텍스트 복사를 제공
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, NoticeToast, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyStepper } from "@/components/QtyStepper";
import { SLIP, SLIP_HEAD, SLIP_ROW } from "@/components/slip";
import { useItems } from "@/components/useItems";
import { useOrders } from "@/components/useOrders";
import {
  NO_SUPPLIER_LABEL,
  buildOrderList,
  countOrderLines,
  formatOrderText,
  isCoupang,
  type OrderGroup,
  type OrderLine,
} from "@/lib/order";
import { ordersApi } from "@/lib/orders-client";
import { ordersToday, type OrderRecord } from "@/lib/orders";
import { formatTime } from "@/lib/time";

const ROW_GRID =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_6.5rem_8.5rem_9.5rem] md:gap-x-5";
const GROUP_BUTTON = "h-11 rounded-lg border bg-surface px-3 text-sm font-semibold md:h-9";

const COPY_BUTTON = "h-12 w-full rounded-lg border border-border bg-surface font-semibold";

export function OrderList() {
  const { items, load, retry, change, batch, saveError, clearSaveError } = useItems();
  const history = useOrders();
  const [notice, setNotice] = useState("");
  const [removed, setRemoved] = useState<OrderRecord[]>([]);
  const [unpicked, setUnpicked] = useState<OrderLine | null>(null);

  if (load.status === "loading") return <ItemsLoading />;
  if (load.status === "error") return <ItemsLoadError load={load} onRetry={retry} />;

  const groups = buildOrderList(items);
  const total = countOrderLines(groups);
  const today = ordersToday(history.orders);

  async function copy(target: OrderGroup[], label: string) {
    try {
      await navigator.clipboard.writeText(formatOrderText(target));
      setNotice(`${label} 발주 목록을 복사했습니다.`);
    } catch {
      setNotice("복사하지 못했습니다. 목록을 길게 눌러 직접 복사해 주세요.");
    }
    setRemoved([]);
    setUnpicked(null);
  }

  function unpick(line: OrderLine) {
    change(line.id, { orderQty: null });
    setRemoved([]);
    setUnpicked(line);
    setNotice(`"${line.name}"을(를) 발주 목록에서 뺐습니다.`);
  }

  async function complete(lines: OrderLine[], supplier?: string) {
    setRemoved([]);
    setUnpicked(null);
    setNotice("");
    const result = await batch(
      new Map(lines.map((line) => [line.id, { orderQty: null }])),
      () => ordersApi.create(lines.map((line) => ({ itemId: line.id, qty: line.orderQty }))),
      "주문 완료를 저장하지 못해 되돌렸습니다.",
    );
    if (!result.ok) return;

    history.add(result.data.orders);
    setRemoved(result.data.orders);
    const target = supplier ? `${supplier} ${lines.length}개 품목` : `"${lines[0].name}"`;
    setNotice(`${target}을(를) 주문 완료로 기록했습니다.`);
  }

  async function undo() {
    if (unpicked) {
      change(unpicked.id, { orderQty: unpicked.orderQty });
      setNotice(`"${unpicked.name}"을(를) 다시 담았습니다.`);
      setUnpicked(null);
      return;
    }
    if (removed.length === 0) return;
    const undone = removed;
    setRemoved([]);
    setNotice("");
    const result = await batch(
      new Map(undone.flatMap((order) => (order.itemId ? [[order.itemId, { orderQty: order.qty }]] : []))),
      () => ordersApi.undo(undone.map((order) => order.id)),
      "되돌리지 못했습니다.",
    );
    if (!result.ok) {
      setRemoved(undone);
      setNotice(`${undone.length > 1 ? `${undone.length}개 품목` : `"${undone[0].name}"`}을(를) 아직 되돌리지 못했습니다.`);
      return;
    }

    history.remove(undone.map((order) => order.id));
    setNotice(undone.length > 1 ? `${undone.length}개 품목을 다시 담았습니다.` : `"${undone[0].name}"을(를) 다시 담았습니다.`);
  }

  return (
    <div className="flex flex-col gap-4">
      {total > 0 && (
        <div className="flex min-h-11 xl:min-h-0 items-center justify-between gap-3">
          <p className="text-sm text-muted">
            담은 품목 <span className="tabular-nums">{total}</span>개
          </p>
          <button
            type="button"
            onClick={() => copy(groups, "전체")}
            className={`${GROUP_BUTTON} border-border px-4 text-foreground xl:hidden`}
          >
            전체 목록 복사
          </button>
        </div>
      )}

      {total === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-5 text-center md:py-10">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">발주에 담은 품목이 없습니다</h2>
            <p className="text-sm text-muted">재고 체크에서 떨어진 품목의 &quot;발주 담기&quot;를 누르면 여기에 모입니다.</p>
          </div>
          <Link
            href="/"
            className="flex h-14 w-full items-center justify-center rounded-xl bg-foreground text-lg font-semibold text-background md:max-w-xs"
          >
            재고 체크하러 가기
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div
              aria-hidden="true"
              className={`${ROW_GRID} sticky top-0 z-[1] hidden h-9 border-x border-transparent bg-background px-4 text-xs font-semibold text-muted md:grid`}
            >
              <span>품목</span>
              <span>구매처</span>
              <span className="text-center">발주 수량</span>
              <span className="text-center">주문</span>
            </div>

            {groups.map((group) => {
              const supplier = group.supplier ?? NO_SUPPLIER_LABEL;

              return (
                <section key={supplier} className={SLIP}>
                  <div className={SLIP_HEAD}>
                    <h2 className="flex min-h-11 items-center gap-2 text-lg font-bold md:min-h-9">
                      {supplier}
                      <span className="text-sm font-normal text-muted tabular-nums">{group.lines.length}개</span>
                    </h2>
                    <div className="flex shrink-0 items-center gap-2">
                      {!isCoupang(group.supplier) && (
                        <button
                          type="button"
                          onClick={() => copy([group], supplier)}
                          className={`${GROUP_BUTTON} border-border text-foreground`}
                        >
                          이 거래처만 복사
                        </button>
                      )}
                      {group.lines.length > 1 && (
                        <button
                          type="button"
                          aria-label={`${supplier} 품목 ${group.lines.length}개 모두 주문 완료`}
                          onClick={() => complete(group.lines, supplier)}
                          className={`${GROUP_BUTTON} border-accent text-accent`}
                        >
                          모두 주문 완료
                        </button>
                      )}
                    </div>
                  </div>
                  <ul className="flex flex-col">
                    {group.lines.map((line) => (
                      <li key={line.id} className={`${ROW_GRID} ${SLIP_ROW} px-3 py-2.5 md:min-h-12 md:px-4 md:py-1 md:hover:bg-subtle`}>
                        <span className="min-w-0 font-semibold break-keep md:font-medium">{line.name}</span>
                        {line.purchaseUrl ? (
                          <a
                            href={line.purchaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${line.name} 상품 페이지 새 창으로 열기`}
                            className="flex h-11 shrink-0 items-center justify-self-start rounded-lg border border-border px-3 text-sm font-semibold whitespace-nowrap text-foreground hover:bg-subtle md:h-9 md:px-2.5"
                          >
                            상품 보기 ↗
                          </a>
                        ) : (
                          <span aria-hidden="true" />
                        )}
                        <div className="w-full max-w-[9.5rem] md:max-w-none">
                          <QtyStepper
                            compact
                            id={`order-qty-${line.id}`}
                            label={`${line.name} 발주 수량`}
                            value={line.orderQty}
                            min={1}
                            onChange={(orderQty) => change(line.id, { orderQty })}
                          />
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
                          <button
                            type="button"
                            aria-label={`${line.name} 발주 목록에서 빼기`}
                            onClick={() => unpick(line)}
                            className="h-11 shrink-0 rounded-lg px-2 font-semibold whitespace-nowrap text-muted underline decoration-border underline-offset-4 md:h-9 md:text-sm"
                          >
                            빼기
                          </button>
                          <button
                            type="button"
                            aria-label={`${line.name} 주문 완료`}
                            onClick={() => complete([line])}
                            className="h-11 rounded-lg bg-accent px-3 font-semibold whitespace-nowrap text-accent-foreground md:h-9 md:flex-1 md:text-sm"
                          >
                            주문 완료
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside
            aria-label="복사용 텍스트"
            className="sticky top-6 hidden w-72 shrink-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 xl:flex"
          >
            <h2 className="font-semibold">복사용 텍스트</h2>
            <pre className="max-h-[50vh] overflow-y-auto font-sans text-sm whitespace-pre-wrap text-muted">
              {formatOrderText(groups)}
            </pre>
            <button type="button" onClick={() => copy(groups, "전체")} className={COPY_BUTTON}>
              전체 목록 복사
            </button>
          </aside>
        </div>
      )}

      <section aria-label="오늘 주문 완료" className={SLIP}>
        <div className={SLIP_HEAD}>
          <h2 className="flex min-h-11 items-center gap-2 font-semibold text-muted md:min-h-9">
            오늘 주문 완료
            {history.load.status === "ready" && (
              <span className="text-sm font-normal tabular-nums">{today.length}개</span>
            )}
          </h2>
          <Link
            href="/history"
            className="flex h-11 shrink-0 items-center px-2 text-sm font-semibold underline decoration-border underline-offset-4 md:h-9"
          >
            주문 기록 전체 보기
          </Link>
        </div>
        {history.load.status === "loading" && (
          <div role="status" aria-label="주문 기록을 불러오는 중" className="m-3 h-11 animate-pulse rounded-lg bg-border/50" />
        )}
        {history.load.status === "error" && (
          <div role="alert" className="flex items-center justify-between gap-3 py-2 pr-2 pl-3 text-sm text-muted md:pl-4">
            <span>주문 기록을 불러오지 못했습니다.</span>
            <button
              type="button"
              onClick={history.retry}
              className="h-11 shrink-0 rounded-lg border border-border px-4 font-semibold text-foreground"
            >
              다시 시도
            </button>
          </div>
        )}
        {history.load.status === "ready" && today.length === 0 && (
          <p className="px-3 py-3 text-sm text-muted md:px-4">오늘 주문 완료한 품목이 없습니다.</p>
        )}
        {today.length > 0 && (
          <ul className="flex flex-col">
            {today.map((order) => (
              <li
                key={order.id}
                className={`${SLIP_ROW} grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 px-3 py-1.5 text-muted md:px-4`}
              >
                <span aria-hidden="true" className="font-bold text-accent">
                  ✓
                </span>
                <span className="min-w-0 break-keep">
                  {order.name}
                  <span className="ml-2 text-sm">{order.supplier ?? NO_SUPPLIER_LABEL}</span>
                </span>
                <span className="tabular-nums">{order.qty}개</span>
                <span className="w-12 text-right text-sm tabular-nums">{formatTime(order.orderedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <NoticeToast
        message={saveError ? "" : notice}
        actionLabel={removed.length > 0 || unpicked ? "되돌리기" : undefined}
        onAction={undo}
        onClose={() => {
          setNotice("");
          setRemoved([]);
          setUnpicked(null);
        }}
      />
      <SaveErrorToast message={saveError} onClose={clearSaveError} />
    </div>
  );
}

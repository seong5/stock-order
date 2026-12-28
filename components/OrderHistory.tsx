// 주문 기록 화면: "주문 완료"로 남긴 기록을 날짜별·거래처별로 묶어 보여 준다 (읽기 전용)
"use client";

import Link from "next/link";
import { ItemsLoadError, ItemsLoading } from "@/components/ItemsStatus";
import { useLoadPickedCount } from "@/components/PickedCount";
import { SLIP, SLIP_HEAD, SLIP_ROW } from "@/components/slip";
import { useOrders } from "@/components/useOrders";
import { NO_SUPPLIER_LABEL } from "@/lib/order";
import { ORDER_LIMITS, groupOrdersByDay } from "@/lib/orders";
import { formatTime } from "@/lib/time";

const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_4rem_3.5rem] items-center gap-x-3 md:grid-cols-[minmax(0,1fr)_6rem_6rem] md:gap-x-5";

export function OrderHistory() {
  const { orders, load, retry } = useOrders();
  useLoadPickedCount();

  if (load.status === "loading") return <ItemsLoading />;
  if (load.status === "error") return <ItemsLoadError load={load} onRetry={retry} />;

  const days = groupOrdersByDay(orders);

  if (days.length === 0) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-5 text-center md:py-10">
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">아직 주문 기록이 없습니다</h2>
          <p className="text-sm text-muted">발주 목록에서 &quot;주문 완료&quot;를 누른 품목이 여기에 남습니다.</p>
        </div>
        <Link
          href="/order"
          className="flex h-14 w-full items-center justify-center rounded-xl bg-foreground text-lg font-semibold text-background md:max-w-xs"
        >
          발주 목록 보기
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="-mt-4 text-sm text-muted">
        &quot;주문 완료&quot;를 누른 기록입니다. 최근 {ORDER_LIMITS.keepDays}일까지 보여 줍니다.
      </p>

      <div
        aria-hidden="true"
        className={`${ROW_GRID} sticky top-0 z-[2] hidden h-9 border-x border-b border-x-transparent border-b-border bg-background px-4 text-xs font-semibold text-muted md:grid`}
      >
        <span>품목</span>
        <span className="text-right">수량</span>
        <span className="text-right">시각</span>
      </div>

      {days.map((day) => (
        <section key={day.key} className="flex flex-col gap-3">
          <h2 className="sticky top-0 z-[1] -mx-4 flex items-center gap-2 bg-background px-4 pt-4 pb-1 text-lg font-bold md:top-9 md:mx-0 md:px-0">
            {day.label}
            <span className="text-sm font-normal text-muted tabular-nums">{day.count}개</span>
          </h2>
          {day.groups.map((group) => {
            const supplier = group.supplier ?? NO_SUPPLIER_LABEL;

            return (
              <div key={supplier} className={SLIP}>
                <h3 className={`${SLIP_HEAD} min-h-10 font-semibold`}>
                  <span className="flex items-center gap-2">
                    {supplier}
                    <span className="text-sm font-normal text-muted tabular-nums">{group.orders.length}개</span>
                  </span>
                </h3>
                <ul className="flex flex-col">
                  {group.orders.map((order) => (
                    <li key={order.id} className={`${ROW_GRID} ${SLIP_ROW} min-h-11 px-3 py-1.5 md:px-4 md:hover:bg-subtle`}>
                      <span className="min-w-0 break-keep">{order.name}</span>
                      <span className="text-right font-bold tabular-nums">
                        {order.qty}
                        <span className="text-sm font-normal text-muted">개</span>
                      </span>
                      <span className="text-right text-sm text-muted tabular-nums">{formatTime(order.orderedAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

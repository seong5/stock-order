// 발주 목록 화면: 담은 품목을 거래처별로 묶고 수량 조절, 상품 보기, 주문 완료, 텍스트 복사를 제공
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyStepper } from "@/components/QtyStepper";
import { useItems } from "@/components/useItems";
import { NO_SUPPLIER_LABEL, buildOrderList, countOrderLines, formatOrderText, type OrderGroup } from "@/lib/order";

type Removed = { id: string; name: string; orderQty: number };

export function OrderList({ storeId }: { storeId: string }) {
  const { items, load, retry, change, saveError, clearSaveError } = useItems(storeId);
  const [notice, setNotice] = useState("");
  const [removed, setRemoved] = useState<Removed | null>(null);

  if (load.status === "loading") return <ItemsLoading />;
  if (load.status === "error") return <ItemsLoadError load={load} onRetry={retry} />;

  const groups = buildOrderList(items);
  const total = countOrderLines(groups);

  async function copy(target: OrderGroup[], label: string) {
    try {
      await navigator.clipboard.writeText(formatOrderText(target));
      setNotice(`${label} 발주 목록을 복사했습니다.`);
    } catch {
      setNotice("복사하지 못했습니다. 목록을 길게 눌러 직접 복사해 주세요.");
    }
    setRemoved(null);
  }

  function complete(line: Removed) {
    change(line.id, { orderQty: null });
    setRemoved(line);
    setNotice(`"${line.name}"을(를) 주문 완료로 목록에서 뺐습니다.`);
  }

  function undo() {
    if (!removed) return;
    change(removed.id, { orderQty: removed.orderQty });
    setNotice(`"${removed.name}"을(를) 다시 담았습니다.`);
    setRemoved(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite" className="flex min-h-12 items-center justify-between gap-3 text-sm text-muted">
        <span>{notice || (total > 0 ? `담은 품목 ${total}개` : "")}</span>
        {removed && (
          <button type="button" onClick={undo} className="h-12 shrink-0 rounded-lg border border-border px-4 font-semibold text-foreground">
            되돌리기
          </button>
        )}
      </div>

      {total === 0 ? (
        <section className="flex flex-col gap-3 rounded-xl border border-dashed border-border p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">발주에 담은 품목이 없습니다</h2>
            <p className="text-sm text-muted">재고 체크에서 떨어진 품목의 &quot;발주 담기&quot;를 누르면 여기에 모입니다.</p>
          </div>
          <Link
            href={`/${storeId}`}
            className="flex h-14 items-center justify-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground"
          >
            재고 체크하러 가기
          </Link>
        </section>
      ) : (
        <>
          <button
            type="button"
            onClick={() => copy(groups, "전체")}
            className="h-14 w-full rounded-xl border border-border text-lg font-semibold"
          >
            전체 목록 복사
          </button>

          {groups.map((group) => {
            const supplier = group.supplier ?? NO_SUPPLIER_LABEL;

            return (
              <section key={supplier} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold">
                    {supplier} <span className="font-normal text-muted">{group.lines.length}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => copy([group], supplier)}
                    className="h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-accent"
                  >
                    이 거래처만 복사
                  </button>
                </div>
                <ul className="flex flex-col gap-2">
                  {group.lines.map((line) => (
                    <li key={line.id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0 font-semibold break-keep">{line.name}</span>
                        {line.purchaseUrl && (
                          <a
                            href={line.purchaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${line.name} 상품 페이지 새 창으로 열기`}
                            className="-my-2 flex h-11 shrink-0 items-center text-sm font-semibold text-accent"
                          >
                            상품 보기 ↗
                          </a>
                        )}
                      </div>
                      <QtyStepper
                        id={`order-qty-${line.id}`}
                        label={`${line.name} 발주 수량`}
                        value={line.orderQty}
                        min={1}
                        onChange={(orderQty) => change(line.id, { orderQty })}
                      />
                      <button
                        type="button"
                        onClick={() => complete(line)}
                        className="h-12 w-full rounded-lg bg-accent font-semibold text-accent-foreground"
                      >
                        주문 완료
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}

      <SaveErrorToast message={saveError} onClose={clearSaveError} />
    </div>
  );
}

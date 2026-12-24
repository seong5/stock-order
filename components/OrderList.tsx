// 발주 목록 화면: 담은 품목을 거래처별 표로 묶고 수량 조절, 상품 보기, 품목별·거래처별 주문 완료, 텍스트 복사를 제공
"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemsLoadError, ItemsLoading, SaveErrorToast } from "@/components/ItemsStatus";
import { QtyStepper } from "@/components/QtyStepper";
import { useItems } from "@/components/useItems";
import { NO_SUPPLIER_LABEL, buildOrderList, countOrderLines, formatOrderText, type OrderGroup } from "@/lib/order";

type Removed = { id: string; name: string; orderQty: number };

const ROW_GRID =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_6rem_8.5rem_6rem] md:gap-x-5";
const GROUP_BUTTON = "h-11 rounded-lg border bg-surface px-3 text-sm font-semibold md:h-9";
const COPY_BUTTON = "h-14 w-full rounded-xl border border-border text-lg font-semibold";

export function OrderList() {
  const { items, load, retry, change, saveError, clearSaveError } = useItems();
  const [notice, setNotice] = useState("");
  const [removed, setRemoved] = useState<Removed[]>([]);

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
    setRemoved([]);
  }

  function describe(lines: Removed[], supplier?: string) {
    return supplier ? `${supplier} ${lines.length}개 품목` : `"${lines[0].name}"`;
  }

  function complete(lines: Removed[], supplier?: string) {
    for (const line of lines) change(line.id, { orderQty: null });
    setRemoved(lines.map(({ id, name, orderQty }) => ({ id, name, orderQty })));
    setNotice(`${describe(lines, supplier)}을(를) 주문 완료로 목록에서 뺐습니다.`);
  }

  function undo() {
    if (removed.length === 0) return;
    for (const line of removed) change(line.id, { orderQty: line.orderQty });
    setNotice(removed.length > 1 ? `${removed.length}개 품목을 다시 담았습니다.` : `"${removed[0].name}"을(를) 다시 담았습니다.`);
    setRemoved([]);
  }

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite" className="flex min-h-12 items-center justify-between gap-3 text-sm text-muted">
        <span>{notice || (total > 0 ? `담은 품목 ${total}개` : "")}</span>
        {removed.length > 0 && (
          <button type="button" onClick={undo} className="h-12 shrink-0 rounded-lg border border-border px-4 font-semibold text-foreground">
            되돌리기
          </button>
        )}
      </div>

      {total === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-5 text-center md:py-10">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">발주에 담은 품목이 없습니다</h2>
            <p className="text-sm text-muted">재고 체크에서 떨어진 품목의 &quot;발주 담기&quot;를 누르면 여기에 모입니다.</p>
          </div>
          <Link
            href="/"
            className="flex h-14 w-full items-center justify-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground md:max-w-xs"
          >
            재고 체크하러 가기
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
          <button type="button" onClick={() => copy(groups, "전체")} className={`${COPY_BUTTON} lg:hidden`}>
            전체 목록 복사
          </button>

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div
              aria-hidden="true"
              className={`${ROW_GRID} sticky top-0 z-[1] hidden h-9 border-b border-border bg-background px-4 text-xs font-semibold text-muted md:grid`}
            >
              <span>품목</span>
              <span>구매처</span>
              <span className="text-center">발주 수량</span>
              <span className="text-center">주문</span>
            </div>

            {groups.map((group) => {
              const supplier = group.supplier ?? NO_SUPPLIER_LABEL;

              return (
                <section key={supplier} className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <h2 className="font-semibold">
                      {supplier} <span className="font-normal text-muted">{group.lines.length}</span>
                    </h2>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copy([group], supplier)}
                        className={`${GROUP_BUTTON} border-border text-foreground`}
                      >
                        이 거래처만 복사
                      </button>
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
                      <li key={line.id} className={`${ROW_GRID} rounded-lg px-3 py-2.5 md:min-h-12 md:px-4 md:py-1 md:hover:bg-subtle`}>
                        <span className="min-w-0 font-semibold break-keep md:font-medium">{line.name}</span>
                        {line.purchaseUrl ? (
                          <a
                            href={line.purchaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${line.name} 상품 페이지 새 창으로 열기`}
                            className="flex h-11 shrink-0 items-center text-sm font-semibold text-accent md:h-9"
                          >
                            상품 보기 ↗
                          </a>
                        ) : (
                          <span aria-hidden="true" />
                        )}
                        <div className="w-[9.5rem] md:w-full">
                          <QtyStepper
                            compact
                            id={`order-qty-${line.id}`}
                            label={`${line.name} 발주 수량`}
                            value={line.orderQty}
                            min={1}
                            onChange={(orderQty) => change(line.id, { orderQty })}
                          />
                        </div>
                        <button
                          type="button"
                          aria-label={`${line.name} 주문 완료`}
                          onClick={() => complete([line])}
                          className="h-11 rounded-lg bg-accent px-3 font-semibold text-accent-foreground md:h-9 md:w-full md:text-sm"
                        >
                          주문 완료
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside
            aria-label="복사용 텍스트"
            className="sticky top-6 hidden w-72 shrink-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 lg:flex"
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

      <SaveErrorToast message={saveError} onClose={clearSaveError} />
    </div>
  );
}

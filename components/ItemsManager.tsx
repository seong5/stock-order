// 품목 관리 화면: 보관 위치별 표, 등록·수정 창 열기, 예시 품목 채우기
"use client";

import { useState } from "react";
import { ItemFormDialog } from "@/components/ItemFormDialog";
import { ItemsLoadError, ItemsLoading } from "@/components/ItemsStatus";
import { useItems } from "@/components/useItems";
import { itemsApi } from "@/lib/items-client";
import { STORAGES, STORAGE_LABELS, isQtyManaged, isShort, sortItems, type Item } from "@/lib/items";
import { NO_SUPPLIER_LABEL } from "@/lib/order";

type DialogState = { item: Item | null; key: number } | null;

const PRIMARY_BUTTON =
  "h-14 w-full rounded-xl bg-accent text-lg font-semibold text-accent-foreground disabled:opacity-60";
const ROW_GRID = "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_4rem_4rem] md:items-center md:gap-x-5";
const LINK_CELL = "shrink-0 md:w-28";
const SECONDARY_BUTTON = "h-14 w-full rounded-xl border border-border text-lg font-semibold disabled:opacity-60";

export function ItemsManager() {
  const { items, load, retry, setItems } = useItems();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState("");
  const [samplePending, setSamplePending] = useState(false);
  const [sampleError, setSampleError] = useState("");

  function openDialog(item: Item | null) {
    setNotice("");
    setDialog((current) => ({ item, key: (current?.key ?? 0) + 1 }));
  }

  async function addSamples() {
    setSamplePending(true);
    setSampleError("");
    const result = await itemsApi.addSamples();
    setSamplePending(false);
    if (result.ok) {
      setItems(result.data.items);
      setNotice("예시 품목을 채웠습니다. 눌러서 고치거나 지울 수 있습니다.");
    } else {
      setSampleError(result.message);
    }
  }

  if (load.status === "loading") return <ItemsLoading />;
  if (load.status === "error") return <ItemsLoadError load={load} onRetry={retry} />;

  const suppliers = [...new Set(items.flatMap((item) => (item.supplier ? [item.supplier] : [])))];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row-reverse md:items-center md:justify-between">
        <button type="button" onClick={() => openDialog(null)} className={`${PRIMARY_BUTTON} md:h-12 md:w-auto md:px-6 md:text-base`}>
          품목 추가
        </button>
        <p aria-live="polite" className="min-h-5 text-sm text-muted">
          {notice || (items.length > 0 ? `등록한 품목 ${items.length}개` : "")}
        </p>
      </div>

      {items.length === 0 ? (
        <section className="flex flex-col gap-3 rounded-xl border border-dashed border-border p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">아직 등록한 품목이 없습니다</h2>
            <p className="text-sm text-muted">
              직접 추가하거나, 예시 품목을 채워 먼저 써 볼 수 있습니다. 예시 품목은 나중에 고치거나 지울 수 있습니다.
            </p>
          </div>
          <button type="button" disabled={samplePending} onClick={addSamples} className={`${SECONDARY_BUTTON} md:max-w-xs`}>
            {samplePending ? "채우는 중…" : "예시 품목으로 시작하기"}
          </button>
          {sampleError && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {sampleError}
            </p>
          )}
        </section>
      ) : (
        <div className="flex flex-col md:overflow-clip md:rounded-xl md:border md:border-border md:bg-surface">
          <div
            aria-hidden="true"
            className="sticky top-0 z-[2] hidden h-9 items-center border-b border-border bg-background px-4 text-xs font-semibold text-muted md:flex"
          >
            <div className={`${ROW_GRID} min-w-0 flex-1`}>
              <span>품목</span>
              <span>거래처</span>
              <span className="text-center">현재고</span>
              <span className="text-center">기준</span>
            </div>
            <span className={`${LINK_CELL} pl-4`}>상품 링크</span>
          </div>

          {STORAGES.map((storage) => {
            const group = items.filter((item) => item.storage === storage);
            if (group.length === 0) return null;

            return (
              <section key={storage} className="flex flex-col">
                <h2 className="sticky top-0 z-[1] border-b border-border bg-background pt-4 pb-1.5 text-base font-bold text-foreground md:top-9 md:px-4 md:py-2 md:text-sm">
                  {STORAGE_LABELS[storage]} {group.length}
                </h2>
                <ul className="divide-y divide-border border-b border-border md:[section:last-child>&]:border-b-0">
                  {group.map((item) => {
                    const managed = isQtyManaged(item);
                    const short = isShort(item);
                    const supplier = item.supplier ?? NO_SUPPLIER_LABEL;

                    return (
                      <li key={item.id} className="flex min-h-14 items-stretch md:min-h-11">
                        <button
                          type="button"
                          aria-label={`${item.name} 수정`}
                          onClick={() => openDialog(item)}
                          className={`${ROW_GRID} flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2 text-left hover:bg-background active:bg-background md:px-4 md:py-1`}
                        >
                          <span className="truncate font-semibold md:font-medium">{item.name}</span>
                          <span className="truncate text-sm text-muted md:hidden">
                            {managed && (
                              <>
                                <span className={short ? "font-semibold text-danger" : undefined}>
                                  현재고 {item.currentQty}
                                  {short ? " 부족" : ""}
                                </span>
                                {" / "}기준 {item.minQty} ·{" "}
                              </>
                            )}
                            {supplier}
                          </span>
                          <span className="hidden truncate text-sm text-muted md:block">{supplier}</span>
                          <span className={`hidden text-center tabular-nums md:block ${short ? "font-bold text-danger" : ""}`}>
                            {managed ? item.currentQty : ""}
                            {short && <span className="sr-only"> 부족</span>}
                          </span>
                          <span className="hidden text-center tabular-nums md:block">{managed ? item.minQty : ""}</span>
                        </button>
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${item.name} 상품 페이지 새 창으로 열기`}
                            className={`${LINK_CELL} flex items-center border-l border-border px-4 text-sm font-semibold text-accent hover:bg-background active:bg-background`}
                          >
                            상품 보기 ↗
                          </a>
                        ) : (
                          <span aria-hidden="true" className={`${LINK_CELL} hidden border-l border-border md:block`} />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {dialog && (
        <ItemFormDialog
          key={dialog.key}
          item={dialog.item}
          suppliers={suppliers}
          onCreated={(item) => setItems(sortItems([...items, item]))}
          onUpdated={(item) => {
            setItems(sortItems(items.map((it) => (it.id === item.id ? item : it))));
            setNotice(`"${item.name}"을(를) 수정했습니다.`);
            setDialog(null);
          }}
          onDeleted={(itemId) => {
            setItems(items.filter((it) => it.id !== itemId));
            setNotice("품목을 삭제했습니다.");
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

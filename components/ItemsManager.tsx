// 품목 관리 화면: 보관 위치별 목록, 등록·수정 창 열기, 예시 품목 채우기
"use client";

import { useState } from "react";
import { ItemFormDialog } from "@/components/ItemFormDialog";
import { ItemsLoadError, ItemsLoading } from "@/components/ItemsStatus";
import { useItems } from "@/components/useItems";
import { itemsApi } from "@/lib/items-client";
import { STORAGES, STORAGE_LABELS, isQtyManaged, isShort, sortItems, type Item } from "@/lib/items";

type DialogState = { item: Item | null; key: number } | null;

const PRIMARY_BUTTON =
  "h-14 w-full rounded-xl bg-accent text-lg font-semibold text-accent-foreground disabled:opacity-60";
const SECONDARY_BUTTON = "h-14 w-full rounded-xl border border-border text-lg font-semibold disabled:opacity-60";

export function ItemsManager({ storeId }: { storeId: string }) {
  const { items, load, retry, setItems } = useItems(storeId);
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
    const result = await itemsApi.addSamples(storeId);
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
    <div className="flex flex-col gap-5">
      <button type="button" onClick={() => openDialog(null)} className={PRIMARY_BUTTON}>
        품목 추가
      </button>

      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {notice}
      </p>

      {items.length === 0 ? (
        <section className="flex flex-col gap-3 rounded-xl border border-dashed border-border p-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">아직 등록한 품목이 없습니다</h2>
            <p className="text-sm text-muted">
              직접 추가하거나, 예시 품목을 채워 먼저 써 볼 수 있습니다. 예시 품목은 나중에 고치거나 지울 수 있습니다.
            </p>
          </div>
          <button type="button" disabled={samplePending} onClick={addSamples} className={SECONDARY_BUTTON}>
            {samplePending ? "채우는 중…" : "예시 품목으로 시작하기"}
          </button>
          {sampleError && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {sampleError}
            </p>
          )}
        </section>
      ) : (
        STORAGES.map((storage) => {
          const group = items.filter((item) => item.storage === storage);
          if (group.length === 0) return null;

          return (
            <section key={storage} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted">
                {STORAGE_LABELS[storage]} {group.length}
              </h2>
              <ul className="flex flex-col gap-2">
                {group.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-h-16 items-stretch overflow-hidden rounded-xl border border-border bg-surface"
                  >
                    <button
                      type="button"
                      aria-label={`${item.name} 수정`}
                      onClick={() => openDialog(item)}
                      className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-4 py-3 text-left active:bg-background"
                    >
                      <span className="truncate font-semibold">{item.name}</span>
                      <span className="truncate text-sm text-muted">
                        {isQtyManaged(item) && (
                          <>
                            <span className={isShort(item) ? "font-semibold text-danger" : undefined}>
                              현재고 {item.currentQty}
                              {isShort(item) ? " 부족" : ""}
                            </span>
                            {" / "}기준 {item.minQty} ·{" "}
                          </>
                        )}
                        {item.supplier ?? "거래처 미지정"}
                      </span>
                    </button>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.name} 상품 페이지 새 창으로 열기`}
                        className="flex shrink-0 items-center border-l border-border px-4 text-sm font-semibold text-accent active:bg-background"
                      >
                        상품 보기 ↗
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      {dialog && (
        <ItemFormDialog
          key={dialog.key}
          storeId={storeId}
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

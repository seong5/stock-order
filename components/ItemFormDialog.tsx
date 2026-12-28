// 품목 등록·수정 창 (쿠팡·직접 거래 선택, 쿠팡 공유 글 붙여 넣기, 등록 후 닫기 또는 이어서 입력, 삭제 포함)
"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { QtyStepper } from "@/components/QtyStepper";
import { itemsApi } from "@/lib/items-client";
import { LIMITS, STORAGES, STORAGE_LABELS, parseNewItem, type Item, type Storage } from "@/lib/items";
import { COUPANG_SUPPLIER, isCoupang } from "@/lib/order";
import { parseShareText } from "@/lib/share";

type Props = {
  item: Item | null;
  suppliers: string[];
  onCreated: (item: Item, keepOpen: boolean) => void;
  onUpdated: (item: Item) => void;
  onDeleted: (itemId: string) => void;
  onClose: () => void;
};

type Channel = "coupang" | "direct";

const KEEP_OPEN = "continue";
const CHANNELS: Channel[] = ["coupang", "direct"];
const CHANNEL_LABELS: Record<Channel, string> = { coupang: "쿠팡", direct: "직접 거래" };

type FormValues = { name: string; minQty: number; currentQty: number; storage: Storage; supplier: string; link: string };

const INPUT_CLASS = "h-12 w-full rounded-lg border border-border bg-background px-3 text-base";
const LABEL_CLASS = "text-sm font-semibold";
const CHOICE_CLASS =
  "flex h-12 items-center justify-center rounded-lg border border-border font-semibold peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent";

function initialChannel(item: Item | null): Channel {
  return item === null || isCoupang(item.supplier) ? "coupang" : "direct";
}

function initialValues(item: Item | null): FormValues {
  return {
    name: item?.name ?? "",
    minQty: item?.minQty ?? 0,
    currentQty: item?.currentQty ?? 0,
    storage: item?.storage ?? "room",
    supplier: item && !isCoupang(item.supplier) ? (item.supplier ?? "") : "",
    link: item?.link ?? "",
  };
}

export function ItemFormDialog({ item, suppliers, onCreated, onUpdated, onDeleted, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<FormValues>(() => initialValues(item));
  const [channel, setChannel] = useState<Channel>(() => initialChannel(item));
  const [currentQtyTouched, setCurrentQtyTouched] = useState(item !== null);
  const [pending, setPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const shared = parseShareText(event.clipboardData.getData("text"));
    if (!shared) return;

    event.preventDefault();
    setValues((current) => ({ ...current, name: shared.name, link: shared.link }));
    if (isCoupang(shared.link)) setChannel("coupang");
    setError("");
    setNotice("공유 글에서 이름과 링크를 채웠습니다.");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const keepOpen = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === KEEP_OPEN;
    const quantityManaged = values.minQty > 0;
    const coupangSupplier = item && isCoupang(item.supplier) ? item.supplier : COUPANG_SUPPLIER;
    const parsed = parseNewItem({
      ...values,
      supplier: channel === "coupang" ? coupangSupplier : values.supplier,
      currentQty: quantityManaged ? values.currentQty : (item?.currentQty ?? 0),
    });
    if (!parsed.ok) {
      setNotice("");
      setError(parsed.message);
      return;
    }

    setPending(true);
    setError("");
    setNotice("");
    const { name, minQty, currentQty, storage, supplier, link } = parsed.value;

    if (item) {
      const result = await itemsApi.update(item.id, {
        name,
        minQty,
        storage,
        supplier,
        link,
        ...(currentQty !== item.currentQty ? { currentQty } : {}),
      });
      setPending(false);
      if (result.ok) onUpdated(result.data.item);
      else setError(result.message);
      return;
    }

    const result = await itemsApi.create(parsed.value);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onCreated(result.data.item, keepOpen);
    if (!keepOpen) return;
    setValues((current) => ({ ...current, name: "", link: "", minQty: 0, currentQty: 0 }));
    setCurrentQtyTouched(false);
    setNotice(`"${name}"을(를) 등록했습니다. 이어서 입력할 수 있습니다.`);
    nameRef.current?.focus();
  }

  async function handleDelete() {
    if (!item) return;
    setPending(true);
    setError("");
    const result = await itemsApi.remove(item.id);
    setPending(false);
    if (result.ok) onDeleted(item.id);
    else setError(result.message);
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="item-form-title"
      className="m-auto max-h-[92dvh] w-[min(100%-1.5rem,26rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-5 text-foreground backdrop:bg-black/60"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex items-center justify-between gap-3">
          <h2 id="item-form-title" className="text-xl font-bold">
            {item ? "품목 수정" : "품목 추가"}
          </h2>
          <button type="button" onClick={onClose} className="h-11 rounded-lg px-3 font-semibold text-muted">
            닫기
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-name" className={LABEL_CLASS}>
            이름
          </label>
          <input
            id="item-name"
            ref={nameRef}
            value={values.name}
            maxLength={LIMITS.nameLength}
            autoComplete="off"
            onPaste={handlePaste}
            onChange={(event) => set("name", event.target.value)}
            className={INPUT_CLASS}
          />
          <p className="text-sm text-muted">쿠팡 앱의 공유 글을 붙여 넣으면 이름과 링크가 함께 채워집니다.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-min-qty" className={LABEL_CLASS}>
            기준 수량 <span className="font-normal text-muted">(선택)</span>
          </label>
          <QtyStepper
            id="item-min-qty"
            label="기준 수량"
            value={values.minQty}
            onChange={(minQty) =>
              setValues((current) => ({
                ...current,
                minQty,
                currentQty: currentQtyTouched ? current.currentQty : minQty,
              }))
            }
          />
          <p className="text-sm text-muted">
            개수를 세는 품목만 넣으세요. 0으로 두면 수량 없이 관리하고, 넣으면 현재고가 이보다 적을 때 부족으로
            표시합니다.
          </p>
        </div>

        {values.minQty > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-current-qty" className={LABEL_CLASS}>
              현재고
            </label>
            <QtyStepper
              id="item-current-qty"
              label="현재고"
              value={values.currentQty}
              onChange={(currentQty) => {
                setCurrentQtyTouched(true);
                set("currentQty", currentQty);
              }}
            />
          </div>
        )}

        <fieldset className="flex flex-col gap-1.5">
          <legend className={`${LABEL_CLASS} mb-1.5`}>보관 위치</legend>
          <div className="grid grid-cols-3 gap-2">
            {STORAGES.map((storage) => (
              <label key={storage} className="cursor-pointer">
                <input
                  type="radio"
                  name="storage"
                  value={storage}
                  checked={values.storage === storage}
                  onChange={() => set("storage", storage)}
                  className="peer sr-only"
                />
                <span className={CHOICE_CLASS}>{STORAGE_LABELS[storage]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-1.5">
          <legend className={`${LABEL_CLASS} mb-1.5`}>거래처</legend>
          <div className="grid grid-cols-2 gap-2">
            {CHANNELS.map((option) => (
              <label key={option} className="cursor-pointer">
                <input
                  type="radio"
                  name="channel"
                  value={option}
                  checked={channel === option}
                  onChange={() => setChannel(option)}
                  className="peer sr-only"
                />
                <span className={CHOICE_CLASS}>{CHANNEL_LABELS[option]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {channel === "direct" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-supplier" className={LABEL_CLASS}>
              거래처 이름 <span className="font-normal text-muted">(선택)</span>
            </label>
            <input
              id="item-supplier"
              list="item-supplier-options"
              value={values.supplier}
              maxLength={LIMITS.supplierLength}
              autoComplete="off"
              placeholder="예: 주류 도매"
              onChange={(event) => set("supplier", event.target.value)}
              className={INPUT_CLASS}
            />
            <datalist id="item-supplier-options">
              {suppliers
                .filter((supplier) => !isCoupang(supplier))
                .map((supplier) => (
                  <option key={supplier} value={supplier} />
                ))}
            </datalist>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-link" className={LABEL_CLASS}>
            상품 링크 <span className="font-normal text-muted">(선택)</span>
          </label>
          <input
            id="item-link"
            type="url"
            inputMode="url"
            value={values.link}
            autoComplete="off"
            placeholder="https://"
            onPaste={handlePaste}
            onChange={(event) => set("link", event.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div aria-live="polite" className="min-h-5 text-sm">
          {error && <p className="font-semibold text-danger">{error}</p>}
          {!error && notice && <p className="text-muted">{notice}</p>}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="h-14 w-full rounded-xl bg-accent text-lg font-semibold text-accent-foreground disabled:opacity-60"
        >
          {pending ? "저장 중…" : item ? "저장" : "등록"}
        </button>

        {!item && (
          <button
            type="submit"
            value={KEEP_OPEN}
            disabled={pending}
            className="h-12 w-full rounded-lg border border-border font-semibold disabled:opacity-60"
          >
            등록하고 계속
          </button>
        )}

        {item && !confirmingDelete && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmingDelete(true)}
            className="h-12 w-full rounded-lg font-semibold text-danger disabled:opacity-60"
          >
            이 품목 삭제
          </button>
        )}

        {item && confirmingDelete && (
          <div
            ref={(element) => element?.scrollIntoView({ block: "nearest" })}
            className="flex flex-col gap-2 rounded-lg border border-danger p-3"
          >
            <p className="text-sm font-semibold">&quot;{item.name}&quot;을(를) 삭제할까요? 되돌릴 수 없습니다.</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmingDelete(false)}
                className="h-12 rounded-lg border border-border font-semibold disabled:opacity-60"
              >
                취소
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="h-12 rounded-lg bg-danger font-semibold text-surface disabled:opacity-60"
              >
                삭제
              </button>
            </div>
          </div>
        )}
      </form>
    </dialog>
  );
}

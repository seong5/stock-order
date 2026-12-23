// 수량을 ± 버튼과 숫자 입력으로 바꾸는 입력란
"use client";

import { LIMITS } from "@/lib/items";

type Props = {
  id: string;
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
};

const BUTTON_CLASS =
  "h-12 w-12 shrink-0 rounded-lg border border-border text-2xl font-semibold disabled:opacity-40 active:bg-background";

export function QtyStepper({ id, label, value, min = 0, onChange }: Props) {
  const change = (next: number) => onChange(Math.min(LIMITS.maxQty, Math.max(min, next)));

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`${label} 1 줄이기`}
        disabled={value <= min}
        onClick={() => change(value - 1)}
        className={BUTTON_CLASS}
      >
        −
      </button>
      <input
        id={id}
        aria-label={label}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => change(Number(event.target.value.replace(/\D/g, "")))}
        className="h-12 w-full min-w-0 rounded-lg border border-border bg-background text-center text-lg font-semibold"
      />
      <button
        type="button"
        aria-label={`${label} 1 늘리기`}
        disabled={value >= LIMITS.maxQty}
        onClick={() => change(value + 1)}
        className={BUTTON_CLASS}
      >
        +
      </button>
    </div>
  );
}

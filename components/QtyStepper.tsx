// 수량을 ± 버튼과 숫자 입력으로 바꾸는 입력란
"use client";

import { QtyInput, clampQty } from "@/components/QtyInput";
import { LIMITS } from "@/lib/items";

type Props = {
  id: string;
  label: string;
  value: number;
  min?: number;
  compact?: boolean;
  onChange: (value: number) => void;
};

const BUTTON_CLASS = "shrink-0 rounded-lg border border-border font-semibold disabled:opacity-40 active:bg-background";

export function QtyStepper({ id, label, value, min = 0, compact = false, onChange }: Props) {
  const change = (next: number) => onChange(clampQty(next, min));
  const buttonClass = `${BUTTON_CLASS} ${compact ? "h-11 w-11 text-xl md:h-9 md:w-9 md:text-lg" : "h-12 w-12 text-2xl"}`;

  return (
    <div className={`flex items-center ${compact ? "gap-1" : "gap-2"}`}>
      <button
        type="button"
        aria-label={`${label} 1 줄이기`}
        tabIndex={compact ? -1 : undefined}
        disabled={value <= min}
        onClick={() => change(value - 1)}
        className={buttonClass}
      >
        −
      </button>
      <QtyInput
        id={id}
        label={label}
        value={value}
        min={min}
        onChange={onChange}
        className={`w-full ${compact ? "h-11 text-base md:h-9" : "h-12 text-lg"}`}
      />
      <button
        type="button"
        aria-label={`${label} 1 늘리기`}
        tabIndex={compact ? -1 : undefined}
        disabled={value >= LIMITS.maxQty}
        onClick={() => change(value + 1)}
        className={buttonClass}
      >
        +
      </button>
    </div>
  );
}

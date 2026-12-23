// 수량을 ± 버튼과 숫자 입력으로 바꾸는 입력란
"use client";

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
  const change = (next: number) => onChange(Math.min(LIMITS.maxQty, Math.max(min, next)));
  const buttonClass = `${BUTTON_CLASS} ${compact ? "h-11 w-11 text-xl" : "h-12 w-12 text-2xl"}`;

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
      <input
        id={id}
        aria-label={label}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => change(Number(event.target.value.replace(/\D/g, "")))}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          change(value + (event.key === "ArrowUp" ? 1 : -1));
        }}
        className={`w-full min-w-0 rounded-lg border border-border bg-background text-center font-semibold ${
          compact ? "h-11 text-base" : "h-12 text-lg"
        }`}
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

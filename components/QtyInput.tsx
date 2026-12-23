// 수량을 숫자로 바로 덮어쓰는 입력 칸 (방향키 위·아래로 1씩 조절)
"use client";

import { LIMITS } from "@/lib/items";

type Props = {
  id: string;
  label: string;
  value: number;
  min?: number;
  className?: string;
  onChange: (value: number) => void;
};

export function clampQty(value: number, min: number): number {
  return Math.min(LIMITS.maxQty, Math.max(min, value));
}

export function QtyInput({ id, label, value, min = 0, className = "", onChange }: Props) {
  const change = (next: number) => onChange(clampQty(next, min));

  return (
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
      className={`min-w-0 rounded-lg border border-border bg-background text-center font-semibold tabular-nums ${className}`}
    />
  );
}

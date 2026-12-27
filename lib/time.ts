// 시각을 "오늘 14:20", "어제", "12월 20일"처럼 짧게 표시한다

const pad = (value: number) => String(value).padStart(2, "0");

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function parse(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function daysAgo(iso: string, now: Date = new Date()): number | null {
  const date = parse(iso);
  return date ? Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000) : null;
}

export function formatTime(iso: string): string {
  const date = parse(iso);
  return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : "";
}

export function formatDay(iso: string, now: Date = new Date()): string {
  const date = parse(iso);
  const days = daysAgo(iso, now);
  if (!date || days === null) return "";

  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function formatCheckedAt(iso: string, now: Date = new Date()): string {
  const days = daysAgo(iso, now);
  if (days === null) return "";
  return days <= 1 ? `${formatDay(iso, now)} ${formatTime(iso)}` : formatDay(iso, now);
}

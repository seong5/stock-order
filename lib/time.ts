// 마지막 체크 시각을 "오늘 14:20"처럼 짧게 표시한다

const pad = (value: number) => String(value).padStart(2, "0");

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatCheckedAt(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

  if (daysAgo <= 0) return `오늘 ${time}`;
  if (daysAgo === 1) return `어제 ${time}`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

// 보관 위치 구역 제목: 구역 색 띠, 이름, 품목 수 (재고 체크와 품목 관리가 함께 쓴다)

import { STORAGE_LABELS, type Storage } from "@/lib/items";

const STORAGE_MARKS: Record<Storage, string> = {
  fridge: "bg-fridge",
  freezer: "bg-freezer",
  room: "bg-room",
};

export function StorageHeading({ storage, count }: { storage: Storage; count: number }) {
  return (
    <h2 className="sticky top-0 z-[1] -mx-4 flex items-center gap-2 border-b border-border bg-background px-4 pt-4 pb-1.5 text-lg font-bold text-foreground md:top-9 md:mx-0 md:pt-5">
      <span aria-hidden="true" className={`h-4 w-1.5 rounded-full ${STORAGE_MARKS[storage]}`} />
      {STORAGE_LABELS[storage]} <span className="font-normal text-muted tabular-nums">{count}</span>
    </h2>
  );
}

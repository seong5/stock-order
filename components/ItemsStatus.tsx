// 품목을 불러오는 중, 불러오기 실패, 저장 실패 상태를 보여 주는 공통 조각

import type { LoadState } from "@/components/useItems";

export function ItemsLoading() {
  return (
    <div role="status" aria-label="품목을 불러오는 중" className="flex flex-col gap-3">
      <div className="h-14 animate-pulse rounded-xl bg-border/50" />
      <div className="h-20 animate-pulse rounded-xl bg-border/50" />
      <div className="h-20 animate-pulse rounded-xl bg-border/50" />
      <div className="h-20 animate-pulse rounded-xl bg-border/50" />
    </div>
  );
}

export function ItemsLoadError({ load, onRetry }: { load: Extract<LoadState, { status: "error" }>; onRetry: () => void }) {
  return (
    <section role="alert" className="flex flex-col gap-3 rounded-xl border border-danger p-4">
      <p className="font-semibold">{load.message}</p>
      <button type="button" onClick={onRetry} className="h-14 w-full rounded-xl border border-border text-lg font-semibold">
        다시 시도
      </button>
    </section>
  );
}

export function SaveErrorToast({ message, onClose }: { message: string; onClose: () => void }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 md:bottom-6 mx-auto flex w-[min(100%-1.5rem,26rem)] items-start gap-3 rounded-xl border border-danger bg-surface p-4 shadow-lg"
    >
      <p className="flex-1 text-sm font-semibold">{message}</p>
      <button type="button" onClick={onClose} className="-m-2 shrink-0 p-2 text-sm font-semibold text-muted">
        닫기
      </button>
    </div>
  );
}

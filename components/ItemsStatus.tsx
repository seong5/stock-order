// 품목을 불러오는 중, 불러오기 실패, 저장 실패, 방금 한 일 안내를 보여 주는 공통 조각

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

const TOAST_POSITION = "fixed inset-x-0 z-10 mx-auto w-[min(100%-1.5rem,26rem)]";
const TOAST_BOTTOM = "bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-6";
const TOAST_BOTTOM_RAISED = "bottom-[calc(8.5rem+env(safe-area-inset-bottom))] md:bottom-24";

type NoticeToastProps = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
};

export function NoticeToast({ message, actionLabel, onAction, onClose }: NoticeToastProps) {
  return (
    <div role="status" className={`${TOAST_POSITION} ${TOAST_BOTTOM}`}>
      {message && (
        <div className="flex items-center gap-1 rounded-xl bg-foreground py-1.5 pr-1.5 pl-4 text-background shadow-lg">
          <p className="flex-1 py-1.5 text-sm font-semibold break-keep">{message}</p>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="h-11 shrink-0 rounded-lg bg-background px-4 text-sm font-bold text-foreground"
            >
              {actionLabel}
            </button>
          )}
          <button type="button" onClick={onClose} className="h-11 shrink-0 px-3 text-sm font-semibold text-background/80">
            닫기
          </button>
        </div>
      )}
    </div>
  );
}

type SaveErrorToastProps = { message: string; onClose: () => void; raised?: boolean };

export function SaveErrorToast({ message, onClose, raised = false }: SaveErrorToastProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`${TOAST_POSITION} ${raised ? TOAST_BOTTOM_RAISED : TOAST_BOTTOM} flex items-start gap-3 rounded-xl border border-danger bg-surface p-4 shadow-lg`}
    >
      <p className="flex-1 text-sm font-semibold">{message}</p>
      <button type="button" onClick={onClose} className="-m-2 shrink-0 p-2 text-sm font-semibold text-muted">
        닫기
      </button>
    </div>
  );
}

// 매장 링크를 저장하라는 안내와 링크 복사 버튼
"use client";

import { useState } from "react";

type CopyState = "idle" | "copied" | "failed";

const MESSAGES: Record<CopyState, string> = {
  idle: "",
  copied: "링크를 복사했습니다. 메모나 메신저에 붙여 넣어 보관하세요.",
  failed: "복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요.",
};

export function SaveLinkNotice() {
  const [state, setState] = useState<CopyState>("idle");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">이 링크가 매장의 열쇠입니다</h2>
        <p className="text-sm text-muted">
          로그인이 없어서 링크를 잃으면 품목을 다시 찾을 수 없습니다. 복사해서 보관하고, 다른 기기에서도 같은 링크로
          여세요.
        </p>
      </div>
      <button
        type="button"
        onClick={copyLink}
        className="h-12 w-full rounded-lg border border-border font-semibold active:bg-background"
      >
        링크 복사
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {MESSAGES[state]}
      </p>
    </section>
  );
}

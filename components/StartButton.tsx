// 시작 화면의 매장 만들기 버튼 (제출 중 상태 표시)
"use client";

import { useFormStatus } from "react-dom";

export function StartButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-14 w-full rounded-xl bg-accent text-lg font-semibold text-accent-foreground disabled:opacity-60"
    >
      {pending ? "매장을 만드는 중…" : "시작하기"}
    </button>
  );
}

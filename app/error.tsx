// 페이지를 그리다가 예상하지 못한 오류가 났을 때 보여 주는 화면

"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <h1 className="text-2xl font-bold">문제가 생겼습니다</h1>
      <section role="alert" className="flex flex-col gap-3 rounded-xl border border-danger p-4">
        <p className="font-semibold break-keep">
          화면을 보여 주지 못했습니다. 저장된 품목과 발주 목록은 그대로입니다.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="h-14 w-full rounded-xl border border-border text-lg font-semibold"
        >
          다시 시도
        </button>
      </section>
    </>
  );
}

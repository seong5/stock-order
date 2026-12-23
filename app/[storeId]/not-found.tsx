// 매장 링크 형식이 잘못됐을 때의 안내 화면

import Link from "next/link";

export default function StoreNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-bold">재고 발주</h1>
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">매장을 찾을 수 없습니다</h2>
          <p className="text-sm text-muted">링크가 일부만 복사됐을 수 있습니다. 보관해 둔 링크를 다시 확인해 주세요.</p>
        </div>
        <Link
          href="/"
          className="flex h-12 items-center justify-center rounded-lg border border-border font-semibold"
        >
          처음 화면으로
        </Link>
      </section>
    </main>
  );
}

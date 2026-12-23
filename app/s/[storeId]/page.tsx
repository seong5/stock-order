// 매장 페이지 틀: 매장 링크 안내와 품목 영역

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SaveLinkNotice } from "@/components/SaveLinkNotice";
import { isValidStoreId } from "@/lib/store";

export default function StorePage({ params }: PageProps<"/s/[storeId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-bold">재고 발주</h1>
      <Suspense fallback={<StoreSkeleton />}>
        {params.then(({ storeId }) => (
          <StoreContent storeId={storeId} />
        ))}
      </Suspense>
    </main>
  );
}

function StoreContent({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();

  return (
    <>
      <SaveLinkNotice />
      <section className="rounded-xl border border-dashed border-border p-6 text-center text-muted">
        아직 등록한 품목이 없습니다.
      </section>
    </>
  );
}

function StoreSkeleton() {
  return (
    <div role="status" aria-label="불러오는 중" className="flex flex-col gap-6">
      <div className="h-40 animate-pulse rounded-xl bg-border/50" />
      <div className="h-20 animate-pulse rounded-xl bg-border/50" />
    </div>
  );
}

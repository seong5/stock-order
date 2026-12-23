// 매장 홈: 매장 링크 안내와 품목 관리로 가는 길

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveLinkNotice } from "@/components/SaveLinkNotice";
import { isValidStoreId } from "@/lib/store";

export default function StorePage({ params }: PageProps<"/[storeId]">) {
  return (
    <>
      <h1 className="text-2xl font-bold">재고 발주</h1>
      <Suspense fallback={<StoreSkeleton />}>
        {params.then(({ storeId }) => (
          <StoreHome storeId={storeId} />
        ))}
      </Suspense>
    </>
  );
}

function StoreHome({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();

  return (
    <>
      <SaveLinkNotice />
      <Link
        href={`/${storeId}/items`}
        className="flex h-14 items-center justify-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground"
      >
        품목 관리로 가기
      </Link>
    </>
  );
}

function StoreSkeleton() {
  return (
    <div role="status" aria-label="불러오는 중" className="flex flex-col gap-6">
      <div className="h-40 animate-pulse rounded-xl bg-border/50" />
      <div className="h-14 animate-pulse rounded-xl bg-border/50" />
    </div>
  );
}

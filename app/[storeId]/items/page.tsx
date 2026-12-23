// 품목 관리 페이지

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ItemsManager } from "@/components/ItemsManager";
import { isValidStoreId } from "@/lib/store";

export default function ItemsPage({ params }: PageProps<"/[storeId]/items">) {
  return (
    <>
      <h1 className="text-2xl font-bold">품목 관리</h1>
      <Suspense fallback={<div role="status" aria-label="불러오는 중" className="h-14 animate-pulse rounded-xl bg-border/50" />}>
        {params.then(({ storeId }) => (
          <ItemsContent storeId={storeId} />
        ))}
      </Suspense>
    </>
  );
}

function ItemsContent({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();
  return <ItemsManager storeId={storeId} />;
}

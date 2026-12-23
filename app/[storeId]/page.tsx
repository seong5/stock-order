// 재고 체크 페이지 (매장 첫 화면)

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ItemsLoading } from "@/components/ItemsStatus";
import { StockCheck } from "@/components/StockCheck";
import { isValidStoreId } from "@/lib/store";

export default function StockCheckPage({ params }: PageProps<"/[storeId]">) {
  return (
    <>
      <h1 className="text-2xl font-bold">재고 체크</h1>
      <Suspense fallback={<ItemsLoading />}>
        {params.then(({ storeId }) => (
          <StockCheckContent storeId={storeId} />
        ))}
      </Suspense>
    </>
  );
}

function StockCheckContent({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();
  return <StockCheck storeId={storeId} />;
}

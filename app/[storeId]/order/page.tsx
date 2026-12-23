// 발주 목록 페이지

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ItemsLoading } from "@/components/ItemsStatus";
import { OrderList } from "@/components/OrderList";
import { isValidStoreId } from "@/lib/store";

export default function OrderPage({ params }: PageProps<"/[storeId]/order">) {
  return (
    <>
      <h1 className="text-2xl font-bold">발주 목록</h1>
      <Suspense fallback={<ItemsLoading />}>
        {params.then(({ storeId }) => (
          <OrderContent storeId={storeId} />
        ))}
      </Suspense>
    </>
  );
}

function OrderContent({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();
  return <OrderList storeId={storeId} />;
}

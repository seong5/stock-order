// 품목 관리 페이지 (매장 링크 보관 안내 포함)

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ItemsManager } from "@/components/ItemsManager";
import { ItemsLoading } from "@/components/ItemsStatus";
import { SaveLinkNotice } from "@/components/SaveLinkNotice";
import { isValidStoreId } from "@/lib/store";

export default function ItemsPage({ params }: PageProps<"/[storeId]/items">) {
  return (
    <>
      <h1 className="text-2xl font-bold">품목 관리</h1>
      <Suspense fallback={<ItemsLoading />}>
        {params.then(({ storeId }) => (
          <ItemsContent storeId={storeId} />
        ))}
      </Suspense>
    </>
  );
}

function ItemsContent({ storeId }: { storeId: string }) {
  if (!isValidStoreId(storeId)) notFound();

  return (
    <>
      <ItemsManager storeId={storeId} />
      <SaveLinkNotice />
    </>
  );
}

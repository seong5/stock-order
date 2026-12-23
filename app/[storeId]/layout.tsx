// 매장 페이지 공통 틀: 본문 영역과 하단 탭

import { Suspense } from "react";
import { StoreNav } from "@/components/StoreNav";

export default function StoreLayout({ children }: LayoutProps<"/[storeId]">) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-6 pb-24">{children}</main>
      <Suspense fallback={null}>
        <StoreNav />
      </Suspense>
    </>
  );
}

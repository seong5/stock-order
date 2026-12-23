// 전체 페이지 공통 틀: 메타데이터, 본문 영역, 하단 탭

import { Suspense } from "react";
import type { Metadata } from "next";
import { StoreNav } from "@/components/StoreNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "재고 발주",
  description: "떨어진 품목을 눌러 담으면 거래처별 발주 목록으로 정리해 주는 도구",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pt-6 pb-24">{children}</main>
        <Suspense fallback={null}>
          <StoreNav />
        </Suspense>
      </body>
    </html>
  );
}

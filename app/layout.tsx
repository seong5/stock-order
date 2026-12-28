// 전체 페이지 공통 틀: 메타데이터, 메뉴, 본문 영역

import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { PickedCountProvider } from "@/components/PickedCount";
import { StoreNav } from "@/components/StoreNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "재고 발주",
  description: "떨어진 품목을 눌러 담으면 거래처별 발주 목록으로 정리해 주는 도구",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col lg:flex-row">
        <a
          href="#main"
          className="sr-only rounded-lg bg-foreground px-4 py-3 font-semibold text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20"
        >
          본문으로 건너뛰기
        </a>
        <PickedCountProvider>
          <Suspense fallback={null}>
            <StoreNav />
          </Suspense>
          <main id="main" className="mx-auto flex w-full max-w-md min-w-0 flex-1 flex-col gap-6 px-4 pt-6 pb-24 md:max-w-3xl md:px-6 md:pb-10 lg:max-w-5xl lg:px-8">
            {children}
          </main>
        </PickedCountProvider>
      </body>
    </html>
  );
}

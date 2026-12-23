// 전체 페이지 공통 틀과 메타데이터 (매장 링크가 외부로 새지 않게 설정)

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "재고 발주",
  description: "남은 수량을 체크하면 부족한 품목의 발주 목록을 만들어 주는 도구",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

// 메뉴: 모바일은 하단 탭, 태블릿은 상단 탭, PC는 왼쪽 사이드바
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "재고 체크" },
  { href: "/order", label: "발주 목록" },
  { href: "/history", label: "주문 기록" },
  { href: "/items", label: "품목 관리" },
];

export function StoreNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="메뉴"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:border-b md:pb-0 lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:shrink-0 lg:border-b-0 lg:bg-subtle"
    >
      <div className="mx-auto flex max-w-md md:max-w-3xl md:items-center md:gap-6 md:px-6 lg:max-w-none lg:flex-col lg:items-stretch lg:gap-4 lg:px-3 lg:py-6">
        <p className="hidden font-bold md:block lg:px-3 lg:text-lg">재고 발주</p>
        <ul className="flex flex-1 md:flex-none lg:flex-col lg:gap-1">
          {TABS.map((tab) => {
            const active = pathname === tab.href;

            return (
              <li key={tab.href} className="flex-1 md:flex-none">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-14 items-center justify-center font-semibold md:border-b-2 md:px-4 lg:h-12 lg:justify-start lg:rounded-lg lg:border-b-0 lg:px-3 ${
                    active
                      ? "text-accent md:border-accent lg:bg-surface"
                      : "text-muted md:border-transparent lg:hover:bg-surface"
                  }`}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

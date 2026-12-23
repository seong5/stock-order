// 하단 탭
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "재고 체크" },
  { href: "/order", label: "발주 목록" },
  { href: "/items", label: "품목 관리" },
];

export function StoreNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="메뉴"
      className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map((tab) => {
          const active = pathname === tab.href;

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 items-center justify-center font-semibold ${active ? "text-accent" : "text-muted"}`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

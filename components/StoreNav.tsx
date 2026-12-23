// 매장 페이지 하단 탭
"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { isValidStoreId } from "@/lib/store";

const TABS = [
  { path: "", label: "재고 체크" },
  { path: "/order", label: "발주 목록" },
  { path: "/items", label: "품목 관리" },
];

export function StoreNav() {
  const { storeId } = useParams<{ storeId: string }>();
  const pathname = usePathname();
  if (!isValidStoreId(storeId)) return null;

  return (
    <nav
      aria-label="매장 메뉴"
      className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map((tab) => {
          const href = `/${storeId}${tab.path}`;
          const active = pathname === href;

          return (
            <li key={tab.path} className="flex-1">
              <Link
                href={href}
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

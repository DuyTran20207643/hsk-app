"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavTab = {
  href: string;
  label: string;
  match?: string[]; // các đường dẫn làm mục này sáng lên (mặc định: href)
};

type Props = { tabs: NavTab[]; label: string };

// Thanh điều hướng kiểu Kim Bảng: chữ thường màu mực nhạt; mục đang mở in đậm, có vạch chu sa bên dưới.
// Đường dẫn hiện tại chỉ biết khi có người truy cập (trang có mã trong địa chỉ, ví dụ /practice/<mã phiên>),
// nên phần tô sáng mục đang mở nằm trong Suspense; trong lúc chờ thì hiện các mục chưa tô sáng.
export function NavTabs(props: Props) {
  return (
    <Suspense fallback={<TabList {...props} pathname={null} />}>
      <ActiveTabs {...props} />
    </Suspense>
  );
}

function ActiveTabs(props: Props) {
  const pathname = usePathname();
  return <TabList {...props} pathname={pathname} />;
}

function TabList({ tabs, label, pathname }: Props & { pathname: string | null }) {
  return (
    <nav aria-label={label} className="-mx-1 flex overflow-x-auto">
      {tabs.map((tab) => {
        const active =
          pathname !== null && (tab.match ?? [tab.href]).some((p) => pathname === p || pathname.startsWith(`${p}/`));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 shrink-0 items-center px-3 text-subheadline whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ink",
              active ? "font-semibold text-ink" : "text-ink-soft hover:text-ink",
            )}
          >
            {tab.label}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-3 bottom-1 h-0.5 rounded-full",
                active ? "bg-cinnabar" : "bg-transparent",
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}

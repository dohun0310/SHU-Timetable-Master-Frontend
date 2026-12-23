"use client";

import { Badge } from "@dohun0310/components/badge";
import { Button } from "@dohun0310/components/button";
import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useBasket } from "@/components/BasketProvider";
import { semesterLabels, type SemesterInfo } from "@/lib/timetable/types";

const navigation = [
  { href: "/", label: "강좌 찾기" },
  { href: "/build", label: "시간표 만들기" },
  { href: "/my", label: "내 시간표" },
];

function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Header({ semester }: { semester: SemesterInfo | null }) {
  const pathname = usePathname();
  const { baskets } = useBasket();

  return (
    <header className="bg-background/90 sticky top-0 z-20 border-b border-gray-100 backdrop-blur dark:border-gray-800">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          시간표 마법사
        </Link>
        <nav aria-label="주요 메뉴" className="flex items-center gap-1 text-sm">
          {navigation.map((item) => {
            const current = isCurrent(pathname, item.href);
            return (
              <Button
                key={item.href}
                asChild
                variant={current ? "default" : "ghost"}
                size={null}
                className={cn(
                  "px-3 py-1.5 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]",
                  current
                    ? "hover:bg-primary"
                    : "hover:bg-foreground/10 hover:text-foreground font-normal text-gray-600 dark:text-gray-400",
                )}
              >
                <Link href={item.href} aria-current={current ? "page" : undefined}>
                  {item.label}
                </Link>
              </Button>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {baskets.length > 0 ? (
            <Badge
              asChild
              className="rounded-md border-0 transition-none focus-visible:ring-0 [a&]:hover:bg-foreground/85"
            >
              <Link
                href="/build"
                aria-label={`바구니 ${baskets.length}개 · 시간표 만들기로 가기`}
              >
                바구니 {baskets.length}
              </Link>
            </Badge>
          ) : null}
          {semester ? (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {semester.academicYear}학년도 {semesterLabels[semester.semester]}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}

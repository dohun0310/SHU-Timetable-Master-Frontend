"use client";

import {
  Pagination as PaginationNav,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@dohun0310/components/pagination";
import { useRouter, useSearchParams } from "next/navigation";
import type { MouseEvent } from "react";

/** 현재 페이지 주변 최대 5개의 페이지 번호. */
function pageWindow(current: number, totalPages: number): number[] {
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages: number[] = [];
  for (let page = Math.max(1, start); page <= end; page += 1) pages.push(page);
  return pages;
}

/** 페이지 링크는 hover 때 색이 바로 바뀌고, 포커스 링은 예전 버튼처럼 테두리에 붙는다. */
const linkClass =
  "h-auto min-w-9 px-3 py-1.5 transition-none focus-visible:ring-0 focus-visible:outline-offset-0 focus-visible:[outline-style:auto]";
const activeClass = `${linkClass} hover:bg-primary`;
const inactiveClass = `${linkClass} bg-foreground/5 font-normal text-gray-700 hover:bg-foreground/10 hover:text-gray-700 focus-visible:border-input aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:text-gray-300 dark:hover:text-gray-300`;

export default function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  /** 범위를 벗어난 `?page=` 값도 있는 페이지처럼 보여준다. */
  const current = Math.min(Math.max(page, 1), totalPages);

  const hrefOf = (next: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next <= 1) params.delete("page");
    else params.set("page", String(next));
    const query = params.toString();
    return query ? `/?${query}` : "/";
  };

  /** 새 탭으로 여는 클릭은 브라우저에 맡기고, 그 밖에는 페이지를 새로 불러오지 않고 이동한다. */
  const goTo = (event: MouseEvent<HTMLAnchorElement>, next: number) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    router.push(hrefOf(next));
  };

  /** 갈 곳이 없는 이전·다음은 href 없이 비활성으로 둔다. */
  const step = (target: number, enabled: boolean, label: string) => (
    <PaginationItem className="contents">
      {enabled ? (
        <PaginationLink
          size="default"
          href={hrefOf(target)}
          onClick={(event) => goTo(event, target)}
          className={inactiveClass}
        >
          {label}
        </PaginationLink>
      ) : (
        <PaginationLink size="default" role="link" aria-disabled="true" className={inactiveClass}>
          {label}
        </PaginationLink>
      )}
    </PaginationItem>
  );

  return (
    <PaginationNav className="flex-wrap items-center gap-1.5">
      <PaginationContent className="contents">
        {step(current - 1, current > 1, "이전")}
        {pageWindow(current, totalPages).map((target) => (
          <PaginationItem key={target} className="contents">
            <PaginationLink
              size="default"
              isActive={target === current}
              href={hrefOf(target)}
              onClick={(event) => goTo(event, target)}
              className={target === current ? activeClass : inactiveClass}
            >
              {target}
            </PaginationLink>
          </PaginationItem>
        ))}
        {step(current + 1, current < totalPages, "다음")}
      </PaginationContent>
      <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
        {current} / {totalPages}
      </span>
    </PaginationNav>
  );
}

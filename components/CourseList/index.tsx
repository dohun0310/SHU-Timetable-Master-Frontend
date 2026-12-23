import { Empty, EmptyDescription } from "@dohun0310/components/empty";
import { Skeleton } from "@dohun0310/components/skeleton";

import CourseCard from "@/components/CourseCard";
import type { CoursePage } from "@/lib/contracts/course-catalog";

export default function CourseList({ page }: { page: CoursePage }) {
  if (page.courses.length === 0) {
    return (
      <Empty className="bg-foreground/5 flex-none gap-0 border border-gray-200 p-10 md:p-10 dark:border-gray-700">
        <EmptyDescription className="text-sm">조건에 맞는 강좌가 없습니다.</EmptyDescription>
      </Empty>
    );
  }

  const first = (page.page - 1) * page.size + 1;
  const last = first + page.courses.length - 1;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        총 {page.total.toLocaleString()}개 중 {first.toLocaleString()}–{last.toLocaleString()}번째
        강좌
      </p>
      <ul className="flex flex-col gap-2">
        {page.courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </ul>
    </div>
  );
}

export function CourseListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
      <p className="text-sm text-gray-500 dark:text-gray-400">강좌를 불러오는 중입니다…</p>
      <ul className="flex flex-col gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index}>
            <Skeleton className="bg-foreground/5 h-28 rounded-lg border border-gray-100 dark:border-gray-800" />
          </li>
        ))}
      </ul>
    </div>
  );
}

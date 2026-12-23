"use client";

import { Button } from "@dohun0310/components/button";
import { Separator } from "@dohun0310/components/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@dohun0310/components/tooltip";

import type { Course } from "@/lib/timetable/types";
import { professorText } from "@/lib/utils/course-format";

/** 강의시간이 없는 강좌(사이버 강의 등)는 그리드에 자리가 없으므로 표 밖에 따로 적는다. */
export default function UnscheduledList({
  courses,
  onRemove,
}: {
  courses: Course[];
  onRemove?: (courseId: string) => void;
}) {
  if (courses.length === 0) return null;

  return (
    <section className="mt-3">
      <Separator className="mb-3" />
      <h3 className="text-xs font-semibold">시간 미지정</h3>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {courses.map((course) => (
          <li
            key={course.id}
            className="bg-foreground/10 flex items-center gap-1.5 rounded px-2 py-1 text-xs"
          >
            <span className="font-medium">{course.name}</span>
            <span className="text-gray-500 dark:text-gray-400">
              {course.classNumber}분반 · {professorText(course)} · {course.credits}학점
            </span>
            {onRemove ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onRemove(course.id)}
                    aria-label={`${course.name} 빼기`}
                    className="px-1 py-0 h-auto rounded font-normal hover:bg-foreground/10 text-xs text-gray-500 hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
                  >
                    ×
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{course.name} 빼기</TooltipContent>
              </Tooltip>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

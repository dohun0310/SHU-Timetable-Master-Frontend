"use client";

import { Button } from "@dohun0310/components/button";

import { useBasket } from "@/components/BasketProvider";
import { cn } from "@/lib/utils/cn";
import type { Course } from "@/lib/timetable/types";

export default function BasketButton({ course }: { course: Course }) {
  const { courses, addCourse } = useBasket();
  const added = course.id in courses;

  return (
    <Button
      type="button"
      variant={added ? "outline" : "default"}
      disabled={added}
      onClick={() => addCourse(course)}
      aria-label={added ? `${course.name} 바구니에 담김` : `${course.name} 바구니에 담기`}
      className={cn(
        "h-auto px-3 py-1.5 disabled:opacity-100 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input",
        added ? "bg-transparent text-gray-500 dark:text-gray-400" : "hover:bg-foreground/85",
      )}
    >
      {added ? "담김" : "바구니에 담기"}
    </Button>
  );
}

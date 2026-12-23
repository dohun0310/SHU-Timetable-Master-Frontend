"use client";

import { Alert } from "@dohun0310/components/alert";
import { Badge } from "@dohun0310/components/badge";
import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@dohun0310/components/collapsible";
import { Item, ItemActions, ItemContent } from "@dohun0310/components/item";
import { Empty, EmptyDescription } from "@dohun0310/components/empty";
import { cn } from "cn";
import { useState } from "react";

import { useBasket } from "@/components/BasketProvider";
import type { SweepReport } from "@/lib/contracts/timetable-shelf";
import { isSchedulable } from "@/lib/timetable/schedulability";
import type { Basket, Course } from "@/lib/timetable/types";
import { professorText, scheduleLines } from "@/lib/utils/course-format";

function BasketSection({
  course,
  onRemove,
  onPlace,
  placed,
}: {
  course: Course;
  onRemove: () => void;
  onPlace?: (courseId: string) => void;
  placed?: boolean;
}) {
  return (
    <Item
      asChild
      variant="outline"
      size="sm"
      className="bg-background items-start gap-x-2 gap-y-0 rounded px-2.5 py-2"
    >
      <li>
        <ItemContent className="min-w-0 gap-0">
          <p className="truncate text-xs font-medium">
            {course.classNumber}분반 · {professorText(course)}
          </p>
          <p className="mt-0.5 truncate font-mono text-2xs text-gray-500 dark:text-gray-400">
            {scheduleLines(course).join(" / ")}
          </p>
        </ItemContent>
        <ItemActions className="shrink-0 gap-1">
          {onPlace ? (
            <Button
              type="button"
              variant={placed ? "default" : "outline"}
              onClick={() => onPlace(course.id)}
              aria-pressed={placed}
              className={cn(
                "h-auto rounded px-1.5 py-0.5 text-xs transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input",
                placed
                  ? "hover:bg-primary"
                  : "bg-transparent hover:bg-transparent hover:text-current",
              )}
            >
              {placed ? "보드에서 빼기" : "보드에 넣기"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={onRemove}
            aria-label={`${course.name} ${course.classNumber}분반 빼기`}
            className="px-1.5 py-0.5 h-auto rounded font-normal hover:bg-foreground/10 text-xs text-gray-500 hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
          >
            빼기
          </Button>
        </ItemActions>
        {isSchedulable(course) ? null : (
          <Alert
            variant="warning"
            role={undefined}
            className="mt-1.5 static block basis-full rounded px-1.5 py-0.5 text-2xs"
          >
            강의시간 정보가 불완전해 자동 조합에 쓸 수 없습니다
          </Alert>
        )}
      </li>
    </Item>
  );
}

/** 이름이 같고 코드가 다른 과목이 실제로 존재하므로 이름만으로는 바구니를 구별할 수 없다. */
function subjectText(sections: Course[]): string {
  const [first] = sections;
  if (!first) return "";
  return [first.courseCode, first.department?.name].filter(Boolean).join(" · ");
}

function BasketItem({
  basket,
  onPlace,
  placedCourseIds,
}: {
  basket: Basket;
  onPlace?: (courseId: string) => void;
  placedCourseIds?: string[];
}) {
  const { courses, removeBasket, removeCourse, toggleRequired } = useBasket();
  const [open, setOpen] = useState(false);
  const sections = basket.courseIds
    .map((courseId) => courses[courseId])
    .filter((course): course is Course => Boolean(course));
  const hasWarning = sections.some((course) => !isSchedulable(course));
  const subject = subjectText(sections);
  const basketName = subject.length > 0 ? `${basket.label} (${subject})` : basket.label;

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen}>
      <li className="rounded-md border border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-1.5 px-2.5 py-2">
          <CollapsibleTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size={null}
              className="block h-auto min-w-0 flex-1 shrink p-0 text-left text-[length:inherit] font-normal whitespace-normal hover:bg-transparent hover:text-current transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
            >
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium">{basket.label}</span>
                {hasWarning ? (
                  <Badge
                    variant="secondary"
                    className="rounded border-0 bg-orange-50 px-1 py-0 text-2xs font-normal text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                  >
                    주의
                  </Badge>
                ) : null}
              </span>
              {subject.length > 0 ? (
                <span className="mt-0.5 block truncate text-2xs text-gray-500 dark:text-gray-400">
                  {subject}
                </span>
              ) : null}
              <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                분반 {sections.length}개 · {open ? "접기" : "펼치기"}
              </span>
            </Button>
          </CollapsibleTrigger>

          <Button
            type="button"
            variant={basket.required ? "default" : "outline"}
            onClick={() => toggleRequired(basket.id)}
            aria-pressed={basket.required}
            className={cn(
              "h-auto rounded px-2 py-1 text-xs transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input",
              basket.required
                ? "hover:bg-primary"
                : "bg-transparent text-gray-500 hover:bg-transparent hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400",
            )}
          >
            필수
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => removeBasket(basket.id)}
            aria-label={`${basketName} 바구니 삭제`}
            className="px-1.5 py-1 h-auto rounded font-normal hover:bg-foreground/10 text-xs text-gray-500 hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
          >
            삭제
          </Button>
        </div>

        <CollapsibleContent asChild>
          <ul className="flex flex-col gap-1.5 px-2.5 pb-2.5">
            {sections.map((course) => (
              <BasketSection
                key={course.id}
                course={course}
                onRemove={() => removeCourse(basket.id, course.id)}
                onPlace={onPlace}
                placed={placedCourseIds?.includes(course.id)}
              />
            ))}
          </ul>
        </CollapsibleContent>
      </li>
    </Collapsible>
  );
}

/** 정리된 대상에 맞는 문구만 내보낸다. 바구니가 멀쩡한데 정리했다고 하면 안 된다. */
function sweptText(swept: SweepReport): string | null {
  if (swept.workspace && swept.timetables) {
    return "지난 학기의 바구니와 저장된 시간표를 정리했습니다.";
  }
  if (swept.workspace) return "지난 학기의 바구니라 정리했습니다.";
  if (swept.timetables) return "지난 학기의 저장된 시간표를 정리했습니다.";
  return null;
}

/**
 * 바구니는 보드의 존재를 모른다. 보드에 넣고 빼는 일은 콜백으로만 알리고, 지금 보드에 놓인
 * 강좌가 무엇인지도 목록으로 받아 표시만 한다.
 */
export default function BasketPanel({
  onPlace,
  placedCourseIds,
}: {
  onPlace?: (courseId: string) => void;
  placedCourseIds?: string[];
}) {
  const { baskets, swept, canPersist } = useBasket();
  const requiredCount = baskets.filter((basket) => basket.required).length;
  const sweptNotice = sweptText(swept);

  return (
    <Card className="block bg-foreground/5 p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">바구니</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          총 {baskets.length}개 · 필수 {requiredCount}개
        </p>
      </div>

      {sweptNotice ? (
        <Alert
          variant="warning"
          role="status"
          className="mb-3 static block rounded px-2 py-1 text-xs"
        >
          {sweptNotice}
        </Alert>
      ) : null}

      {canPersist ? null : (
        <Alert
          variant="warning"
          role="status"
          className="mb-3 static block rounded px-2 py-1 text-xs"
        >
          바구니가 저장되지 않습니다. 탭을 닫으면 사라집니다.
        </Alert>
      )}

      {baskets.length === 0 ? (
        <Empty className="flex-none gap-0 rounded-md border border-gray-200 px-3 py-6 md:px-3 md:py-6 dark:border-gray-700">
          <EmptyDescription className="text-xs">
            담은 강좌가 없습니다. 듣고 싶은 강좌를 바구니에 담아보세요.
          </EmptyDescription>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {baskets.map((basket) => (
            <BasketItem
              key={basket.id}
              basket={basket}
              onPlace={onPlace}
              placedCourseIds={placedCourseIds}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

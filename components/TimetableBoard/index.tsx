"use client";

import { Button } from "@dohun0310/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@dohun0310/components/tooltip";
import { cn } from "cn";
import type { CSSProperties } from "react";

import UnscheduledList from "@/components/UnscheduledList";
import { cellItems, type CellItem } from "@/lib/timetable/cells";
import { totalCredits } from "@/lib/timetable/credits";
import { blocksAt, buildGrid, isBlockStart, type GridBlock } from "@/lib/timetable/grid";
import { subjectColor, type SubjectColors } from "@/lib/timetable/subject-colors";
import { weekdayLabels, type Course } from "@/lib/timetable/types";

const cellClass = "border border-gray-100 dark:border-gray-800";

/**
 * 한 교시 칸에 놓이는 블록 하나. 시작 교시가 아닌 칸에서는 강좌명을 반복하지 않는다.
 * 화면에서는 칸의 색으로 이어짐을 알 수 있다. 배경색이 사라지는 인쇄와 고대비 모드에서만
 * 화살표를 보이고, 보조 기술에는 글자로 알린다.
 */
function Block({
  block,
  locations,
  period,
  onRemove,
}: {
  block: GridBlock;
  locations: string[];
  period: number;
  onRemove?: (courseId: string) => void;
}) {
  const { course, conflicted } = block;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col justify-start border px-1 py-0.5 text-2xs leading-tight",
        conflicted
          ? "border-red-400 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-900 dark:text-red-100"
          : "border-transparent",
      )}
    >
      {isBlockStart(block, period) ? (
        <>
          <span className="flex items-start gap-0.5">
            <span className="min-w-0 flex-1 truncate font-medium">{course.name}</span>
            {onRemove ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size={null}
                    onClick={() => onRemove(course.id)}
                    aria-label={`${course.name} 빼기`}
                    className="hover:bg-foreground/20 h-auto shrink-0 rounded px-0.5 text-[length:inherit] font-normal hover:text-current transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
                  >
                    ×
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{course.name} 빼기</TooltipContent>
              </Tooltip>
            ) : null}
          </span>
          {locations.length > 0 ? (
            <span
              className={cn("truncate", conflicted ? "" : "opacity-80")}
            >
              {locations.join(", ")}
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span aria-hidden="true" className="hidden print:inline forced-colors:inline">
            ↳
          </span>
          <span className="sr-only">{course.name} 이어짐</span>
        </>
      )}
    </div>
  );
}

/**
 * 칸 전체를 과목 색으로 칠한다. 겹친 칸은 블록마다 빨간색으로 표시하므로 칠하지 않는다.
 * 겹치지 않은 칸에는 한 과목만 놓이므로 첫 항목의 색을 쓴다.
 */
function cellColor(items: CellItem[], colors: SubjectColors): CSSProperties | undefined {
  const [first] = items;
  if (!first || first.block.conflicted) return undefined;

  const color = subjectColor(first.block.course, colors);
  return {
    "--subject-background": color.background,
    "--subject-text": color.text,
    "--subject-dark-background": color.darkBackground,
    "--subject-dark-text": color.darkText,
  } as CSSProperties;
}

/**
 * 강좌 목록을 요일×교시 표로 그리는 표현 컴포넌트. 교시마다 칸을 하나씩 두고 `rowSpan`을 쓰지
 * 않으므로, 시작 교시가 다른 채 겹치는 강좌도 각자 자기 칸에 온전히 나타난다.
 */
export default function TimetableBoard({
  courses,
  colors,
  onRemove,
}: {
  courses: Course[];
  colors: SubjectColors;
  onRemove?: (courseId: string) => void;
}) {
  const grid = buildGrid(courses);
  const conflicted = grid.blocks.some((block) => block.conflicted);

  return (
    <section className="bg-foreground/5 rounded-lg border border-gray-100 p-3 sm:p-4 dark:border-gray-800">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] table-fixed border-collapse">
          <caption className="sr-only">요일별 교시 시간표</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className={cn(
                  cellClass,
                  "text-2xs w-9 py-1 font-medium text-gray-500 dark:text-gray-400",
                )}
              >
                교시
              </th>
              {grid.days.map((day) => (
                <th key={day} scope="col" className={cn(cellClass, "py-1 text-xs font-medium")}>
                  {weekdayLabels[day]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.periods.map((period) => (
              <tr key={period}>
                <th
                  scope="row"
                  className={cn(
                    cellClass,
                    "text-2xs font-medium text-gray-500 dark:text-gray-400",
                  )}
                >
                  {period}
                </th>
                {grid.days.map((day) => {
                  const items = cellItems(blocksAt(grid, day, period));
                  const color = cellColor(items, colors);
                  return (
                    <td
                      key={day}
                      style={color}
                      className={cn(
                        cellClass,
                        "h-10 p-0.5 align-top",
                        color
                          ? "bg-(--subject-background) text-(--subject-text) dark:bg-(--subject-dark-background) dark:text-(--subject-dark-text)"
                          : "bg-background",
                      )}
                    >
                      {items.length > 0 ? (
                        <div className="flex h-full gap-0.5">
                          {items.map((item) => (
                            <Block
                              key={item.key}
                              block={item.block}
                              locations={item.locations}
                              period={period}
                              onRemove={onRemove}
                            />
                          ))}
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">총 {totalCredits(courses)}학점</p>
        {conflicted ? (
          <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
            겹치는 강좌가 있습니다
          </p>
        ) : null}
      </div>

      <UnscheduledList courses={grid.unscheduled} onRemove={onRemove} />
    </section>
  );
}

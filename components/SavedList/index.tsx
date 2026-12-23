"use client";

import { Button } from "@dohun0310/components/button";
import { Item, ItemActions } from "@dohun0310/components/item";
import { cn } from "cn";

import type { SavedTimetable } from "@/lib/contracts/timetable-shelf";
import { totalCredits } from "@/lib/timetable/credits";

function savedAtText(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
}

export default function SavedList({
  timetables,
  openedId,
  onOpen,
  onRemove,
}: {
  timetables: SavedTimetable[];
  openedId: string | null;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {timetables.map((timetable) => (
        <Item
          key={timetable.id}
          asChild
          variant="outline"
          size="sm"
          className={cn(
            "flex-nowrap gap-2 px-3 py-2",
            timetable.id === openedId ? "border-foreground" : null,
          )}
        >
          <li>
            <Button
              type="button"
              variant="ghost"
              size={null}
              onClick={() => onOpen(timetable.id)}
              aria-pressed={timetable.id === openedId}
              className="block h-auto min-w-0 flex-1 shrink p-0 text-left text-[length:inherit] font-normal whitespace-normal hover:bg-transparent hover:text-current transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
            >
              <span className="block truncate text-sm font-medium">{timetable.name}</span>
              <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                강좌 {timetable.courses.length}개 · 총 {totalCredits(timetable.courses)}학점 ·{" "}
                {savedAtText(timetable.savedAt)}
              </span>
            </Button>
            <ItemActions>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onRemove(timetable.id)}
                aria-label={`${timetable.name} 삭제`}
                className="px-2 py-1 h-auto rounded font-normal hover:bg-foreground/10 text-xs text-gray-500 hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
              >
                삭제
              </Button>
            </ItemActions>
          </li>
        </Item>
      ))}
    </ul>
  );
}

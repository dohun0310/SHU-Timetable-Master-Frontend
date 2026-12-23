"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@dohun0310/components/alert-dialog";
import { Button } from "@dohun0310/components/button";
import { Item, ItemActions } from "@dohun0310/components/item";
import { cn } from "cn";
import { type RefObject, useRef, useState } from "react";

import type { SavedTimetable } from "@/lib/contracts/timetable-shelf";
import { totalCredits } from "@/lib/timetable/credits";

function savedAtText(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
}

export default function SavedList({
  emptyLink,
  timetables,
  openedId,
  onOpen,
  onRemove,
}: {
  emptyLink: RefObject<HTMLAnchorElement | null>;
  timetables: SavedTimetable[];
  openedId: string | null;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** 닫히는 동안에도 이름이 남아 있도록 마지막으로 고른 시간표를 들고 있는다. */
  const [removing, setRemoving] = useState<SavedTimetable | null>(null);
  const openButtons = useRef(new Map<string, HTMLButtonElement>());
  /** 취소하면 누른 삭제 버튼으로, 삭제하면 이웃 시간표나 만들기 링크로 돌아간다. */
  const focusAfterClose = useRef<HTMLButtonElement | null>(null);

  /** 저장된 시간표는 되돌릴 수 없으므로 한 번 더 묻고 지운다. */
  const confirmRemove = () => {
    if (!removing) return;
    const index = timetables.findIndex((timetable) => timetable.id === removing.id);
    const neighbor = timetables[index + 1] ?? timetables[index - 1] ?? null;
    focusAfterClose.current = neighbor ? (openButtons.current.get(neighbor.id) ?? null) : null;
    onRemove(removing.id);
  };

  return (
    <>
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
                ref={(element) => {
                  if (element) openButtons.current.set(timetable.id, element);
                  else openButtons.current.delete(timetable.id);
                }}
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
                  onClick={(event) => {
                    focusAfterClose.current = event.currentTarget;
                    setRemoving(timetable);
                    setConfirmOpen(true);
                  }}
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

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (focusAfterClose.current ?? emptyLink.current)?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">저장된 시간표를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription className="max-h-[40dvh] overflow-y-auto wrap-anywhere">
              &lsquo;{removing?.name}&rsquo; 시간표를 삭제합니다. 삭제한 시간표는 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-auto bg-transparent font-normal text-gray-700 hover:bg-foreground/10 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input">
              취소
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemove}
              className="h-auto hover:bg-foreground/85 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

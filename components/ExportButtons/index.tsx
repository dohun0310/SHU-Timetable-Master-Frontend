"use client";

import { Button } from "@dohun0310/components/button";
import { useState } from "react";

import { exportTimetablePdf, exportTimetablePng } from "@/lib/export";
import type { SubjectColors } from "@/lib/timetable/subject-colors";
import type { Course } from "@/lib/timetable/types";

/** 보드에 강좌가 없으면 내보낼 것이 없다. */
export default function ExportButtons({
  courses,
  name,
  colors,
}: {
  courses: Course[];
  name: string;
  colors: SubjectColors;
}) {
  const [failed, setFailed] = useState(false);
  const disabled = courses.length === 0;

  const run = async (kind: "png" | "pdf") => {
    setFailed(false);
    try {
      if (kind === "png") await exportTimetablePng(courses, name, colors);
      else exportTimetablePdf(courses, name, colors);
    } catch {
      setFailed(true);
    }
  };

  const buttonClass =
    "h-auto bg-transparent px-3 py-1.5 text-xs hover:bg-foreground/10 disabled:text-gray-400 disabled:opacity-100 dark:disabled:text-gray-600 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => run("png")}
        disabled={disabled}
        className={buttonClass}
      >
        PNG로 저장
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => run("pdf")}
        disabled={disabled}
        className={buttonClass}
      >
        PDF로 저장
      </Button>
      {failed ? (
        <p role="status" className="text-xs text-gray-500 dark:text-gray-400">
          내보내지 못했습니다. 다시 시도해주세요.
        </p>
      ) : null}
    </div>
  );
}

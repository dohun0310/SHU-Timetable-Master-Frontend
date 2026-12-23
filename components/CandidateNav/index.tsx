"use client";

import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";

const buttonClass =
  "h-auto bg-transparent px-3 py-1.5 hover:bg-foreground/10 disabled:text-gray-400 disabled:opacity-100 dark:disabled:text-gray-600 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input";

export default function CandidateNav({
  index,
  total,
  truncated,
  onPrev,
  onNext,
}: {
  index: number;
  total: number;
  truncated: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <Card className="block bg-foreground/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm font-medium">
          후보 {index + 1} / {total}
        </p>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            onClick={onPrev}
            disabled={index === 0}
            className={buttonClass}
          >
            이전
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onNext}
            disabled={index >= total - 1}
            className={buttonClass}
          >
            다음
          </Button>
        </div>
      </div>

      {truncated ? (
        <p className="mt-2 rounded border border-orange-300 bg-orange-50 px-2 py-1 text-xs text-orange-800 dark:border-orange-800 dark:bg-orange-900 dark:text-orange-200">
          후보가 너무 많아 일부만 찾았습니다. 조건을 좁혀보세요.
        </p>
      ) : null}
    </Card>
  );
}

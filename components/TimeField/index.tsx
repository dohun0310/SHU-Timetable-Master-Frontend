"use client";

import { Label } from "@dohun0310/components/label";
import { TimePicker } from "@dohun0310/components/time-picker";
import type { ComponentProps } from "react";

type TimeFieldProps = Pick<
  ComponentProps<typeof TimePicker>,
  "name" | "value" | "defaultValue" | "onValueChange"
> & { id: string; label: string };

/**
 * 라벨이 붙은 시간 선택기. 라벨만 연결하면 스크린 리더가 고른 시각을 읽지 않으므로
 * 버튼 자신도 이름에 넣어 "시작 시각 이후 10:00"처럼 읽히게 한다.
 */
export default function TimeField({ id, label, ...props }: TimeFieldProps) {
  const labelId = `${id}-label`;

  return (
    <div>
      <Label
        id={labelId}
        htmlFor={id}
        className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400"
      >
        {label}
      </Label>
      <TimePicker
        id={id}
        aria-labelledby={`${labelId} ${id}`}
        className="h-auto w-full min-w-0 bg-background px-2.5 py-1.5 transition-none focus-visible:border-gray-500 focus-visible:ring-0 data-[placeholder]:text-gray-400"
        {...props}
      />
    </div>
  );
}

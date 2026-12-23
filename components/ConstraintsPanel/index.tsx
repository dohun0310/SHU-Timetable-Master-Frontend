"use client";

import { Alert } from "@dohun0310/components/alert";
import { Card } from "@dohun0310/components/card";
import { Input } from "@dohun0310/components/input";
import { Label } from "@dohun0310/components/label";
import { Toggle } from "@dohun0310/components/toggle";

import { useBasket } from "@/components/BasketProvider";
import { weekdayLabels, weekdays, type Weekday } from "@/lib/timetable/types";

const fieldClass =
  "h-auto appearance-none bg-background px-2.5 py-1.5 text-sm transition-none placeholder:text-gray-400 selection:bg-[color:revert] selection:text-[color:revert] focus:border-gray-500 focus-visible:border-gray-500 focus-visible:ring-0 aria-invalid:border-input aria-invalid:focus:border-gray-500 aria-invalid:focus-visible:border-gray-500";
const labelClass = "mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400";

/** 칩은 hover 때 색이 바뀌지 않고, 누르면 전경색으로 채워진다. */
function chipClass(pressed: boolean): string {
  const base =
    "h-auto min-w-0 text-xs font-normal whitespace-normal transition-none hover:bg-transparent focus-visible:border-input focus-visible:ring-2 focus-visible:ring-gray-500";
  return pressed
    ? base
    : `${base} text-gray-700 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300`;
}

/** 공강일은 주말을 뺀 월~금만 고른다. */
const selectableDays = weekdays.filter((day) => day !== "SATURDAY" && day !== "SUNDAY");

function toTime(value: string): string | null {
  return value.length > 0 ? value : null;
}

function toCredits(value: string): number | null {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export default function ConstraintsPanel() {
  const { constraints, setConstraints } = useBasket();
  const { minCredits, maxCredits } = constraints;
  const invalidRange = minCredits !== null && maxCredits !== null && minCredits > maxCredits;

  const setFreeDay = (day: Weekday, pressed: boolean) => {
    setConstraints((previous) => ({
      ...previous,
      freeDays: pressed
        ? [...previous.freeDays.filter((selected) => selected !== day), day]
        : previous.freeDays.filter((selected) => selected !== day),
    }));
  };

  return (
    <Card className="block bg-foreground/5 p-4">
      <h2 className="mb-3 text-sm font-semibold">조합 조건</h2>

      <fieldset>
        <legend className={labelClass}>공강일</legend>
        <div className="flex flex-wrap gap-1.5">
          {selectableDays.map((day) => (
            <Toggle
              key={day}
              variant="outline"
              pressed={constraints.freeDays.includes(day)}
              onPressedChange={(pressed) => setFreeDay(day, pressed)}
              aria-label={`공강일 ${weekdayLabels[day]}`}
              className={`${chipClass(constraints.freeDays.includes(day))} h-8 w-8 px-0`}
            >
              {weekdayLabels[day]}
            </Toggle>
          ))}
        </div>
      </fieldset>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <Label className={labelClass} htmlFor="constraint-avoid-before">
            이 시각 이전 회피
          </Label>
          <Input
            id="constraint-avoid-before"
            type="time"
            value={constraints.avoidBefore ?? ""}
            onChange={(event) =>
              setConstraints((previous) => ({ ...previous, avoidBefore: toTime(event.target.value) }))
            }
            className={fieldClass}
          />
        </div>
        <div>
          <Label className={labelClass} htmlFor="constraint-avoid-after">
            이 시각 이후 회피
          </Label>
          <Input
            id="constraint-avoid-after"
            type="time"
            value={constraints.avoidAfter ?? ""}
            onChange={(event) =>
              setConstraints((previous) => ({ ...previous, avoidAfter: toTime(event.target.value) }))
            }
            className={fieldClass}
          />
        </div>
        <div>
          <Label className={labelClass} htmlFor="constraint-min-credits">
            최소 학점
          </Label>
          <Input
            id="constraint-min-credits"
            type="number"
            min={0}
            max={30}
            value={constraints.minCredits ?? ""}
            aria-invalid={invalidRange}
            aria-describedby={invalidRange ? "constraint-credits-error" : undefined}
            onChange={(event) =>
              setConstraints((previous) => ({ ...previous, minCredits: toCredits(event.target.value) }))
            }
            className={fieldClass}
          />
        </div>
        <div>
          <Label className={labelClass} htmlFor="constraint-max-credits">
            최대 학점
          </Label>
          <Input
            id="constraint-max-credits"
            type="number"
            min={0}
            max={30}
            value={constraints.maxCredits ?? ""}
            aria-invalid={invalidRange}
            aria-describedby={invalidRange ? "constraint-credits-error" : undefined}
            onChange={(event) =>
              setConstraints((previous) => ({ ...previous, maxCredits: toCredits(event.target.value) }))
            }
            className={fieldClass}
          />
        </div>
      </div>

      {invalidRange ? (
        <Alert
          variant="warning"
          id="constraint-credits-error"
          className="mt-2 static block rounded px-2 py-1 text-xs"
        >
          최소 학점이 최대 학점보다 큽니다. 범위를 다시 확인해주세요.
        </Alert>
      ) : null}
    </Card>
  );
}

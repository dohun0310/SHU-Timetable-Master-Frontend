"use client";

import { Alert } from "@dohun0310/components/alert";
import { Card } from "@dohun0310/components/card";
import { FieldLegend, FieldSet } from "@dohun0310/components/field";
import { Input } from "@dohun0310/components/input";
import { Label } from "@dohun0310/components/label";
import { Toggle } from "@dohun0310/components/toggle";

import { useBasket } from "@/components/BasketProvider";
import TimeField from "@/components/TimeField";
import { chipClass, fieldClass, labelClass, legendClass } from "@/lib/field-styles";
import { weekdayLabels, weekdays, type Weekday } from "@/lib/timetable/types";

/** 학점 범위가 잘못되면 아래 안내로 알리므로 입력 칸의 테두리 색은 그대로 둔다. */
const creditsClass = `${fieldClass} aria-invalid:border-input aria-invalid:focus:border-gray-500 aria-invalid:focus-visible:border-gray-500`;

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

      <FieldSet className="block">
        <FieldLegend className={legendClass}>공강일</FieldLegend>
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
      </FieldSet>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <TimeField
          id="constraint-avoid-before"
          label="이 시각 이전 회피"
          value={constraints.avoidBefore ?? ""}
          onValueChange={(value) =>
            setConstraints((previous) => ({ ...previous, avoidBefore: toTime(value) }))
          }
        />
        <TimeField
          id="constraint-avoid-after"
          label="이 시각 이후 회피"
          value={constraints.avoidAfter ?? ""}
          onValueChange={(value) =>
            setConstraints((previous) => ({ ...previous, avoidAfter: toTime(value) }))
          }
        />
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
            className={creditsClass}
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
            className={creditsClass}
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

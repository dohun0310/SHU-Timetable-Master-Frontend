"use client";

import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";
import { Input } from "@dohun0310/components/input";
import { Label } from "@dohun0310/components/label";
import { NativeSelect } from "@dohun0310/components/native-select";
import { Toggle } from "@dohun0310/components/toggle";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import type { CatalogFilter, CatalogFilters } from "@/lib/contracts/course-catalog";
import { weekdayLabels, weekdays } from "@/lib/timetable/types";

const sortOptions: Array<{ value: string; label: string }> = [
  { value: "name", label: "강좌명순" },
  { value: "credits", label: "학점순" },
];

/**
 * 전공(100여 개)·교수(400여 개)는 `<select>`로 늘어놓으면 찾기가 어려워
 * 입력하면서 좁혀지는 `<datalist>` 자동완성으로 다룬다. 표시는 label, 전송은 id.
 */
function useLabelIndex(options: CatalogFilter[]) {
  return useMemo(() => {
    const idToLabel = new Map(options.map((option) => [option.id, option.label]));
    const labelToId = new Map(options.map((option) => [option.label.toLowerCase(), option.id]));
    return { idToLabel, labelToId };
  }, [options]);
}

function fieldClass(): string {
  return "h-auto appearance-none bg-background px-2.5 py-1.5 text-sm transition-none placeholder:text-gray-400 selection:bg-[color:revert] selection:text-[color:revert] focus:border-gray-500 focus-visible:border-gray-500 focus-visible:ring-0";
}

/** 앱의 선택 상자는 화살표 없이 칸 너비를 채운다. */
function selectClass(): string {
  return `${fieldClass()} [&+svg]:hidden`;
}

const selectWrapperClass =
  "[&>[data-slot=native-select-wrapper]]:static [&>[data-slot=native-select-wrapper]]:w-full";

/** 칩은 hover 때 색이 바뀌지 않고, 누르면 전경색으로 채워진다. */
function chipClass(pressed: boolean): string {
  const base =
    "h-auto min-w-0 text-xs font-normal whitespace-normal transition-none hover:bg-transparent focus-visible:border-input focus-visible:ring-2 focus-visible:ring-gray-500";
  return pressed
    ? base
    : `${base} text-gray-700 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300`;
}

function labelClass(): string {
  return "mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400";
}

export default function SearchFilters({ filters }: { filters: CatalogFilters }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [unknownFields, setUnknownFields] = useState<string[]>([]);

  const majorIndex = useLabelIndex(filters.majors);
  const professorIndex = useLabelIndex(filters.professors);

  const listOf = (key: string): string[] =>
    searchParams
      .getAll(key)
      .flatMap((value) => value.split(","))
      .map((value) => value.trim())
      .filter(Boolean);

  const selectedCategories = listOf("category");
  const selectedDays = listOf("day");
  const selectedRemote = searchParams.get("remote") === "true";

  /**
   * 칩은 폼 값이지만 클릭으로 다루면 iOS에서 엉뚱한 칩이 켜진다(공용 Toggle 주석 참고).
   * 그래서 선택 상태를 직접 들고 있다가 hidden input으로 폼에 실어 보낸다. 검색이 끝나 URL이
   * 바뀌면 그 URL을 다시 정답으로 삼는다.
   */
  const urlKey = searchParams.toString();
  const [chips, setChips] = useState({
    urlKey,
    categories: selectedCategories,
    days: selectedDays,
    remote: selectedRemote,
  });
  if (chips.urlKey !== urlKey) {
    setChips({ urlKey, categories: selectedCategories, days: selectedDays, remote: selectedRemote });
  }

  const setChip = (key: "categories" | "days", value: string, pressed: boolean) => {
    setChips((previous) => ({
      ...previous,
      [key]: pressed
        ? [...previous[key].filter((selected) => selected !== value), value]
        : previous[key].filter((selected) => selected !== value),
    }));
  };

  /** 같은 선택이면 누른 순서와 무관하게 같은 URL이 나와야 공유·캐시가 흔들리지 않는다. */
  const orderedCategories = filters.categories
    .map((category) => category.id)
    .filter((id) => chips.categories.includes(id));
  const orderedDays = weekdays.filter((day) => chips.days.includes(day));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    const unknown: string[] = [];

    const put = (key: string, value: FormDataEntryValue | null) => {
      const text = typeof value === "string" ? value.trim() : "";
      if (text) params.set(key, text);
    };
    const putAll = (key: string, values: FormDataEntryValue[]) => {
      const list = values.filter((value): value is string => typeof value === "string");
      if (list.length > 0) params.set(key, list.join(","));
    };
    const putByLabel = (
      key: string,
      fieldLabel: string,
      index: ReturnType<typeof useLabelIndex>,
    ) => {
      const raw = form.get(key);
      const text = typeof raw === "string" ? raw.trim() : "";
      if (!text) return;
      const id = index.labelToId.get(text.toLowerCase());
      if (id) params.set(key, id);
      else unknown.push(fieldLabel);
    };

    put("q", form.get("q"));
    putAll("category", form.getAll("category"));
    put("department", form.get("department"));
    putByLabel("major", "전공", majorIndex);
    putByLabel("professor", "교수", professorIndex);
    putAll("day", form.getAll("day"));
    put("startAfter", form.get("startAfter"));
    put("endBefore", form.get("endBefore"));
    put("minCredits", form.get("minCredits"));
    put("maxCredits", form.get("maxCredits"));
    put("remote", form.get("remote"));
    const sort = form.get("sort");
    if (typeof sort === "string" && sort !== "name") params.set("sort", sort);

    setUnknownFields(unknown);
    setOpen(false);
    const query = params.toString();
    router.push(query ? `/?${query}` : "/");
  };

  const handleReset = () => {
    setUnknownFields([]);
    setChips({ urlKey: "", categories: [], days: [], remote: false });
    router.push("/");
  };

  const activeCount = Array.from(searchParams.keys()).filter(
    (key) => key !== "page" && key !== "sort",
  ).length;

  return (
    <Card className="block bg-foreground/5 p-4">
      <div className="flex items-center justify-between md:mb-3">
        <h2 className="text-sm font-semibold">검색 조건</h2>
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen((previous) => !previous)}
          aria-expanded={open}
          className="h-auto bg-transparent px-2.5 py-1 text-xs font-normal text-gray-600 hover:bg-transparent hover:text-gray-600 md:hidden dark:text-gray-300 dark:hover:text-gray-300 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input"
        >
          {open ? "접기" : `펼치기${activeCount > 0 ? ` (${activeCount})` : ""}`}
        </Button>
      </div>

      {/* 패널이 접혀도 보여야 하므로 form 바깥에 둔다. */}
      {unknownFields.length > 0 ? (
        <p
          role="status"
          className="mt-3 mb-3 text-xs text-orange-700 md:mt-0 dark:text-orange-300"
        >
          목록에 없는 값이라 {unknownFields.join(", ")} 조건은 적용하지 않았습니다. 자동완성
          목록에서 골라주세요.
        </p>
      ) : null}

      <form
        key={searchParams.toString()}
        onSubmit={handleSubmit}
        className={`${open ? "block" : "hidden"} md:block`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Label className={labelClass()} htmlFor="filter-q">
              검색어
            </Label>
            <Input
              id="filter-q"
              name="q"
              type="search"
              defaultValue={searchParams.get("q") ?? ""}
              placeholder="강좌명, 과목코드, 교수명"
              className={fieldClass()}
            />
          </div>

          <div className={selectWrapperClass}>
            <Label className={labelClass()} htmlFor="filter-department">
              학과
            </Label>
            <NativeSelect
              id="filter-department"
              name="department"
              defaultValue={searchParams.get("department") ?? ""}
              className={selectClass()}
            >
              <option value="">전체</option>
              {filters.departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.label} ({department.count})
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className={selectWrapperClass}>
            <Label className={labelClass()} htmlFor="filter-sort">
              정렬
            </Label>
            <NativeSelect
              id="filter-sort"
              name="sort"
              defaultValue={searchParams.get("sort") ?? "name"}
              className={selectClass()}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div>
            <Label className={labelClass()} htmlFor="filter-major">
              전공 (입력해 검색)
            </Label>
            <Input
              id="filter-major"
              name="major"
              list="major-options"
              defaultValue={majorIndex.idToLabel.get(searchParams.get("major") ?? "") ?? ""}
              placeholder="예: 소프트웨어융합학과"
              className={fieldClass()}
            />
            <datalist id="major-options">
              {filters.majors.map((major) => (
                <option key={major.id} value={major.label} />
              ))}
            </datalist>
          </div>

          <div>
            <Label className={labelClass()} htmlFor="filter-professor">
              교수 (입력해 검색)
            </Label>
            <Input
              id="filter-professor"
              name="professor"
              list="professor-options"
              defaultValue={
                professorIndex.idToLabel.get(searchParams.get("professor") ?? "") ?? ""
              }
              placeholder="예: 홍길동"
              className={fieldClass()}
            />
            <datalist id="professor-options">
              {filters.professors.map((professor) => (
                <option key={professor.id} value={professor.label} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className={labelClass()} htmlFor="filter-start-after">
                시작 시각 이후
              </Label>
              <Input
                id="filter-start-after"
                name="startAfter"
                type="time"
                defaultValue={searchParams.get("startAfter") ?? ""}
                className={fieldClass()}
              />
            </div>
            <div>
              <Label className={labelClass()} htmlFor="filter-end-before">
                종료 시각 이전
              </Label>
              <Input
                id="filter-end-before"
                name="endBefore"
                type="time"
                defaultValue={searchParams.get("endBefore") ?? ""}
                className={fieldClass()}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className={labelClass()} htmlFor="filter-min-credits">
                최소 학점
              </Label>
              <Input
                id="filter-min-credits"
                name="minCredits"
                type="number"
                min={0}
                max={30}
                defaultValue={searchParams.get("minCredits") ?? ""}
                className={fieldClass()}
              />
            </div>
            <div>
              <Label className={labelClass()} htmlFor="filter-max-credits">
                최대 학점
              </Label>
              <Input
                id="filter-max-credits"
                name="maxCredits"
                type="number"
                min={0}
                max={30}
                defaultValue={searchParams.get("maxCredits") ?? ""}
                className={fieldClass()}
              />
            </div>
          </div>
        </div>

        <fieldset className="mt-3">
          <legend className={labelClass()}>이수구분</legend>
          <div className="flex flex-wrap gap-1.5">
            {filters.categories.map((category) => (
              <Toggle
                key={category.id}
                variant="outline"
                pressed={chips.categories.includes(category.id)}
                onPressedChange={(pressed) => setChip("categories", category.id, pressed)}
                aria-label={`이수구분 ${category.label}`}
                className={`${chipClass(chips.categories.includes(category.id))} gap-1.5 px-2.5 py-1`}
              >
                {category.label} ({category.count})
              </Toggle>
            ))}
          </div>
          {orderedCategories.map((category) => (
            <input key={category} type="hidden" name="category" value={category} />
          ))}
        </fieldset>

        <fieldset className="mt-3">
          <legend className={labelClass()}>요일</legend>
          <div className="flex flex-wrap gap-1.5">
            {weekdays.map((day) => (
              <Toggle
                key={day}
                variant="outline"
                pressed={chips.days.includes(day)}
                onPressedChange={(pressed) => setChip("days", day, pressed)}
                aria-label={`요일 ${weekdayLabels[day]}`}
                className={`${chipClass(chips.days.includes(day))} h-8 w-8 px-0`}
              >
                {weekdayLabels[day]}
              </Toggle>
            ))}
          </div>
          {orderedDays.map((day) => (
            <input key={day} type="hidden" name="day" value={day} />
          ))}
        </fieldset>

        <fieldset className="mt-3">
          <legend className={labelClass()}>수업 방식</legend>
          <Toggle
            variant="outline"
            pressed={chips.remote}
            aria-label="수업 방식 원격수업만"
            onPressedChange={(pressed) => setChips((previous) => ({ ...previous, remote: pressed }))}
            className={`${chipClass(chips.remote)} gap-1.5 px-2.5 py-1`}
          >
            원격수업만
          </Toggle>
          {chips.remote ? <input type="hidden" name="remote" value="true" /> : null}
        </fieldset>

        <div className="mt-4 flex gap-2">
          <Button type="submit" className="h-auto hover:bg-foreground/85 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]">
            검색
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="h-auto bg-transparent font-normal text-gray-700 hover:bg-foreground/10 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input"
          >
            초기화
          </Button>
        </div>
      </form>
    </Card>
  );
}

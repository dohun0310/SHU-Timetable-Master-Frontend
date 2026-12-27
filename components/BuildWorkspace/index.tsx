"use client";

import { Alert } from "@dohun0310/components/alert";
import { Button } from "@dohun0310/components/button";
import { Input } from "@dohun0310/components/input";
import { Spinner } from "@dohun0310/components/spinner";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { generateTimetables, type GenerateOutcome } from "@/app/build/actions";
import BasketPanel from "@/components/BasketPanel";
import { useBasket } from "@/components/BasketProvider";
import CandidateNav from "@/components/CandidateNav";
import ConstraintsPanel from "@/components/ConstraintsPanel";
import ExportButtons from "@/components/ExportButtons";
import TimetableBoard from "@/components/TimetableBoard";
import { generateLimits, type GenerateResult } from "@/lib/contracts/timetable-maker";
import { conflictingCourseIds } from "@/lib/timetable/conflict";
import { unschedulableCourses } from "@/lib/timetable/schedulability";
import {
  weekdayLabels,
  type Basket,
  type Constraints,
  type Course,
  type SemesterKey,
} from "@/lib/timetable/types";

const candidateLimit = 20;

type Feedback =
  | { kind: "tooLarge"; message: string }
  | { kind: "missing"; courseIds: string[] }
  | { kind: "unschedulable"; courses: Course[] }
  | { kind: "empty" }
  | { kind: "truncated" }
  | { kind: "invalid" | "unavailable"; message: string };

/** 조합에 쓴 결과와, 그 결과를 만든 입력. 입력이 바뀌었는지 렌더 중에 비교하려고 함께 들고 있는다. */
interface Outcome {
  signature: string;
  result: GenerateResult | null;
  feedback: Feedback | null;
}

/**
 * 결과를 만들어낸 입력(바구니 구성·제약)의 지문. 이 값이 달라지면 화면에 남은 결과는 더 이상
 * 지금 조건의 답이 아니다. 서버로 보내는 값은 모두 지문에 넣는다. 담긴 순서만 달라진 것은
 * 같은 입력이므로, 헛되이 결과를 버리지 않도록 정렬해서 이어붙인다.
 */
function inputSignature(baskets: Basket[], constraints: Constraints): string {
  const basketPart = baskets
    .map(
      (basket) =>
        `${basket.id}:${basket.label}:${basket.required ? 1 : 0}:${[...basket.courseIds].sort().join(",")}`,
    )
    .sort()
    .join("|");
  const { freeDays, avoidBefore, avoidAfter, minCredits, maxCredits } = constraints;
  const constraintPart = [
    [...freeDays].sort().join(","),
    avoidBefore ?? "",
    avoidAfter ?? "",
    minCredits ?? "",
    maxCredits ?? "",
  ].join("/");
  return `${basketPart}#${constraintPart}`;
}

/** 결과가 0개일 때 무엇을 풀어야 할지 알려주려면 지금 걸린 제약을 그대로 보여줘야 한다. */
function constraintLines(constraints: Constraints): string[] {
  const lines: string[] = [];
  if (constraints.freeDays.length > 0) {
    lines.push(`공강일: ${constraints.freeDays.map((day) => weekdayLabels[day]).join(", ")}`);
  }
  if (constraints.avoidBefore) lines.push(`${constraints.avoidBefore} 이전 회피`);
  if (constraints.avoidAfter) lines.push(`${constraints.avoidAfter} 이후 회피`);
  if (constraints.minCredits !== null) lines.push(`최소 ${constraints.minCredits}학점`);
  if (constraints.maxCredits !== null) lines.push(`최대 ${constraints.maxCredits}학점`);
  return lines;
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <Alert
      variant="warning"
      role="status"
      className="static block rounded-lg p-3 text-sm"
    >
      {children}
    </Alert>
  );
}

function FeedbackNotice({
  feedback,
  constraints,
  courses,
  onRemoveMissing,
}: {
  feedback: Feedback;
  constraints: Constraints;
  courses: Record<string, Course>;
  onRemoveMissing: (courseIds: string[]) => void;
}) {
  /** 백엔드는 id만 알려준다. 이름은 담을 때 찍어 둔 스냅샷에서 찾는다. */
  if (feedback.kind === "missing") {
    const names = feedback.courseIds.map((courseId) => {
      const course = courses[courseId];
      return course ? `${course.name} ${course.classNumber}분반` : courseId;
    });
    return (
      <Notice>
        <p className="font-medium">지금은 개설 목록에 없는 강좌가 바구니에 있습니다</p>
        <p className="mt-1.5 text-xs">{names.join(", ")}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => onRemoveMissing(feedback.courseIds)}
          className="mt-2 h-auto border-orange-300 bg-transparent px-3 py-1 text-xs hover:bg-transparent hover:text-current focus-visible:border-orange-300 dark:border-orange-800 dark:focus-visible:border-orange-800 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
        >
          바구니에서 빼기
        </Button>
      </Notice>
    );
  }

  if (feedback.kind === "tooLarge") {
    return (
      <Notice>
        <p className="font-medium">한 번에 조합할 수 있는 양을 넘었습니다</p>
        <p className="mt-1.5 text-xs">{feedback.message}</p>
      </Notice>
    );
  }

  if (feedback.kind === "unschedulable") {
    return (
      <Notice>
        강의시간 정보가 불완전한 강좌가 있어 자동 조합을 할 수 없습니다:{" "}
        {feedback.courses.map((course) => `${course.name} ${course.classNumber}분반`).join(", ")}
      </Notice>
    );
  }

  /** 탐색 상한에 걸려 하나도 찾지 못한 경우. 시간표가 없다고 단정할 수 없으므로 제약을 빼라고 하지 않는다. */
  if (feedback.kind === "truncated") {
    return (
      <Notice>
        <p className="font-medium">경우의 수가 너무 많아 시간표를 찾다가 멈췄습니다</p>
        <p className="mt-1.5 text-xs">
          가능한 시간표가 있을 수 있습니다. 바구니나 분반을 줄여서 다시 조합해주세요.
        </p>
      </Notice>
    );
  }

  if (feedback.kind === "empty") {
    const lines = constraintLines(constraints);
    return (
      <Notice>
        <p className="font-medium">조건을 만족하는 시간표가 없습니다</p>
        {lines.length > 0 ? (
          <ul className="mt-1.5 list-inside list-disc text-xs">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        <p className="mt-1.5 text-xs">제약을 하나씩 빼보세요.</p>
      </Notice>
    );
  }

  return (
    <Notice>
      <p className="font-medium">
        {feedback.kind === "unavailable"
          ? "자동 조합에 실패했습니다. 잠시 후 다시 시도해주세요."
          : "조합 조건이 올바르지 않아 시간표를 만들지 못했습니다."}
      </p>
      <p className="mt-1.5 text-xs">{feedback.message}</p>
    </Notice>
  );
}

export default function BuildWorkspace({ semesterKey }: { semesterKey: SemesterKey | null }) {
  const {
    baskets,
    constraints,
    courses,
    colors,
    timetables,
    canPersist,
    saveTimetable,
    refreshCourses,
  } = useBasket();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [index, setIndex] = useState(0);
  const [boardCourseIds, setBoardCourseIds] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const { removeCourse } = useBasket();

  const basketCourses = baskets.flatMap((basket) =>
    basket.courseIds
      .map((courseId) => courses[courseId])
      .filter((course): course is Course => Boolean(course)),
  );
  const ready = basketCourses.length > 0 && semesterKey !== null;

  /**
   * 바구니나 제약이 바뀌면 지난 후보 목록은 지금 조건의 답이 아니다. 렌더 중에 지문을 비교해
   * 버린다. (`useEffect`로 지우면 낡은 후보가 한 프레임 남는다.) 보드는 지우지 않는다 —
   * 제약은 후보를 찾는 조건일 뿐이고, 보드는 사용자가 만들고 있는 시간표다.
   */
  const signature = inputSignature(baskets, constraints);
  const stale = outcome !== null && outcome.signature !== signature;
  const result = stale ? null : (outcome?.result ?? null);
  const feedback = stale ? null : (outcome?.feedback ?? null);
  const candidate = result?.timetables[index] ?? null;

  /**
   * 바구니에서 빠진 강좌는 스냅샷이 없으니 보드에도 있을 수 없다. 걸러 두기만 하면 다른 탭에서
   * 같은 강좌를 다시 담았을 때 보드에 되살아나므로, 죽은 id는 상태에서도 지운다.
   */
  const liveBoardCourseIds = boardCourseIds.filter((courseId) => Boolean(courses[courseId]));
  if (liveBoardCourseIds.length !== boardCourseIds.length) {
    setBoardCourseIds(liveBoardCourseIds);
  }

  const boardCourses = liveBoardCourseIds
    .map((courseId) => courses[courseId])
    .filter((course): course is Course => Boolean(course));
  const conflicted = conflictingCourseIds(boardCourses);

  /** 후보와 보드가 어긋나면 손으로 고쳤다는 뜻이다. 후보를 넘기면 그 편집이 덮인다고 미리 알린다. */
  const edited =
    candidate !== null &&
    (candidate.courses.length !== boardCourses.length ||
      candidate.courses.some((course) => !liveBoardCourseIds.includes(course.id)));

  /** 조합을 기다리는 동안 조건이나 보드가 바뀌었는지, 결과가 도착한 시점의 값과 비교하는 데 쓴다. */
  const latest = useRef({ signature, boardCourseIds });
  useEffect(() => {
    latest.current = { signature, boardCourseIds };
  }, [signature, boardCourseIds]);

  const showCandidate = (nextIndex: number, from: GenerateResult) => {
    const next = from.timetables[nextIndex];
    if (!next) return;
    setIndex(nextIndex);
    setBoardCourseIds(next.courses.map((course) => course.id));
  };

  /**
   * 한 과목은 분반 하나만 듣는다. 이미 올려 둔 분반이 있는 과목의 다른 분반을 넣으면 갈아끼운다.
   * 시간이 겹치지 않는 분반 둘을 함께 올려두면 충돌로도 잡히지 않아 학점만 두 배가 된다.
   */
  const togglePlace = (courseId: string) => {
    const target = courses[courseId];
    if (!target) return;

    setBoardCourseIds((current) => {
      if (current.includes(courseId)) {
        return current.filter((placed) => placed !== courseId);
      }
      const others = current.filter((placed) => courses[placed]?.courseCode !== target.courseCode);
      return [...others, courseId];
    });
  };

  const removeFromBoard = (courseId: string) => {
    setBoardCourseIds((current) => current.filter((placed) => placed !== courseId));
  };

  /** 백엔드 카탈로그에서 사라진 강좌를 담겨 있는 바구니에서 모두 뺀다. */
  const removeMissing = (courseIds: string[]) => {
    for (const basket of baskets) {
      for (const courseId of basket.courseIds) {
        if (courseIds.includes(courseId)) removeCourse(basket.id, courseId);
      }
    }
  };

  /** 백엔드 상한을 넘는 요청은 보내 봐야 400으로 돌아온다. 무엇을 줄여야 하는지 미리 알려준다. */
  const limitMessage = (): string | null => {
    if (baskets.length > generateLimits.baskets) {
      return `바구니는 ${generateLimits.baskets}개까지 조합할 수 있습니다. 지금 ${baskets.length}개이므로 ${baskets.length - generateLimits.baskets}개를 빼주세요.`;
    }
    const crowded = baskets.find(
      (basket) => basket.courseIds.length > generateLimits.sectionsPerBasket,
    );
    if (crowded) {
      return `바구니 하나에는 분반을 ${generateLimits.sectionsPerBasket}개까지 담을 수 있습니다. ‘${crowded.label}’ 바구니에 ${crowded.courseIds.length}개가 있습니다.`;
    }
    return null;
  };

  const generate = () => {
    const overLimit = limitMessage();
    if (overLimit !== null) {
      setOutcome({ signature, result: null, feedback: { kind: "tooLarge", message: overLimit } });
      return;
    }

    /** 백엔드가 400으로 거절할 강좌는 담는 시점에 이미 알 수 있다. 부르지 않고 먼저 막는다. */
    const unschedulable = unschedulableCourses(basketCourses);
    if (unschedulable.length > 0) {
      setOutcome({
        signature,
        result: null,
        feedback: { kind: "unschedulable", courses: unschedulable },
      });
      return;
    }

    setOutcome(null);

    startTransition(async () => {
      /**
       * 서버 액션 호출 자체가 실패하면(배포로 액션 ID가 바뀌었거나 네트워크가 끊긴 경우) 예외가 난다.
       * 잡지 않으면 에러 화면으로 넘어가 저장본이 손상된 것처럼 보이므로, 여기서 안내로 바꾼다.
       */
      let generated: GenerateOutcome;
      try {
        generated = await generateTimetables({
          baskets: baskets.map((basket) => ({
            label: basket.label,
            required: basket.required,
            courseIds: basket.courseIds,
          })),
          constraints,
          limit: candidateLimit,
        });
      } catch {
        setOutcome({
          signature,
          result: null,
          feedback: {
            kind: "unavailable",
            message: "새 버전이 배포되었을 수 있습니다. 페이지를 새로고침한 뒤 다시 조합해주세요.",
          },
        });
        return;
      }

      if (!generated.ok) {
        setOutcome({
          signature,
          result: null,
          feedback:
            generated.kind === "unschedulable"
              ? {
                  kind: "unschedulable",
                  courses: generated.courses
                    .map(({ id }) => courses[id])
                    .filter((course): course is Course => Boolean(course)),
                }
              : generated.kind === "missing"
                ? { kind: "missing", courseIds: generated.courseIds }
                : { kind: generated.kind, message: generated.message },
        });
        return;
      }

      if (generated.result.count === 0) {
        setOutcome({
          signature,
          result: null,
          feedback: { kind: generated.result.truncated ? "truncated" : "empty" },
        });
        return;
      }

      /** 보드, 확정, 내보내기는 스냅샷을 쓴다. 조합 결과와 어긋나지 않도록 최신 강좌로 바꿔 둔다. */
      refreshCourses(generated.result.timetables.flatMap((timetable) => timetable.courses));
      setOutcome({ signature, result: generated.result, feedback: null });
      setIndex(0);

      /** 기다리는 동안 조건이나 보드를 바꿨으면 사용자가 만든 보드를 후보로 덮지 않는다. */
      const untouched =
        latest.current.signature === signature && latest.current.boardCourseIds === boardCourseIds;
      if (untouched) showCandidate(0, generated.result);
    });
  };

  const blockedReason =
    boardCourses.length === 0
      ? "보드에 강좌를 넣어야 확정할 수 있습니다."
      : conflicted.size > 0
        ? "겹치는 강좌가 있어 확정할 수 없습니다. 겹치는 강좌를 빼주세요."
        : semesterKey === null
          ? "학기 정보를 확인할 수 없어 저장할 수 없습니다."
          : canPersist
            ? null
            : "이 브라우저에서는 시간표를 저장할 수 없습니다.";

  /** 이름을 비워 두면 붙일 기본 이름. 지웠다 다시 저장해도 겹치지 않게 빈 번호를 찾는다. */
  const defaultName = (): string => {
    const taken = new Set(timetables.map((timetable) => timetable.name));
    let number = 1;
    while (taken.has(`내 시간표 ${number}`)) number += 1;
    return `내 시간표 ${number}`;
  };

  const confirm = () => {
    if (blockedReason !== null) return;
    const trimmed = name.trim();
    const timetableName = trimmed.length > 0 ? trimmed : defaultName();
    if (!saveTimetable(timetableName, boardCourses)) {
      setSavedName(null);
      setSaveFailed(true);
      return;
    }
    setSaveFailed(false);
    setName("");
    setSavedName(timetableName);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[19rem_1fr]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        <BasketPanel onPlace={togglePlace} placedCourseIds={liveBoardCourseIds} />
        <ConstraintsPanel />
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={generate}
            disabled={!ready || pending}
            className="h-auto has-[>svg]:px-4 hover:bg-foreground/85 disabled:bg-gray-200 disabled:text-gray-500 disabled:opacity-100 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
          >
            {/* 버튼 문구가 이미 진행 중임을 알리므로 회전 아이콘은 보조 기술에 다시 읽히지 않게 한다. */}
            {pending ? <Spinner aria-hidden="true" /> : null}
            {pending ? "조합하는 중..." : "자동 조합"}
          </Button>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {basketCourses.length === 0
              ? "강좌 찾기에서 듣고 싶은 강좌를 바구니에 담아주세요."
              : `바구니 ${baskets.length}개 · 분반 ${basketCourses.length}개로 조합합니다. 바구니에서 직접 보드에 넣어 만들 수도 있습니다.`}
          </p>
        </div>

        {stale ? (
          <Notice>조건이 바뀌었습니다. 보드는 그대로 두었으니 필요하면 다시 조합해주세요.</Notice>
        ) : null}

        {feedback ? (
          <FeedbackNotice
            feedback={feedback}
            constraints={constraints}
            courses={courses}
            onRemoveMissing={removeMissing}
          />
        ) : null}

        {result ? (
          <>
            <CandidateNav
              index={index}
              total={result.timetables.length}
              truncated={result.truncated}
              onPrev={() => showCandidate(Math.max(0, index - 1), result)}
              onNext={() =>
                showCandidate(Math.min(result.timetables.length - 1, index + 1), result)
              }
            />
            {edited ? (
              <Notice>
                손으로 고친 시간표입니다. 후보를 넘기면 이 내용이 그 후보로 바뀝니다.
              </Notice>
            ) : null}
          </>
        ) : null}

        <TimetableBoard courses={boardCourses} colors={colors} onRemove={removeFromBoard} />

        <ExportButtons
          courses={boardCourses}
          name={name.trim() || defaultName()}
          colors={colors}
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={defaultName()}
              aria-label="시간표 이름"
              className="h-auto w-48 bg-background px-2.5 py-1.5 text-sm transition-none placeholder:text-current/50 selection:bg-[color:revert] selection:text-[color:revert] focus-visible:border-input focus-visible:ring-0 focus-visible:[outline-style:auto]"
            />
            <Button
              type="button"
              onClick={confirm}
              disabled={blockedReason !== null}
              className="h-auto hover:bg-foreground/85 disabled:bg-gray-200 disabled:text-gray-500 disabled:opacity-100 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]"
            >
              이 시간표로 확정
            </Button>
          </div>

          {blockedReason !== null ? (
            <p className="text-xs text-gray-500 dark:text-gray-400">{blockedReason}</p>
          ) : null}

          {saveFailed ? (
            <p role="alert" className="text-xs text-orange-800 dark:text-orange-200">
              시간표를 저장하지 못했습니다. 페이지를 새로고침한 뒤 다시 확정해주세요.
            </p>
          ) : null}

          {savedName !== null ? (
            <p role="status" className="text-xs text-gray-500 dark:text-gray-400">
              &lsquo;{savedName}&rsquo;(으)로 저장했습니다.{" "}
              <Link href="/my" className="text-foreground font-medium underline">
                내 시간표에서 확인
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

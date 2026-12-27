"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type {
  SavedTimetable,
  SweepReport,
  TimetableShelf,
  Workspace,
} from "@/lib/contracts/timetable-shelf";
import { isNewerSemester } from "@/lib/timetable/semester";
import { assignSubjectColors, type SubjectColors } from "@/lib/timetable/subject-colors";
import {
  emptyConstraints,
  type Basket,
  type Constraints,
  type Course,
  type SemesterKey,
} from "@/lib/timetable/types";
import { createId } from "@/lib/utils/id";

interface BasketSnapshot {
  baskets: Basket[];
  constraints: Constraints;
  courses: Record<string, Course>;
  /** 바구니에 담긴 과목의 색. 후보를 넘기거나 다른 과목을 빼도 바뀌지 않는다. */
  colors: SubjectColors;
  /** 확정해 둔 시간표들. 바구니와 같은 저장소에 있으므로 같은 스토어가 들고 있는다. */
  timetables: SavedTimetable[];
  /** 지난 학기 저장본을 무엇까지 정리했는지. 왜 비었는지 사용자에게 알려주는 데 쓴다. */
  swept: SweepReport;
  /** 바구니가 실제로 저장되고 있는지. 사파리 프라이빗 모드나 학기를 모를 때는 false. */
  canPersist: boolean;
}

interface BasketValue extends BasketSnapshot {
  addCourse(course: Course): void;
  removeCourse(basketId: string, courseId: string): void;
  removeBasket(id: string): void;
  toggleRequired(id: string): void;
  /** 조합 결과에 실린 최신 강좌로 담아 둔 스냅샷을 바꾼다. */
  refreshCourses(latest: Course[]): void;
  /**
   * 갱신 함수를 받는다. 렌더 시점의 제약을 바깥에서 읽어 통째로 덮으면, 다시 렌더되기 전에
   * 두 번 조작했을 때 나중 호출이 앞선 변경을 모르는 값으로 덮어써 버린다.
   */
  setConstraints(update: (previous: Constraints) => Constraints): void;
  /** 실제로 저장했을 때만 true를 돌려준다. 화면은 이 값을 보고 완료 문구를 띄운다. */
  saveTimetable(name: string, courses: Course[]): boolean;
  removeTimetable(id: string): void;
  /**
   * 페이지가 직접 확인한 학기 키를 넘긴다. 루트 레이아웃이 넘긴 키는 정적 페이지에서 빌드 시점 값(null)으로
   * 굳고 클라이언트 이동 때 다시 계산되지 않으므로, 학기를 아는 페이지가 스토어에 알려야 한다.
   */
  adoptSemesterKey(semesterKey: SemesterKey): void;
}

const noSweep: SweepReport = { workspace: false, timetables: false };

const emptySnapshot: BasketSnapshot = {
  baskets: [],
  constraints: emptyConstraints,
  courses: {},
  colors: {},
  timetables: [],
  swept: noSweep,
  canPersist: true,
};

function workspaceOf(workspace: Workspace | null): Pick<
  BasketSnapshot,
  "baskets" | "constraints" | "courses" | "colors"
> {
  if (!workspace) return { baskets: [], constraints: emptyConstraints, courses: {}, colors: {} };
  return {
    baskets: workspace.baskets,
    constraints: workspace.constraints,
    courses: workspace.courses,
    colors: workspace.colors,
  };
}

function basketCourseCode(basket: Basket, courses: Record<string, Course>): string | null {
  for (const courseId of basket.courseIds) {
    const course = courses[courseId];
    if (course) return course.courseCode;
  }
  return null;
}

/** 어느 바구니에서도 참조하지 않는 강좌 스냅샷은 들고 있을 이유가 없다. */
function pruneCourses(baskets: Basket[], courses: Record<string, Course>): Record<string, Course> {
  const used = new Set(baskets.flatMap((basket) => basket.courseIds));
  return Object.fromEntries(Object.entries(courses).filter(([courseId]) => used.has(courseId)));
}

/**
 * localStorage를 감싼 외부 저장소. SSR과 클라이언트 첫 렌더는 빈 스냅샷으로 맞추고,
 * 구독이 시작된 뒤에야 실제 저장본을 읽어 hydration 불일치를 피한다.
 */
class BasketStore {
  private snapshot = emptySnapshot;
  private hydrated = false;
  private unwatch: (() => void) | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly shelf: TimetableShelf,
    private readonly semesterKey: SemesterKey | null,
    /** 저장본이 이 스토어보다 나중 학기일 때 알린다. 새 학기 전에 열어 둔 탭에서 일어난다. */
    private readonly onNewerSemester: (semesterKey: SemesterKey) => void,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    if (!this.hydrated) this.hydrate();
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.watch();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stopWatching();
    };
  };

  getSnapshot = (): BasketSnapshot => this.snapshot;

  getServerSnapshot = (): BasketSnapshot => emptySnapshot;

  addCourse = (course: Course): void => {
    const { baskets, courses } = this.snapshot;
    const merged = { ...courses, [course.id]: course };
    const colors = assignSubjectColors(Object.values(merged), this.snapshot.colors);
    const sameSubject = baskets.find(
      (basket) => basketCourseCode(basket, courses) === course.courseCode,
    );

    if (!sameSubject) {
      const basket: Basket = {
        id: createId(),
        label: course.name,
        required: true,
        courseIds: [course.id],
      };
      this.commit({ baskets: [...baskets, basket], courses: merged, colors });
      return;
    }

    if (sameSubject.courseIds.includes(course.id)) {
      this.commit({ courses: merged });
      return;
    }

    this.commit({
      baskets: baskets.map((basket) =>
        basket.id === sameSubject.id
          ? { ...basket, courseIds: [...basket.courseIds, course.id] }
          : basket,
      ),
      courses: merged,
    });
  };

  removeCourse = (basketId: string, courseId: string): void => {
    const baskets = this.snapshot.baskets
      .map((basket) =>
        basket.id === basketId
          ? { ...basket, courseIds: basket.courseIds.filter((id) => id !== courseId) }
          : basket,
      )
      .filter((basket) => basket.courseIds.length > 0);
    this.commitBaskets(baskets);
  };

  removeBasket = (id: string): void => {
    const baskets = this.snapshot.baskets.filter((basket) => basket.id !== id);
    this.commitBaskets(baskets);
  };

  toggleRequired = (id: string): void => {
    this.commit({
      baskets: this.snapshot.baskets.map((basket) =>
        basket.id === id ? { ...basket, required: !basket.required } : basket,
      ),
    });
  };

  /**
   * 백엔드는 배포 때마다 강좌를 다시 수집하므로 담을 때 찍어 둔 시간이나 강의실이 바뀔 수 있다.
   * 담아 둔 강좌만 바꾸고, 내용이 같으면 저장하지 않는다.
   */
  refreshCourses = (latest: Course[]): void => {
    const { courses } = this.snapshot;
    const changed = latest.filter(
      (course) =>
        course.id in courses && JSON.stringify(courses[course.id]) !== JSON.stringify(course),
    );
    if (changed.length === 0) return;
    const refreshed = {
      ...courses,
      ...Object.fromEntries(changed.map((course) => [course.id, course])),
    };
    const colors = assignSubjectColors(Object.values(refreshed), this.snapshot.colors);
    this.commit({ courses: refreshed, colors });
  };

  /** 항상 최신 스냅샷을 기준으로 계산한다. 연타해도 앞선 변경이 사라지지 않는다. */
  setConstraints = (update: (previous: Constraints) => Constraints): void => {
    this.commit({ constraints: update(this.snapshot.constraints) });
  };

  /**
   * 확정한 시간표는 바구니와 달리 스냅샷을 통째로 들고 저장한다. 나중에 백엔드에 닿지 못해도
   * 열어볼 수 있어야 하기 때문이다. 학기를 모르면 만료를 판정할 수 없으므로 저장하지 않는다.
   */
  saveTimetable = (name: string, courses: Course[]): boolean => {
    if (this.semesterKey === null) return false;
    const saved = this.shelf.saveTimetable({
      id: createId(),
      name,
      savedAt: new Date().toISOString(),
      semesterKey: this.semesterKey,
      courses,
      colors: assignSubjectColors(courses, this.snapshot.colors),
    });
    this.commit({ timetables: this.shelf.listTimetables() });
    return saved;
  };

  removeTimetable = (id: string): void => {
    this.shelf.removeTimetable(id);
    this.commit({ timetables: this.shelf.listTimetables() });
  };

  /** 다른 탭이 저장한 내용을 이 탭 상태로 가져온다. 오래된 상태로 덮어써 잃는 것을 막는다. */
  private reload = (): void => {
    const workspace = this.shelf.loadWorkspace();
    if (this.yieldToNewer(workspace)) return;
    /** 새 학기 전에 열어 둔 탭이 저장한 지난 학기 바구니는 이 탭으로 가져오지 않는다. */
    const outdated =
      workspace !== null &&
      this.semesterKey !== null &&
      isNewerSemester(this.semesterKey, workspace.semesterKey);
    this.snapshot = {
      ...this.snapshot,
      ...(outdated ? {} : workspaceOf(workspace)),
      timetables: this.shelf.listTimetables(),
    };
    this.emit();
  };

  /**
   * 저장본이 나중 학기면 이 스토어는 낡았다. 지난 학기 키로 정리하거나 저장하면 새 학기 바구니를
   * 잃으므로, 아무것도 쓰지 않고 새 학기 스토어로 바꾸게 한다.
   */
  private yieldToNewer(workspace: Workspace | null): boolean {
    if (workspace === null || this.semesterKey === null) return false;
    if (!isNewerSemester(workspace.semesterKey, this.semesterKey)) return false;
    this.onNewerSemester(workspace.semesterKey);
    return true;
  }

  private watch(): void {
    if (this.unwatch) return;
    this.unwatch = this.shelf.watchExternalChange(this.reload);
  }

  private stopWatching(): void {
    this.unwatch?.();
    this.unwatch = null;
  }

  /** 만료 정리를 먼저 끝내야 지워진 저장본을 다시 읽어들이지 않는다. */
  private hydrate(): void {
    this.hydrated = true;
    if (this.yieldToNewer(this.shelf.loadWorkspace())) return;
    const swept = this.sweep();
    this.snapshot = {
      ...workspaceOf(this.shelf.loadWorkspace()),
      timetables: this.shelf.listTimetables(),
      swept,
      canPersist: this.shelf.canPersist(),
    };
  }

  /** 학기를 모르면(백엔드 다운) 만료를 판정할 수 없으므로 아무것도 지우지 않는다. */
  private sweep(): SweepReport {
    if (this.semesterKey === null) return noSweep;
    return this.shelf.sweepStaleReport(this.semesterKey);
  }

  /** 바구니에서 빠진 강좌의 스냅샷과 색도 함께 지운다. */
  private commitBaskets(baskets: Basket[]): void {
    const courses = pruneCourses(baskets, this.snapshot.courses);
    const colors = assignSubjectColors(Object.values(courses), this.snapshot.colors);
    this.commit({ baskets, courses, colors });
  }

  /** 저장하지 못했으면 canPersist를 내려 화면이 저장되지 않는다고 알리게 한다. */
  private commit(change: Partial<BasketSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    const canPersist = this.persist();
    if (canPersist !== this.snapshot.canPersist) {
      this.snapshot = { ...this.snapshot, canPersist };
    }
    this.emit();
  }

  /** 학기를 모르는 채 저장하면 나중에 만료를 판정할 수 없다. 저장했는지를 돌려준다. */
  private persist(): boolean {
    if (this.semesterKey === null) return false;
    const { baskets, constraints, courses, colors } = this.snapshot;
    return this.shelf.saveWorkspace({
      semesterKey: this.semesterKey,
      baskets,
      constraints,
      courses,
      colors,
    });
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}

const BasketContext = createContext<BasketValue | null>(null);

export default function BasketProvider({
  shelf,
  semesterKey,
  children,
}: {
  shelf: TimetableShelf;
  semesterKey: SemesterKey | null;
  children: ReactNode;
}) {
  const [adoptedKey, setAdoptedKey] = useState<SemesterKey | null>(null);
  /** 학기 키가 바뀌면 스토어를 새로 만든다. 새 스토어가 저장본을 다시 읽고 지난 학기 정리도 한다. */
  const currentKey = adoptedKey ?? semesterKey;
  const store = useMemo(() => new BasketStore(shelf, currentKey, setAdoptedKey), [shelf, currentKey]);
  /** 이동할 때 캐시된 화면이 지난 학기 키를 넘기더라도 이미 확인한 새 학기를 유지한다. */
  const adoptSemesterKey = useCallback((key: SemesterKey) => {
    setAdoptedKey((previous) =>
      previous !== null && isNewerSemester(previous, key) ? previous : key,
    );
  }, []);
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );

  const value = useMemo<BasketValue>(
    () => ({
      ...snapshot,
      addCourse: store.addCourse,
      removeCourse: store.removeCourse,
      removeBasket: store.removeBasket,
      toggleRequired: store.toggleRequired,
      refreshCourses: store.refreshCourses,
      setConstraints: store.setConstraints,
      saveTimetable: store.saveTimetable,
      removeTimetable: store.removeTimetable,
      adoptSemesterKey,
    }),
    [snapshot, store, adoptSemesterKey],
  );

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): BasketValue {
  const value = useContext(BasketContext);
  if (!value) throw new Error("useBasket은 BasketProvider 안에서만 쓸 수 있습니다.");
  return value;
}

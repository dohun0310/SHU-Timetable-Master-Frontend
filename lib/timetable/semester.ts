import type { Semester, SemesterInfo, SemesterKey } from "./types";

export function semesterKeyOf(info: SemesterInfo): SemesterKey {
  return `${info.academicYear}-${info.semester}`;
}

/** 저장본의 학기가 현재 학기와 다르면 만료다. 카탈로그 내용 변경만으로는 만료시키지 않는다. */
export function isStale(savedKey: SemesterKey, currentKey: SemesterKey): boolean {
  return savedKey !== currentKey;
}

/** 한 학년도 안에서 학기가 오는 순서. */
const semesterOrder: readonly Semester[] = ["FIRST", "SUMMER", "SECOND", "WINTER"];

function semesterRank(key: SemesterKey): number | null {
  const [year, semester] = key.split("-");
  const order = semesterOrder.indexOf(semester as Semester);
  if (!/^\d{4}$/.test(year) || order === -1) return null;
  return Number(year) * semesterOrder.length + order;
}

/** `key`가 `base`보다 나중 학기인지. 읽을 수 없는 키가 섞이면 판정하지 않는다. */
export function isNewerSemester(key: SemesterKey, base: SemesterKey): boolean {
  const keyRank = semesterRank(key);
  const baseRank = semesterRank(base);
  return keyRank !== null && baseRank !== null && keyRank > baseRank;
}

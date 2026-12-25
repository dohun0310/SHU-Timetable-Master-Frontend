import type { Course } from "./types";

export interface SubjectColor {
  background: string;
  text: string;
  darkBackground: string;
  darkText: string;
}

/** 과목코드별 색 번호. 분반을 바꿔도 같은 과목이면 같은 색이다. */
export type SubjectColors = Record<string, number>;

/**
 * 앞에서부터 배정하므로 서로 비슷해 보이는 색(파랑과 청록, 초록과 연두)은 뒤에 둔다.
 * 빨강은 겹친 강좌를 표시하는 색이라 쓰지 않는다.
 */
const palette: readonly SubjectColor[] = [
  { background: "#dbeafe", text: "#1e3a8a", darkBackground: "#3b4e6a", darkText: "#e1ecfc" }, // 파랑
  { background: "#fef3c7", text: "#713f12", darkBackground: "#5a4b2b", darkText: "#f3ead9" }, // 노랑
  { background: "#dcfce7", text: "#14532d", darkBackground: "#355641", darkText: "#dff0e4" }, // 초록
  { background: "#ede9fe", text: "#4c1d95", darkBackground: "#514765", darkText: "#ede8fa" }, // 보라
  { background: "#fce7f3", text: "#831843", darkBackground: "#634151", darkText: "#f9e5ed" }, // 분홍
  { background: "#e5e7eb", text: "#1f2937", darkBackground: "#4b4d50", darkText: "#ebecee" }, // 회색
  { background: "#cffafe", text: "#164e63", darkBackground: "#26555b", darkText: "#d9f0f3" }, // 청록
  { background: "#ecfccb", text: "#365314", darkBackground: "#485231", darkText: "#e8eedc" }, // 연두
];

/**
 * 이미 정해진 색은 그대로 두고, 색이 없는 과목에만 비어 있는 가장 앞 번호를 준다.
 * 순서대로 다시 매기면 과목을 하나 뺄 때마다 나머지 과목의 색이 바뀐다.
 */
export function assignSubjectColors(
  courses: Course[],
  assigned: SubjectColors = {},
): SubjectColors {
  const codes = [...new Set(courses.map((course) => course.courseCode))];
  const colors: SubjectColors = {};

  for (const code of codes) {
    if (assigned[code] !== undefined) colors[code] = assigned[code];
  }

  const used = new Set(Object.values(colors));
  for (const code of codes) {
    if (colors[code] !== undefined) continue;
    let next = 0;
    while (used.has(next)) next += 1;
    colors[code] = next;
    used.add(next);
  }

  return colors;
}

/** 과목이 색 개수보다 많으면 앞의 색부터 다시 쓴다. */
export function subjectColor(course: Course, colors: SubjectColors): SubjectColor {
  return palette[(colors[course.courseCode] ?? 0) % palette.length];
}

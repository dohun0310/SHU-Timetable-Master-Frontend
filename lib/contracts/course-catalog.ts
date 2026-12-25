import type { Course, CourseCategory, SemesterInfo, Weekday } from "../timetable/types";

export type CourseSort = "name" | "credits";

export interface CourseQuery {
  q?: string;
  categories?: CourseCategory[];
  departments?: string[];
  majors?: string[];
  areas?: string[];
  professors?: string[];
  days?: Weekday[];
  startAfter?: string;
  endBefore?: string;
  minCredits?: number;
  maxCredits?: number;
  remote?: boolean;
  page?: number;
  size?: number;
  sort?: CourseSort;
}

export interface CoursePage {
  page: number;
  size: number;
  total: number;
  totalPages: number;
  courses: Course[];
}

export interface CatalogFilter {
  id: string;
  label: string;
  count: number;
}

/** 이수구분 안의 분야를 나타낸다. 핵심교양은 영역이고 마이크로디그리는 과정이다. */
export interface AreaFilter extends CatalogFilter {
  category: CourseCategory;
}

export interface CatalogFilters {
  categories: CatalogFilter[];
  departments: CatalogFilter[];
  majors: CatalogFilter[];
  professors: CatalogFilter[];
  days: CatalogFilter[];
  areas: AreaFilter[];
}

export interface CatalogMeta {
  semester: SemesterInfo;
  courseCount: number;
  filters: CatalogFilters;
}

export interface CourseCatalog {
  search(query: CourseQuery): Promise<CoursePage>;
  findById(id: string): Promise<Course | null>;
  meta(): Promise<CatalogMeta>;
}

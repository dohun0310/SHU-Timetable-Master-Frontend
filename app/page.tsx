import { Alert } from "@dohun0310/components/alert";
import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";
import Link from "next/link";
import { Suspense } from "react";

import CourseList, { CourseListSkeleton } from "@/components/CourseList";
import Pagination from "@/components/Pagination";
import SearchFilters from "@/components/SearchFilters";
import SemesterSync from "@/components/SemesterSync";
import { createCourseCatalog } from "@/lib/catalog";
import type {
  CatalogFilters,
  CourseCatalog,
  CoursePage,
  CourseQuery,
} from "@/lib/contracts/course-catalog";
import { CatalogUnavailableError, InvalidQueryError } from "@/lib/contracts/errors";
import { dropInvalidFields, invalidFieldLabel, parseCourseQuery } from "@/lib/search-params";
import { semesterKeyOf } from "@/lib/timetable/semester";
import type { SemesterKey } from "@/lib/timetable/types";

function CatalogUnavailable() {
  return (
    <Card className="block bg-foreground/5 p-10 text-center">
      <h2 className="text-base font-semibold">강좌 정보를 불러오지 못했습니다</h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        잠시 후 다시 시도해주세요. 저장한 시간표는 지금도 확인할 수 있습니다.
      </p>
      <Button asChild className="mt-4 h-auto hover:bg-foreground/85 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]">
        <Link href="/my">내 시간표 보기</Link>
      </Button>
    </Card>
  );
}

interface SearchOutcome {
  page: CoursePage | null;
  droppedFields: string[];
}

/** 백엔드가 거절한 조건만 빼고 다시 검색한다. 화면 전체를 에러로 덮지 않는다. */
async function searchDroppingInvalidFields(
  catalog: CourseCatalog,
  query: CourseQuery,
): Promise<SearchOutcome> {
  const droppedFields: string[] = [];

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const valid = dropInvalidFields(query, droppedFields);
      const page = await catalog.search(valid);
      /** 강좌가 줄어 없어진 페이지의 링크는 빈 목록 대신 마지막 페이지를 보여준다. */
      if (page.totalPages > 0 && page.page > page.totalPages) {
        return { page: await catalog.search({ ...valid, page: page.totalPages }), droppedFields };
      }
      return { page, droppedFields };
    } catch (error) {
      if (!(error instanceof InvalidQueryError)) throw error;
      const next = error.issues.map((issue) => issue.field).filter((field) => field.length > 0);
      if (next.length === 0) break;
      droppedFields.push(...next);
    }
  }

  return { page: null, droppedFields };
}

async function SearchResults({
  catalog,
  query,
  unreadableFields,
}: {
  catalog: CourseCatalog;
  query: CourseQuery;
  unreadableFields: string[];
}) {
  let page: CoursePage | null;
  let droppedFields: string[];
  try {
    ({ page, droppedFields } = await searchDroppingInvalidFields(catalog, query));
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return <CatalogUnavailable />;
    throw error;
  }

  const droppedLabels = Array.from(
    new Set([...unreadableFields, ...droppedFields].map(invalidFieldLabel)),
  );

  if (!page) {
    return (
      <Alert
        variant="warning"
        role={undefined}
        className="static block rounded-lg px-3 py-2 text-sm"
      >
        검색 조건이 올바르지 않아 결과를 불러오지 못했습니다. 조건을 초기화하고 다시 검색해주세요.
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {droppedLabels.length > 0 ? (
        <Alert
          variant="warning"
          role={undefined}
          className="static block rounded-lg px-3 py-2 text-sm"
        >
          다음 조건은 사용할 수 없어 제외했습니다: {droppedLabels.join(", ")}
        </Alert>
      ) : null}
      <CourseList page={page} />
      <Pagination page={page.page} totalPages={page.totalPages} />
    </div>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { query, unreadableFields } = parseCourseQuery(params);
  const catalog = createCourseCatalog();

  let filters: CatalogFilters | null = null;
  let semesterKey: SemesterKey | null = null;
  try {
    const meta = await catalog.meta();
    filters = meta.filters;
    semesterKey = semesterKeyOf(meta.semester);
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
  }

  if (!filters || !semesterKey) return <CatalogUnavailable />;

  return (
    <div className="flex flex-col gap-4">
      <SemesterSync semesterKey={semesterKey} />
      <SearchFilters filters={filters} />
      <Suspense key={JSON.stringify(query)} fallback={<CourseListSkeleton />}>
        <SearchResults catalog={catalog} query={query} unreadableFields={unreadableFields} />
      </Suspense>
    </div>
  );
}

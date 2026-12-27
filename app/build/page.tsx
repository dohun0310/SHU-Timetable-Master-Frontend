import { Alert } from "@dohun0310/components/alert";
import type { Metadata } from "next";

import BuildWorkspace from "@/components/BuildWorkspace";
import SemesterSync from "@/components/SemesterSync";
import { createCourseCatalog } from "@/lib/catalog";
import { CatalogUnavailableError } from "@/lib/contracts/errors";
import { semesterKeyOf } from "@/lib/timetable/semester";
import type { SemesterKey } from "@/lib/timetable/types";

/**
 * 학기 정보는 요청 시점의 백엔드 상태에 달려 있다.
 * 정적 프리렌더링하면 백엔드가 없는 빌드 시점의 결과가 그대로 굳어버린다.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "시간표 만들기" };

/** 학기를 모르면 자동 조합을 걸 수 없다. 그래도 화면은 떠야 하므로 null로 넘긴다. */
async function loadSemesterKey(): Promise<SemesterKey | null> {
  try {
    return semesterKeyOf((await createCourseCatalog().meta()).semester);
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return null;
    throw error;
  }
}

export default async function BuildPage() {
  const semesterKey = await loadSemesterKey();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">시간표 만들기</h1>

      {semesterKey !== null ? <SemesterSync semesterKey={semesterKey} /> : null}

      {semesterKey === null ? (
        <Alert
          variant="warning"
          role={undefined}
          className="static block rounded-lg px-3 py-2 text-sm"
        >
          백엔드에 연결할 수 없어 자동 조합을 사용할 수 없습니다. 저장된 시간표는 내 시간표에서 볼
          수 있습니다.
        </Alert>
      ) : null}

      <BuildWorkspace semesterKey={semesterKey} />
    </div>
  );
}

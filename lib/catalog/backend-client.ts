import "server-only";

import {
  CatalogUnavailableError,
  InvalidQueryError,
  MissingCoursesError,
  UnschedulableCoursesError,
  type FieldIssue,
} from "../contracts/errors";

/** 백엔드가 연결만 받고 응답하지 않으면 화면이 끝없이 기다리므로 시간을 제한한다. 단위는 밀리초다. */
const getTimeout = 5_000;
/** 조합은 탐색에 시간이 걸릴 수 있어 조회보다 오래 기다린다. */
const postTimeout = 15_000;

interface BackendError {
  error?: { message?: string; details?: unknown };
}

/** 존재하지 않는 리소스(404). `CatalogUnavailableError`와 달리 장애가 아니라 "없음"을 뜻한다. */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

function baseUrl(): string {
  const url = process.env.API_BASE_URL;
  if (!url) throw new CatalogUnavailableError("API_BASE_URL이 설정되지 않았습니다.");
  return url.replace(/\/$/, "");
}

function isFieldIssues(details: unknown): details is FieldIssue[] {
  return (
    Array.isArray(details) &&
    details.every(
      (item) =>
        typeof item === "object" && item !== null && "field" in item && "message" in item,
    )
  );
}

function isCourseRefs(details: unknown): details is Array<{ id: string; name: string }> {
  return (
    Array.isArray(details) &&
    details.every(
      (item) => typeof item === "object" && item !== null && "id" in item && "name" in item,
    )
  );
}

/** 찾을 수 없는 강좌는 카탈로그에 없으므로 이름 없이 id만 온다. 이름이 있으면 시간을 모르는 강좌다. */
function isMissingCourseRefs(details: unknown): details is Array<{ id: string }> {
  return (
    Array.isArray(details) &&
    details.length > 0 &&
    details.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "string" &&
        !("name" in item),
    )
  );
}

/** 백엔드의 에러 응답을 도메인 에러로 바꾼다. 백엔드 스키마는 이 폴더 밖으로 새어나가지 않는다. */
async function toDomainError(response: Response): Promise<Error> {
  let body: BackendError = {};
  try {
    body = (await response.json()) as BackendError;
  } catch {
    return new CatalogUnavailableError("백엔드 응답을 읽을 수 없습니다.");
  }

  const message = body.error?.message ?? "요청을 처리하지 못했습니다.";
  const details = body.error?.details;

  if (response.status === 404) {
    return new NotFoundError(message);
  }
  if (response.status === 400 && isCourseRefs(details)) {
    return new UnschedulableCoursesError(message, details);
  }
  if (response.status === 400 && isMissingCourseRefs(details)) {
    return new MissingCoursesError(message, details.map(({ id }) => id));
  }
  if (response.status === 400) {
    return new InvalidQueryError(message, isFieldIssues(details) ? details : []);
  }
  return new CatalogUnavailableError(message);
}

/** 응답 본문까지 읽는다. 본문이 끊기거나 JSON이 아니어도 백엔드 장애로 다룬다. */
async function readBody<T>(response: Response): Promise<T> {
  if (!response.ok) throw await toDomainError(response);
  try {
    return (await response.json()) as T;
  } catch {
    throw new CatalogUnavailableError("백엔드 응답을 읽을 수 없습니다.");
  }
}

export async function backendGet<T>(path: string, revalidate: number): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(getTimeout),
    });
  } catch {
    throw new CatalogUnavailableError("백엔드에 연결하지 못했습니다.");
  }

  return readBody<T>(response);
}

export async function backendPost<T>(path: string, payload: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(postTimeout),
    });
  } catch {
    throw new CatalogUnavailableError("백엔드에 연결하지 못했습니다.");
  }

  return readBody<T>(response);
}

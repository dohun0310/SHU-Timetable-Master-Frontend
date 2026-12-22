import type { Constraints, Timetable } from "../timetable/types";

export interface BasketRequest {
  label: string;
  required: boolean;
  courseIds: string[];
}

/**
 * 백엔드 조합 요청 스키마의 상한(바구니 수, 바구니 하나의 분반 수). 넘으면 백엔드가 400으로 거절하므로
 * 보내기 전에 막는다. 백엔드의 timetable-request-schema.ts 값과 같아야 한다.
 */
export const generateLimits = { baskets: 20, sectionsPerBasket: 100 } as const;

export interface GenerateRequest {
  baskets: BasketRequest[];
  constraints: Constraints;
  limit?: number;
}

export interface GenerateResult {
  count: number;
  truncated: boolean;
  timetables: Timetable[];
}

export interface TimetableMaker {
  generate(request: GenerateRequest): Promise<GenerateResult>;
}

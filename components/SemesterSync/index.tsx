"use client";

import { useEffect } from "react";

import { useBasket } from "@/components/BasketProvider";
import type { SemesterKey } from "@/lib/timetable/types";

/** 서버에서 학기를 확인한 페이지가 그 값을 바구니 스토어에 넘긴다. 화면에는 아무것도 그리지 않는다. */
export default function SemesterSync({ semesterKey }: { semesterKey: SemesterKey }) {
  const { adoptSemesterKey } = useBasket();

  useEffect(() => {
    adoptSemesterKey(semesterKey);
  }, [adoptSemesterKey, semesterKey]);

  return null;
}

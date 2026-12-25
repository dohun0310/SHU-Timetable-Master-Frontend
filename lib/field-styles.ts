/** 검색 조건과 조합 조건의 입력 칸, 라벨, 칩이 함께 쓰는 모양. */
export const fieldClass =
  "h-auto appearance-none bg-background px-2.5 py-1.5 text-sm transition-none placeholder:text-gray-400 selection:bg-[color:revert] selection:text-[color:revert] focus:border-gray-500 focus-visible:border-gray-500 focus-visible:ring-0";

export const labelClass = "mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400";

/** 칩은 hover 때 색이 바뀌지 않고, 누르면 전경색으로 채워진다. */
export function chipClass(pressed: boolean): string {
  const base =
    "h-auto min-w-0 text-xs font-normal whitespace-normal transition-none hover:bg-transparent focus-visible:border-input focus-visible:ring-2 focus-visible:ring-gray-500";
  return pressed
    ? base
    : `${base} text-gray-700 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300`;
}

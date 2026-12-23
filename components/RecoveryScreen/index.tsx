"use client";

import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";

/** 저장본이 깨져 렌더가 터진 경우에도 사용자가 DevTools 없이 빠져나올 수 있어야 한다. */
export default function RecoveryScreen({
  onRetry,
  onClear,
}: {
  onRetry: () => void;
  onClear: () => void;
}) {
  /** 메모리에 남은 깨진 스냅샷까지 확실히 버리려면 지운 뒤 새로 불러와야 한다. */
  const clearAndRestart = () => {
    onClear();
    window.location.reload();
  };

  return (
    <Card className="block bg-foreground/5 p-10 text-center">
      <h2 className="text-base font-semibold">화면을 표시하지 못했습니다</h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        저장된 바구니가 손상되었을 수 있습니다. 아래 버튼을 누르면 바구니를 비우고 처음부터 다시
        시작합니다. 확정한 시간표는 지우지 않습니다.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={clearAndRestart} className="h-auto hover:bg-foreground/85 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]">
          바구니 비우고 새로 시작
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="h-auto bg-transparent text-gray-500 hover:bg-transparent hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-400 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto] focus-visible:border-input"
        >
          다시 시도
        </Button>
      </div>
    </Card>
  );
}

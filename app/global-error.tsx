"use client";

import RecoveryScreen from "@/components/RecoveryScreen";
import { clearWorkspaceData } from "@/lib/storage/local-timetable-shelf";
import "./globals.css";

/** 레이아웃까지 터진 경우의 마지막 그물. 여기서도 바구니를 비우고 나갈 수 있어야 한다. */
export default function GlobalErrorBoundary({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko" className="h-full">
      <body className="bg-background flex min-h-full items-center justify-center p-6">
        <div className="w-full max-w-md">
          <RecoveryScreen onRetry={retry} onClear={clearWorkspaceData} />
        </div>
      </body>
    </html>
  );
}

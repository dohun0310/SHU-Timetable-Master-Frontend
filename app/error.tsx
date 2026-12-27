"use client";

import RecoveryScreen from "@/components/RecoveryScreen";
import { clearWorkspaceData } from "@/lib/storage/local-timetable-shelf";

export default function ErrorBoundary({ retry }: { error: unknown; retry: () => void }) {
  return <RecoveryScreen onRetry={retry} onClear={clearWorkspaceData} />;
}

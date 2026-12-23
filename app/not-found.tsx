import { Button } from "@dohun0310/components/button";
import { Card } from "@dohun0310/components/card";
import Link from "next/link";

export default function NotFound() {
  return (
    <Card className="block bg-foreground/5 p-10 text-center">
      <h2 className="text-base font-semibold">경로를 찾지 못했습니다</h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        요청하신 경로를 찾을 수 없습니다. 주소를 확인하거나, 저장된 바구니를 비우고 처음부터 다시 시작해 보세요.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button asChild className="h-auto hover:bg-foreground/85 transition-none focus-visible:ring-0 focus-visible:[outline-style:auto]">
          <Link href="/">홈으로 돌아가기</Link>
        </Button>
      </div>
    </Card>
  );
}

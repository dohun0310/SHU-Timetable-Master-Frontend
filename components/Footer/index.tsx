import { Button } from "@dohun0310/components/button";
import { Icon } from "@dohun0310/components/icon";
import { Separator } from "@dohun0310/components/separator";

const links = [
  { label: "프론트엔드", href: "https://github.com/dohun0310/SHU-Timetable-Master-Frontend", github: true },
  { label: "백엔드", href: "https://github.com/dohun0310/SHU-Timetable-Master-Backend", github: true },
  { label: "개인정보 처리방침", href: "https://policy.d3h1.com/privacy" },
  { label: "이용약관", href: "https://policy.d3h1.com/terms" },
  { label: "개발자 블로그", href: "https://blog.d3h1.com" },
  { label: "이력서", href: "https://resume.d3h1.com" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="text-sm text-gray-700 dark:text-gray-300 print:hidden">
      <Separator />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <p className="text-foreground font-semibold">신한대학교 시간표 마법사</p>
        <p className="mt-1 break-keep">
          신한대학교가 운영하지 않는 비공식 개인 프로젝트입니다. 수강신청 전 학교 공식 시스템에서 강좌 정보를 확인해 주세요.
        </p>
        <nav aria-label="관련 링크" className="my-2 flex flex-wrap gap-x-4">
          {links.map(({ label, href, github }) => (
            <Button key={href} asChild variant="link" className="gap-1 px-0 text-inherit has-[>svg]:px-0">
              <a href={href} target="_blank" rel="noopener noreferrer">
                {github && <Icon name="github" className="size-4" />}
                {label}
              </a>
            </Button>
          ))}
        </nav>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs">
          <a href="mailto:d3h1@d3h1.com" className="hover:underline">문의: d3h1@d3h1.com</a>
          <p>© 2026{year > 2026 && `-${year}`} d3h1. 모든 권리 보유.</p>
        </div>
      </div>
    </footer>
  );
}

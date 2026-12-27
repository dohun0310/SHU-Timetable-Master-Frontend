import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

import Providers from "@/app/providers";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { createCourseCatalog } from "@/lib/catalog";
import { semesterKeyOf } from "@/lib/timetable/semester";
import type { SemesterInfo } from "@/lib/timetable/types";

const pretendard = localFont({
  src: "../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  display: "swap",
  weight: "45 920",
  variable: "--font-pretendard",
});

const siteName = "신한대학교 시간표 마법사";

export const metadata: Metadata = {
  metadataBase: new URL("https://shu.d3h1.com"),
  title: { default: siteName, template: `%s | ${siteName}` },
  description: "신한대학교 강좌를 검색해 나만의 시간표를 만들어보세요.",
  openGraph: { siteName, type: "website", locale: "ko_KR" },
  twitter: { card: "summary_large_image" },
};

/** 백엔드가 죽어도 헤더는 떠야 하므로 학기 표시만 생략한다. */
async function loadSemester(): Promise<SemesterInfo | null> {
  try {
    return (await createCourseCatalog().meta()).semester;
  } catch {
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const semester = await loadSemester();

  return (
    <html lang="ko" className={`${pretendard.variable} h-full`}>
      <body className="bg-background flex min-h-full flex-col">
        <Providers semesterKey={semester ? semesterKeyOf(semester) : null}>
          <Header semester={semester} />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Learning Hub — Nền tảng học tập cá nhân",
  description:
    "Không gian học tập thống nhất cho 5 môn học, tài liệu, quiz snapshot, lịch học cá nhân và tiến độ học kỳ.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}

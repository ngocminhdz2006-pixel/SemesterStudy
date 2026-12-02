import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-base font-bold text-slate-900">
            My Learning Hub
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost">Đăng nhập</Button>
          </Link>
          <Link href="/register">
            <Button>Đăng ký</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            Nền tảng học tập cá nhân • Kiến trúc Next.js Full-Stack
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Học tập có hệ thống cho 5 môn học trọng tâm trong học kỳ
          </h1>
          <p className="text-base text-slate-600 sm:text-lg">
            Đọc nội dung bài học chuẩn hóa, tải tài liệu gốc, làm quiz với lịch
            sử snapshot bất biến, tự quản lý lịch học FullCalendar, ghi chú và
            câu hỏi luyện tập cá nhân trên một không gian thống nhất.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/login">
              <Button size="lg">Bắt đầu học ngay</Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline">
                Tạo tài khoản mới
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <BookOpen className="h-6 w-6 text-blue-600" />
              <CardTitle className="mt-2">5 Môn học chuẩn hóa</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Chương, bài học rich text (Tiptap) và thư viện tài liệu gốc được
              Admin biên soạn và xuất bản tập trung.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              <CardTitle className="mt-2">Quiz & Snapshot bất biến</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Kết hợp câu hỏi chính thức và câu hỏi cá nhân. Lịch sử điểm và
              đáp án luôn bảo toàn chính xác theo thời điểm làm bài.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CalendarDays className="h-6 w-6 text-amber-600" />
              <CardTitle className="mt-2">Lịch học cá nhân</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Tự nhập lịch học trên trường, lịch thi và phiên tự học với giao
              diện FullCalendar theo tháng, tuần, ngày.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
              <CardTitle className="mt-2">Tách biệt quyền riêng tư</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Kiểm tra phân quyền & quyền sở hữu dữ liệu cá nhân hoàn toàn ở
              server với Better Auth và PostgreSQL.
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

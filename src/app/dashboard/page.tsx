import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Lightbulb,
  NotebookPen,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUserPage } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { getUserDashboardData } from "@/services/dashboard-service";

export default async function DashboardPage() {
  const user = await requireUserPage();
  if (user.role === "ADMIN") {
    redirect("/admin");
  }
  const data = await getUserDashboardData(user.id);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Xin chào, {user.name}
            </h1>
            <p className="text-sm text-slate-500">
              Tổng quan tiến độ 5 môn học, lịch cá nhân sắp tới và kết quả làm
              bài của riêng bạn.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/quizzes"
              className="inline-flex h-9 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
            >
              Làm bài luyện tập
            </Link>
            <Link
              href="/schedule"
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Mở lịch cá nhân
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Bài học đã hoàn thành</CardDescription>
              <CardTitle className="text-2xl flex items-center justify-between">
                <span>
                  {data.totals.completedLessons}/
                  {data.totals.totalPublishedLessons}
                </span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Lượt làm bài đã nộp</CardDescription>
              <CardTitle className="text-2xl flex items-center justify-between">
                <span>{data.totals.submittedAttempts}</span>
                <Trophy className="h-5 w-5 text-amber-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Sự kiện trong 7 ngày tới</CardDescription>
              <CardTitle className="text-2xl flex items-center justify-between">
                <span>{data.upcomingEvents.length}</span>
                <CalendarClock className="h-5 w-5 text-blue-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Ghi chú & Bookmark</CardDescription>
              <CardTitle className="flex items-center justify-between text-base">
                <div className="space-y-0.5">
                  <div>Ghi chú: {data.totals.notesCount}</div>
                  <div>Bookmark: {data.totals.bookmarksCount}</div>
                </div>
                <NotebookPen className="h-5 w-5 text-indigo-600" />
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* 5 Fixed Subjects Progress */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              5 Môn học trong kỳ
            </h2>
            <Link
              href="/subjects"
              className="text-sm font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.subjects.map((subj) => {
              const pct =
                subj.totalLessons > 0
                  ? Math.round((subj.completedLessons / subj.totalLessons) * 100)
                  : 0;
              return (
                <Link key={subj.id} href={`/subjects/${subj.id}`}>
                  <Card className="h-full transition hover:border-blue-300 hover:shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          style={{
                            backgroundColor: `${subj.color}18`,
                            color: subj.color,
                            borderColor: `${subj.color}40`,
                          }}
                        >
                          {subj.code}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {subj.semesterLabel}
                        </span>
                      </div>
                      <CardTitle className="pt-1 text-base">
                        {subj.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>
                          Tiến độ bài học: {subj.completedLessons}/
                          {subj.totalLessons} bài
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: subj.color,
                          }}
                        />
                      </div>
                      {subj.avgScorePercent !== null && (
                        <div className="text-xs text-slate-500">
                          Điểm quiz TB (mọi lượt đã nộp):{" "}
                          <strong className="text-slate-800">
                            {subj.avgScorePercent}%
                          </strong>
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400">
                        Tiến độ bài học và điểm quiz được tính độc lập.
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Upcoming Events */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-blue-600" />
                Lịch sắp tới (cá nhân)
              </CardTitle>
              <CardDescription>
                Chỉ hiển thị các sự kiện bạn tự nhập.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.upcomingEvents.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Chưa có sự kiện nào trong 7 ngày tới.{" "}
                  <Link href="/schedule" className="text-blue-600 underline">
                    Thêm lịch ngay
                  </Link>
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.upcomingEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {ev.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatDateTime(ev.startAt)}
                          {ev.location ? ` • ${ev.location}` : ""}
                        </div>
                      </div>
                      <Badge variant="outline">{ev.eventType}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent Quiz Attempts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-600" />
                Lượt làm bài gần đây
              </CardTitle>
              <CardDescription>
                Xem lại chi tiết theo snapshot bất biến.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.recentAttempts.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Bạn chưa làm bài kiểm tra nào.{" "}
                  <Link href="/quizzes" className="text-blue-600 underline">
                    Bắt đầu làm quiz
                  </Link>
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.recentAttempts.map((att) => (
                    <li key={att.id}>
                      <Link
                        href={`/attempts/${att.id}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 hover:border-blue-200"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-slate-900">
                            {att.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {formatDateTime(att.startedAt)}
                          </div>
                        </div>
                        {att.status === "SUBMITTED" ? (
                          <Badge variant="success">
                            {att.score}/{att.maxScore} điểm
                          </Badge>
                        ) : (
                          <Badge variant="warning">Đang làm</Badge>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recommendations & Bookmarks */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Gợi ý ôn tập
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.recommendations.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Bạn đang duy trì tiến độ rất tốt!
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.recommendations.map((rec) => (
                    <li
                      key={rec.subjectId}
                      className="rounded-lg border border-amber-100 bg-amber-50/50 p-3"
                    >
                      <Link
                        href={`/subjects/${rec.subjectId}`}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {rec.subjectName}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {rec.reason}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-blue-600" />
                Bookmark bài học gần đây
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.bookmarks.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Chưa có bài học nào được đánh dấu.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.bookmarks.map((b) => (
                    <li key={b.id}>
                      <Link
                        href={`/lessons/${b.lessonId}`}
                        className="block rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-sm font-medium text-slate-800 hover:border-blue-200"
                      >
                        {b.note || `Bài học (${b.lessonId})`}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

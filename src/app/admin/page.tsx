import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Layers,
  ShieldCheck,
  Users,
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
import { requireAdminPage } from "@/lib/session";
import { getAdminOverviewData } from "@/services/admin-overview-service";

export default async function AdminOverviewPage() {
  const admin = await requireAdminPage();
  const data = await getAdminOverviewData();

  return (
    <AppShell user={admin}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">ADMIN WORKSPACE</Badge>
              <span className="text-xs text-slate-500">
                Chỉ hiển thị số liệu học liệu chính thức & tài khoản
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Tổng quan quản trị hệ thống
            </h1>
            <p className="text-sm text-slate-500">
              Theo dõi tình trạng biên soạn 5 môn học, bản nháp chờ duyệt, ngân
              hàng câu hỏi chính thức và tài khoản.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/content"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Layers className="h-4 w-4" />
              Quản trị Nội dung
            </Link>
            <Link
              href="/admin/questions"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Nhập Excel & Ngân hàng câu hỏi
            </Link>
          </div>
        </div>

        {/* Admin KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Bài học đã xuất bản / Bản nháp</CardDescription>
              <CardTitle className="flex items-center justify-between text-2xl">
                <span>
                  {data.totals.publishedLessons}{" "}
                  <span className="text-sm font-normal text-amber-600">
                    / {data.totals.draftLessons} nháp
                  </span>
                </span>
                <BookOpen className="h-5 w-5 text-emerald-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Môn chưa có bài xuất bản</CardDescription>
              <CardTitle className="flex items-center justify-between text-2xl">
                <span>{data.totals.subjectsWithoutContent} / 5</span>
                <AlertCircle className="h-5 w-5 text-amber-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Câu hỏi chính thức (Xuất bản / Nháp)</CardDescription>
              <CardTitle className="flex items-center justify-between text-2xl">
                <span>
                  {data.totals.publishedQuestions}{" "}
                  <span className="text-sm font-normal text-amber-600">
                    / {data.totals.draftQuestions} nháp
                  </span>
                </span>
                <HelpCircle className="h-5 w-5 text-blue-600" />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Quiz chính thức & Tài khoản</CardDescription>
              <CardTitle className="flex items-center justify-between text-2xl">
                <span>
                  {data.totals.quizzes} quiz • {data.totals.users} TK
                </span>
                <Users className="h-5 w-5 text-indigo-600" />
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* 5 Subjects Content Status Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              Trạng thái nội dung 5 môn học cố định
            </CardTitle>
            <CardDescription>
              Phân biệt rõ môn chưa có nội dung, đang là nháp và đã xuất bản cho
              User.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.subjectStats.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      style={{
                        backgroundColor: `${s.color}18`,
                        color: s.color,
                        borderColor: `${s.color}40`,
                      }}
                    >
                      {s.code}
                    </Badge>
                    {s.contentState === "PUBLISHED" && (
                      <Badge variant="success">Đã xuất bản</Badge>
                    )}
                    {s.contentState === "DRAFT_ONLY" && (
                      <Badge variant="warning">Chỉ có bản nháp</Badge>
                    )}
                    {s.contentState === "EMPTY" && (
                      <Badge variant="secondary">Chưa có nội dung</Badge>
                    )}
                    <span className="text-xs text-slate-500">
                      {s.semesterLabel}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 truncate">
                    {s.name}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                    <span>{s.chaptersCount} chương</span>
                    <span>
                      {s.publishedLessonsCount} bài xuất bản •{" "}
                      {s.draftLessonsCount} nháp
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {s.attachmentsCount} tài liệu
                    </span>
                    <span>
                      {s.publishedQuestionsCount} câu hỏi ({s.draftQuestionsCount}{" "}
                      nháp) • {s.quizzesCount} quiz
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    href={`/admin/content?subjectId=${s.id}`}
                    className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Soạn nội dung
                  </Link>
                  <Link
                    href={`/admin/questions?subjectId=${s.id}`}
                    className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Câu hỏi & Quiz
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

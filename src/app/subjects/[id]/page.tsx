import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  PlayCircle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AttachmentPreviewButton } from "@/components/attachment-preview-modal";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db, ensureDbReady } from "@/db";
import {
  attachment,
  chapter,
  lesson,
  lessonProgress,
  officialQuiz,
  subject,
} from "@/db/schema";
import { requireUserPage } from "@/lib/session";
import { formatBytes } from "@/lib/utils";

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage();
  await ensureDbReady();
  const { id } = await params;

  const [subj] = await db
    .select()
    .from(subject)
    .where(eq(subject.id, id))
    .limit(1);

  if (!subj) {
    notFound();
  }

  const isAdmin = user.role === "ADMIN";
  const [chapters, lessons, attachments, quizzes, progressRows] =
    await Promise.all([
      isAdmin
        ? db
            .select()
            .from(chapter)
            .where(eq(chapter.subjectId, id))
            .orderBy(asc(chapter.sortOrder))
        : db
            .select()
            .from(chapter)
            .where(and(eq(chapter.subjectId, id), eq(chapter.isPublished, true)))
            .orderBy(asc(chapter.sortOrder)),
      db.select().from(lesson).orderBy(asc(lesson.sortOrder)),
      isAdmin
        ? db.select().from(attachment).where(eq(attachment.subjectId, id))
        : db
            .select()
            .from(attachment)
            .where(
              and(eq(attachment.subjectId, id), eq(attachment.isPublished, true))
            ),
      isAdmin
        ? db.select().from(officialQuiz).where(eq(officialQuiz.subjectId, id))
        : db
            .select()
            .from(officialQuiz)
            .where(
              and(
                eq(officialQuiz.subjectId, id),
                eq(officialQuiz.isPublished, true)
              )
            ),
      db
        .select()
        .from(lessonProgress)
        .where(eq(lessonProgress.userId, user.id)),
    ]);

  const completedIds = new Set(
    progressRows.filter((p) => p.completed).map((p) => p.lessonId)
  );

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="space-y-2">
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại 5 môn học
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              style={{
                backgroundColor: `${subj.color}18`,
                color: subj.color,
                borderColor: `${subj.color}40`,
              }}
            >
              {subj.code}
            </Badge>
            <span className="text-xs text-slate-500">{subj.semesterLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{subj.name}</h1>
          <p className="text-sm text-slate-600">{subj.description}</p>
        </div>

        {/* Chapters & Lessons */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Chương & Bài học
            </h2>
            {chapters.length > 0 && (
              <span className="text-xs font-medium text-slate-500">
                {chapters.length} chương
              </span>
            )}
          </div>
          {chapters.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Nội dung đang được cập nhật"
              description={
                isAdmin
                  ? "Môn học này chưa có chương nào. Hãy vào Quản trị nội dung để tạo chương và bài học đầu tiên."
                  : "Admin chưa xuất bản chương hoặc bài học nào cho môn này. Bạn có thể quay lại sau hoặc tự tạo câu hỏi ôn tập cá nhân."
              }
              actionLabel={
                isAdmin ? "Soạn nội dung môn này" : "Tạo câu hỏi cá nhân"
              }
              actionHref={
                isAdmin ? `/admin/content?subjectId=${subj.id}` : "/personal-questions"
              }
            />
          ) : (
            chapters.map((chap, chapIndex) => {
              const chapLessons = lessons.filter(
                (l) =>
                  l.chapterId === chap.id &&
                  (isAdmin || l.status === "PUBLISHED")
              );
              const doneInChap = chapLessons.filter((l) =>
                completedIds.has(l.id)
              ).length;

              return (
                <Card
                  key={chap.id}
                  className="overflow-hidden border-slate-300/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03]"
                  style={{
                    borderLeftWidth: "4px",
                    borderLeftColor: subj.color,
                  }}
                >
                  <CardHeader className="border-b border-slate-200 bg-slate-100/80 px-5 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-bold shrink-0"
                          style={{
                            backgroundColor: `${subj.color}18`,
                            color: subj.color,
                          }}
                        >
                          {String(chapIndex + 1).padStart(2, "0")}
                        </span>
                        <CardTitle className="text-base font-bold text-slate-900">
                          {chap.title}
                        </CardTitle>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="outline" className="bg-white text-slate-600">
                          {chapLessons.length > 0
                            ? `${doneInChap}/${chapLessons.length} bài hoàn thành`
                            : "0 bài học"}
                        </Badge>
                        {!chap.isPublished && (
                          <Badge variant="warning">Bản nháp</Badge>
                        )}
                      </div>
                    </div>
                    {chap.description && (
                      <CardDescription className="pl-9.5 text-slate-600">
                        {chap.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="bg-white p-4 sm:p-5">
                    {chapLessons.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-500">
                        Chưa có bài học trong chương này.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {chapLessons.map((les) => {
                          const done = completedIds.has(les.id);
                          return (
                            <li key={les.id}>
                              <Link
                                href={`/lessons/${les.id}`}
                                className={
                                  done
                                    ? "group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/45 px-4 py-3 transition-all hover:border-emerald-400 hover:bg-emerald-50/80 hover:shadow-xs"
                                    : "group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/85 px-4 py-3 transition-all hover:border-blue-400 hover:bg-blue-50/45 hover:shadow-xs"
                                }
                              >
                                <div className="flex items-start sm:items-center gap-3 min-w-0 sm:flex-1">
                                  <div
                                    className={
                                      done
                                        ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"
                                        : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition-colors"
                                    }
                                  >
                                    {done ? (
                                      <CheckCircle2 className="h-4.5 w-4.5" />
                                    ) : (
                                      <BookOpen className="h-4.5 w-4.5" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                                        {les.title}
                                      </span>
                                      {done && (
                                        <Badge variant="success">Đã xong</Badge>
                                      )}
                                      {les.status === "DRAFT" && (
                                        <Badge variant="warning">Nháp</Badge>
                                      )}
                                    </div>
                                    {les.summary && (
                                      <p className="mt-0.5 line-clamp-2 sm:truncate text-xs text-slate-600">
                                        {les.summary}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-12 sm:pl-0">
                                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500">
                                    <Clock className="h-3 w-3" />~
                                    {les.estimatedMinutes} phút
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 group-hover:border-blue-300 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                    Vào học
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </span>
                                </div>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Attachments */}
          <Card className="overflow-hidden border-slate-300/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03]">
            <CardHeader className="border-b border-slate-200 bg-slate-100/80 px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                <FileText className="h-4 w-4 text-blue-600" />
                Tài liệu tham khảo & Tệp gốc
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              {attachments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Chưa có tài liệu nào cho môn này.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {attachments.map((att) => (
                    <li
                      key={att.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/85 p-3 transition hover:border-blue-300 hover:bg-white"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">
                          {att.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {att.fileName} • {formatBytes(att.sizeBytes)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <AttachmentPreviewButton
                          item={{
                            title: att.title,
                            fileName: att.fileName,
                            mimeType: att.mimeType,
                            sizeBytes: att.sizeBytes,
                            downloadUrl: `/api/attachments/${att.id}/download`,
                          }}
                        />
                        <a
                          href={`/api/attachments/${att.id}/download`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Tải về
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Official Quizzes */}
          <Card className="overflow-hidden border-slate-300/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03]">
            <CardHeader className="border-b border-slate-200 bg-slate-100/80 px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                <PlayCircle className="h-4 w-4 text-emerald-600" />
                Bài kiểm tra chính thức
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              {quizzes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Chưa có bài quiz chính thức cho môn này.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {quizzes.map((qz) => (
                    <li
                      key={qz.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/85 p-3 transition hover:border-emerald-300 hover:bg-white"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900">
                          {qz.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {qz.timeLimitMinutes
                            ? `${qz.timeLimitMinutes} phút`
                            : "Không giới hạn thời gian"}
                        </div>
                      </div>
                      <Link
                        href={`/quizzes?startOfficial=${qz.id}`}
                        className="inline-flex h-8 items-center rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 shrink-0"
                      >
                        Làm bài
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

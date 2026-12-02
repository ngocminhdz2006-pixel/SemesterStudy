import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { BookOpen, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db, ensureDbReady } from "@/db";
import { chapter, lesson, officialQuiz, subject } from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function SubjectsPage() {
  const user = await requireUserPage();
  await ensureDbReady();

  const [subjects, chapters, lessons, quizzes] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db.select().from(chapter).where(eq(chapter.isPublished, true)),
    db.select().from(lesson).where(eq(lesson.status, "PUBLISHED")),
    db.select().from(officialQuiz).where(eq(officialQuiz.isPublished, true)),
  ]);

  const chapToSubj = new Map(chapters.map((c) => [c.id, c.subjectId]));

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Danh mục 5 môn học cố định
          </h1>
          <p className="text-sm text-slate-500">
            Nội dung chính thức do Admin biên soạn và xuất bản. Chọn một môn để
            xem chương, bài học, tài liệu và quiz.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {subjects.map((s) => {
            const chapCount = chapters.filter((c) => c.subjectId === s.id).length;
            const lessonCount = lessons.filter(
              (l) => chapToSubj.get(l.chapterId) === s.id
            ).length;
            const quizCount = quizzes.filter((q) => q.subjectId === s.id).length;

            return (
              <Link key={s.id} href={`/subjects/${s.id}`}>
                <Card className="h-full transition hover:border-blue-300 hover:shadow-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        style={{
                          backgroundColor: `${s.color}18`,
                          color: s.color,
                          borderColor: `${s.color}40`,
                        }}
                      >
                        {s.code}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {s.semesterLabel}
                      </span>
                    </div>
                    <CardTitle className="flex items-center justify-between pt-2 text-lg">
                      <span>{s.name}</span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </CardTitle>
                    <CardDescription>{s.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {chapCount} chương • {lessonCount} bài học
                      </span>
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1">
                        {quizCount} quiz chính thức
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

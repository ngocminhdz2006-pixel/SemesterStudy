import { asc, desc, inArray } from "drizzle-orm";
import { AdminQuestionsManager } from "@/components/admin-questions-manager";
import { AppShell } from "@/components/app-shell";
import { db, ensureDbReady } from "@/db";
import {
  chapter,
  lesson,
  officialQuestion,
  officialQuestionOption,
  officialQuiz,
  officialQuizQuestion,
  subject,
} from "@/db/schema";
import { requireAdminPage } from "@/lib/session";

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const admin = await requireAdminPage();
  await ensureDbReady();
  const { subjectId } = await searchParams;

  const [subjects, chapters, lessons, questions, quizzes] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db.select().from(chapter).orderBy(asc(chapter.sortOrder)),
    db
      .select({ id: lesson.id, chapterId: lesson.chapterId, title: lesson.title })
      .from(lesson)
      .orderBy(asc(lesson.sortOrder)),
    db
      .select()
      .from(officialQuestion)
      .orderBy(desc(officialQuestion.updatedAt)),
    db.select().from(officialQuiz).orderBy(desc(officialQuiz.updatedAt)),
  ]);

  const qIds = questions.map((q) => q.id);
  const opts =
    qIds.length > 0
      ? await db
          .select()
          .from(officialQuestionOption)
          .where(inArray(officialQuestionOption.questionId, qIds))
          .orderBy(asc(officialQuestionOption.sortOrder))
      : [];
  const optsByQ = new Map<string, typeof opts>();
  for (const o of opts) {
    const arr = optsByQ.get(o.questionId) ?? [];
    arr.push(o);
    optsByQ.set(o.questionId, arr);
  }

  const quizIds = quizzes.map((q) => q.id);
  const links =
    quizIds.length > 0
      ? await db
          .select()
          .from(officialQuizQuestion)
          .where(inArray(officialQuizQuestion.quizId, quizIds))
          .orderBy(asc(officialQuizQuestion.sortOrder))
      : [];
  const byQuiz = new Map<string, string[]>();
  for (const l of links) {
    const arr = byQuiz.get(l.quizId) ?? [];
    arr.push(l.questionId);
    byQuiz.set(l.quizId, arr);
  }

  return (
    <AppShell user={admin}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ngân hàng câu hỏi & Quiz chính thức
          </h1>
          <p className="text-sm text-slate-500">
            Nhập hàng loạt từ mẫu Excel, kiểm tra lỗi từng dòng, rà soát bản
            nháp và tạo bài kiểm tra chính thức cho 5 môn học.
          </p>
        </div>

        <AdminQuestionsManager
          subjects={subjects}
          chapters={chapters}
          lessons={lessons}
          initialSubjectId={subjectId}
          initialQuestions={questions.map((q) => ({
            ...q,
            options: optsByQ.get(q.id) ?? [],
          }))}
          initialQuizzes={quizzes.map((qz) => ({
            ...qz,
            questionIds: byQuiz.get(qz.id) ?? [],
          }))}
        />
      </div>
    </AppShell>
  );
}

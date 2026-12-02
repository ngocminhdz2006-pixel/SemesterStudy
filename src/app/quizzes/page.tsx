import { asc, desc, eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { QuizLauncher } from "@/components/quiz-launcher";
import { db, ensureDbReady } from "@/db";
import {
  assessmentAttempt,
  officialQuestion,
  officialQuiz,
  personalQuestion,
  personalQuizSet,
  subject,
} from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams: Promise<{ startOfficial?: string }>;
}) {
  const user = await requireUserPage();
  await ensureDbReady();
  const { startOfficial } = await searchParams;

  const [
    subjects,
    officialQuizzes,
    personalSets,
    officialQuestions,
    personalQuestions,
    attempts,
  ] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db
      .select()
      .from(officialQuiz)
      .where(eq(officialQuiz.isPublished, true))
      .orderBy(desc(officialQuiz.updatedAt)),
    db
      .select()
      .from(personalQuizSet)
      .where(eq(personalQuizSet.userId, user.id))
      .orderBy(desc(personalQuizSet.updatedAt)),
    db
      .select({
        id: officialQuestion.id,
        subjectId: officialQuestion.subjectId,
        questionType: officialQuestion.questionType,
        prompt: officialQuestion.prompt,
        points: officialQuestion.points,
      })
      .from(officialQuestion)
      .where(eq(officialQuestion.isPublished, true)),
    db
      .select({
        id: personalQuestion.id,
        subjectId: personalQuestion.subjectId,
        questionType: personalQuestion.questionType,
        prompt: personalQuestion.prompt,
        points: personalQuestion.points,
      })
      .from(personalQuestion)
      .where(eq(personalQuestion.userId, user.id)),
    db
      .select()
      .from(assessmentAttempt)
      .where(eq(assessmentAttempt.userId, user.id))
      .orderBy(desc(assessmentAttempt.startedAt)),
  ]);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quiz & Luyện tập
          </h1>
          <p className="text-sm text-slate-500">
            Làm bài kiểm tra chính thức, bộ đề cá nhân hoặc kết hợp câu hỏi.
            Mỗi lượt làm đều lưu snapshot bất biến để bảo toàn kết quả cũ.
          </p>
        </div>

        <QuizLauncher
          subjects={subjects}
          officialQuizzes={officialQuizzes}
          personalSets={personalSets}
          officialQuestions={officialQuestions}
          personalQuestions={personalQuestions}
          attempts={attempts}
          autoStartOfficialId={startOfficial}
        />
      </div>
    </AppShell>
  );
}

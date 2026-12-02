import { notFound } from "next/navigation";
import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { LessonQuizSelector } from "@/components/lesson-quiz-selector";
import { db, ensureDbReady } from "@/db";
import {
  chapter,
  lesson,
  officialQuestion,
  officialQuiz,
  personalQuestion,
} from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function LessonQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage();
  await ensureDbReady();
  const { id } = await params;
  const isAdmin = user.role === "ADMIN";

  const [les] = await db
    .select()
    .from(lesson)
    .where(eq(lesson.id, id))
    .limit(1);

  if (!les || (les.status !== "PUBLISHED" && !isAdmin)) {
    notFound();
  }

  const [chap] = await db
    .select()
    .from(chapter)
    .where(eq(chapter.id, les.chapterId))
    .limit(1);

  if (!chap || (!chap.isPublished && !isAdmin)) {
    notFound();
  }

  const [officialQs, personalQs, officialQuizzes] = await Promise.all([
    // Never expose explanation or options/correct keys here
    db
      .select({
        id: officialQuestion.id,
        questionType: officialQuestion.questionType,
        prompt: officialQuestion.prompt,
        difficulty: officialQuestion.difficulty,
        points: officialQuestion.points,
      })
      .from(officialQuestion)
      .where(
        and(
          or(
            eq(officialQuestion.lessonId, les.id),
            and(
              eq(officialQuestion.chapterId, chap.id),
              isNull(officialQuestion.lessonId)
            )
          ),
          eq(officialQuestion.isPublished, true)
        )
      )
      .orderBy(asc(officialQuestion.createdAt)),
    db
      .select({
        id: personalQuestion.id,
        questionType: personalQuestion.questionType,
        prompt: personalQuestion.prompt,
        points: personalQuestion.points,
      })
      .from(personalQuestion)
      .where(
        and(
          eq(personalQuestion.userId, user.id),
          eq(personalQuestion.lessonId, les.id)
        )
      )
      .orderBy(desc(personalQuestion.createdAt)),
    db
      .select({
        id: officialQuiz.id,
        title: officialQuiz.title,
        description: officialQuiz.description,
        timeLimitMinutes: officialQuiz.timeLimitMinutes,
      })
      .from(officialQuiz)
      .where(
        and(
          or(
            eq(officialQuiz.lessonId, les.id),
            and(
              eq(officialQuiz.chapterId, chap.id),
              isNull(officialQuiz.lessonId)
            )
          ),
          eq(officialQuiz.isPublished, true)
        )
      )
      .orderBy(asc(officialQuiz.createdAt)),
  ]);

  return (
    <AppShell user={user}>
      <LessonQuizSelector
        lessonId={les.id}
        subjectId={chap.subjectId}
        lessonTitle={les.title}
        officialQuestions={officialQs}
        personalQuestions={personalQs}
        officialQuizzes={officialQuizzes}
      />
    </AppShell>
  );
}

import { asc, count } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  attachment,
  chapter,
  lesson,
  officialQuestion,
  officialQuiz,
  subject,
  user,
} from "@/db/schema";

export async function getAdminOverviewData() {
  await ensureDbReady();

  const [
    subjects,
    chapters,
    lessons,
    attachments,
    questions,
    quizzes,
    [{ value: totalUsers }],
  ] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db.select().from(chapter),
    db.select().from(lesson),
    db.select().from(attachment),
    db.select().from(officialQuestion),
    db.select().from(officialQuiz),
    db.select({ value: count() }).from(user),
  ]);

  const chapToSubj = new Map(chapters.map((c) => [c.id, c.subjectId]));

  const subjectStats = subjects.map((s) => {
    const subjChapters = chapters.filter((c) => c.subjectId === s.id);
    const subjLessons = lessons.filter(
      (l) => chapToSubj.get(l.chapterId) === s.id
    );
    const publishedLessons = subjLessons.filter((l) => l.status === "PUBLISHED");
    const draftLessons = subjLessons.filter((l) => l.status === "DRAFT");
    const subjAttachments = attachments.filter((a) => a.subjectId === s.id);
    const subjQuestions = questions.filter((q) => q.subjectId === s.id);
    const publishedQuestions = subjQuestions.filter((q) => q.isPublished);
    const draftQuestions = subjQuestions.filter((q) => !q.isPublished);
    const subjQuizzes = quizzes.filter((qz) => qz.subjectId === s.id);

    const contentState: "EMPTY" | "DRAFT_ONLY" | "PUBLISHED" =
      publishedLessons.length > 0
        ? "PUBLISHED"
        : subjLessons.length > 0 || subjChapters.length > 0
        ? "DRAFT_ONLY"
        : "EMPTY";

    return {
      ...s,
      chaptersCount: subjChapters.length,
      publishedLessonsCount: publishedLessons.length,
      draftLessonsCount: draftLessons.length,
      attachmentsCount: subjAttachments.length,
      publishedQuestionsCount: publishedQuestions.length,
      draftQuestionsCount: draftQuestions.length,
      quizzesCount: subjQuizzes.length,
      contentState,
    };
  });

  return {
    subjectStats,
    totals: {
      publishedLessons: lessons.filter((l) => l.status === "PUBLISHED").length,
      draftLessons: lessons.filter((l) => l.status === "DRAFT").length,
      subjectsWithoutContent: subjectStats.filter(
        (s) => s.publishedLessonsCount === 0
      ).length,
      publishedQuestions: questions.filter((q) => q.isPublished).length,
      draftQuestions: questions.filter((q) => !q.isPublished).length,
      quizzes: quizzes.length,
      attachments: attachments.length,
      users: totalUsers,
    },
  };
}

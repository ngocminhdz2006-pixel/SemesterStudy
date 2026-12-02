import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  assessmentAttempt,
  bookmark,
  chapter,
  lesson,
  lessonProgress,
  notification,
  personalScheduleEvent,
  studyNote,
  subject,
} from "@/db/schema";

export async function getUserDashboardData(userId: string) {
  await ensureDbReady();

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    subjects,
    chapters,
    publishedLessons,
    userProgress,
    allUserAttempts,
    upcomingEvents,
    allUserBookmarks,
    allUserNotes,
    userNotifications,
  ] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db.select().from(chapter).where(eq(chapter.isPublished, true)),
    db.select().from(lesson).where(eq(lesson.status, "PUBLISHED")),
    db
      .select()
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId)),
    db
      .select()
      .from(assessmentAttempt)
      .where(eq(assessmentAttempt.userId, userId))
      .orderBy(desc(assessmentAttempt.startedAt)),
    db
      .select()
      .from(personalScheduleEvent)
      .where(
        and(
          eq(personalScheduleEvent.userId, userId),
          gte(personalScheduleEvent.endAt, now),
          lte(personalScheduleEvent.startAt, nextWeek)
        )
      )
      .orderBy(asc(personalScheduleEvent.startAt))
      .limit(8),
    db
      .select()
      .from(bookmark)
      .where(eq(bookmark.userId, userId))
      .orderBy(desc(bookmark.createdAt)),
    db
      .select()
      .from(studyNote)
      .where(eq(studyNote.userId, userId))
      .orderBy(desc(studyNote.updatedAt)),
    db
      .select()
      .from(notification)
      .where(eq(notification.userId, userId))
      .orderBy(desc(notification.createdAt))
      .limit(8),
  ]);

  const recentAttempts = allUserAttempts.slice(0, 6);
  const userBookmarks = allUserBookmarks.slice(0, 5);
  const userNotes = allUserNotes.slice(0, 5);

  const chapterToSubject = new Map(chapters.map((c) => [c.id, c.subjectId]));
  const completedLessonIds = new Set(
    userProgress.filter((p) => p.completed).map((p) => p.lessonId)
  );

  const subjectSummaries = subjects.map((s) => {
    const subjLessons = publishedLessons.filter(
      (l) => chapterToSubject.get(l.chapterId) === s.id
    );
    const completedCount = subjLessons.filter((l) =>
      completedLessonIds.has(l.id)
    ).length;

    const subjAttempts = allUserAttempts.filter(
      (a) => a.subjectId === s.id && a.status === "SUBMITTED" && a.maxScore > 0
    );
    const avgPercent =
      subjAttempts.length > 0
        ? Math.round(
            (subjAttempts.reduce((acc, a) => acc + a.score / a.maxScore, 0) /
              subjAttempts.length) *
              100
          )
        : null;

    return {
      ...s,
      totalLessons: subjLessons.length,
      completedLessons: completedCount,
      avgScorePercent: avgPercent,
    };
  });

  // Simple rule-based study recommendation (Report section 5.9)
  const recommendations: Array<{
    subjectId: string;
    subjectName: string;
    reason: string;
  }> = [];

  for (const summary of subjectSummaries) {
    if (summary.avgScorePercent !== null && summary.avgScorePercent < 70) {
      recommendations.push({
        subjectId: summary.id,
        subjectName: summary.name,
        reason: `Điểm trung bình các lượt làm gần đây đạt ${summary.avgScorePercent}% (< 70%). Nên ôn lại lý thuyết và làm thêm quiz.`,
      });
    } else if (
      summary.totalLessons > 0 &&
      summary.completedLessons < summary.totalLessons
    ) {
      recommendations.push({
        subjectId: summary.id,
        subjectName: summary.name,
        reason: `Đã hoàn thành ${summary.completedLessons}/${summary.totalLessons} bài học đã xuất bản.`,
      });
    }
  }

  return {
    subjects: subjectSummaries,
    recentAttempts,
    upcomingEvents,
    bookmarks: userBookmarks,
    notes: userNotes,
    notifications: userNotifications,
    recommendations: recommendations.slice(0, 4),
    totals: {
      completedLessons: completedLessonIds.size,
      totalPublishedLessons: publishedLessons.length,
      submittedAttempts: allUserAttempts.filter((a) => a.status === "SUBMITTED")
        .length,
      notesCount: allUserNotes.length,
      bookmarksCount: allUserBookmarks.length,
    },
  };
}

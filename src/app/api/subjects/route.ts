import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chapter, lesson, officialQuiz, subject } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";

export async function GET() {
  try {
    const currentUser = await requireUserApi();
    const isAdmin = currentUser.role === "ADMIN";

    const [subjects, chapters, lessons, quizzes] = await Promise.all([
      db.select().from(subject).orderBy(asc(subject.sortOrder)),
      isAdmin
        ? db.select().from(chapter).orderBy(asc(chapter.sortOrder))
        : db
            .select()
            .from(chapter)
            .where(eq(chapter.isPublished, true))
            .orderBy(asc(chapter.sortOrder)),
      isAdmin
        ? db.select().from(lesson).orderBy(asc(lesson.sortOrder))
        : db
            .select()
            .from(lesson)
            .where(eq(lesson.status, "PUBLISHED"))
            .orderBy(asc(lesson.sortOrder)),
      isAdmin
        ? db.select().from(officialQuiz).orderBy(asc(officialQuiz.createdAt))
        : db
            .select()
            .from(officialQuiz)
            .where(eq(officialQuiz.isPublished, true))
            .orderBy(asc(officialQuiz.createdAt)),
    ]);

    return NextResponse.json({
      subjects,
      chapters,
      lessons,
      quizzes,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

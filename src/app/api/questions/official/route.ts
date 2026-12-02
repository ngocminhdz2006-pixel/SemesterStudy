import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { officialQuestion } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";

export async function GET(req: Request) {
  try {
    await requireUserApi();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId");

    // Never expose correct answers or explanation in question bank browsing
    const rows = await db
      .select({
        id: officialQuestion.id,
        subjectId: officialQuestion.subjectId,
        chapterId: officialQuestion.chapterId,
        lessonId: officialQuestion.lessonId,
        questionType: officialQuestion.questionType,
        prompt: officialQuestion.prompt,
        difficulty: officialQuestion.difficulty,
        points: officialQuestion.points,
      })
      .from(officialQuestion)
      .where(
        subjectId
          ? and(
              eq(officialQuestion.isPublished, true),
              eq(officialQuestion.subjectId, subjectId)
            )
          : eq(officialQuestion.isPublished, true)
      )
      .orderBy(desc(officialQuestion.updatedAt));

    return NextResponse.json({ questions: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

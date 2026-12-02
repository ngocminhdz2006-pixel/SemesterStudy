import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { chapter, lesson, officialQuestion } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";

const linkQuestionSchema = z.object({
  chapterId: z.string().min(1).nullable().optional(),
  lessonId: z.string().min(1).nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = linkQuestionSchema.parse(await req.json());

    const [existing] = await db
      .select()
      .from(officialQuestion)
      .where(eq(officialQuestion.id, id))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, "Không tìm thấy câu hỏi chính thức.");
    }

    let resolvedChapterId =
      body.chapterId !== undefined ? body.chapterId : existing.chapterId;

    if (body.lessonId) {
      const [les] = await db
        .select({ id: lesson.id, chapterId: lesson.chapterId })
        .from(lesson)
        .where(eq(lesson.id, body.lessonId))
        .limit(1);
      if (!les) {
        throw new DomainError(404, "Không tìm thấy bài học được chọn.");
      }
      const [chap] = await db
        .select({ id: chapter.id, subjectId: chapter.subjectId })
        .from(chapter)
        .where(eq(chapter.id, les.chapterId))
        .limit(1);
      if (!chap || chap.subjectId !== existing.subjectId) {
        throw new DomainError(
          400,
          "Bài học được chọn không thuộc cùng môn học với câu hỏi."
        );
      }
      resolvedChapterId = chap.id;
    }

    // Updating lesson/chapter association does NOT modify prompt/options or historical attempt snapshots
    const [updated] = await db
      .update(officialQuestion)
      .set({
        chapterId: resolvedChapterId ?? null,
        lessonId: body.lessonId !== undefined ? body.lessonId : existing.lessonId,
        updatedAt: new Date(),
      })
      .where(eq(officialQuestion.id, id))
      .returning();

    return NextResponse.json({ question: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

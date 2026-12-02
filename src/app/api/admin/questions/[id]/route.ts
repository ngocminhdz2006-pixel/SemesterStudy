import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { officialQuestion, officialQuestionOption } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { questionInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = questionInputSchema.parse(await req.json());

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(officialQuestion)
        .set({
          questionCode: body.questionCode || null,
          subjectId: body.subjectId,
          chapterId: body.chapterId || null,
          lessonId: body.lessonId || null,
          questionType: body.questionType,
          prompt: body.prompt,
          explanation: body.explanation,
          difficulty: body.difficulty,
          points: body.points,
          isPublished: body.isPublished,
          version: sql`${officialQuestion.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(officialQuestion.id, id))
        .returning();

      if (!row) return null;

      await tx
        .delete(officialQuestionOption)
        .where(eq(officialQuestionOption.questionId, id));

      await tx.insert(officialQuestionOption).values(
        body.options.map((opt, idx) => ({
          id: newId("oqo"),
          questionId: id,
          label: opt.label,
          isCorrect: opt.isCorrect,
          sortOrder: idx + 1,
        }))
      );

      return row;
    });

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy câu hỏi chính thức.");
    }

    const opts = await db
      .select()
      .from(officialQuestionOption)
      .where(eq(officialQuestionOption.questionId, id))
      .orderBy(asc(officialQuestionOption.sortOrder));

    return NextResponse.json({ question: { ...updated, options: opts } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const [deleted] = await db
      .delete(officialQuestion)
      .where(eq(officialQuestion.id, id))
      .returning({ id: officialQuestion.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy câu hỏi chính thức.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

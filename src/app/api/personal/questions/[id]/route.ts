import { NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { personalQuestion, personalQuestionOption } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { questionInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const body = questionInputSchema.parse(await req.json());

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(personalQuestion)
        .set({
          subjectId: body.subjectId,
          chapterId: body.chapterId || null,
          lessonId: body.lessonId || null,
          questionType: body.questionType,
          prompt: body.prompt,
          explanation: body.explanation,
          points: body.points,
          version: sql`${personalQuestion.version} + 1`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(personalQuestion.id, id),
            eq(personalQuestion.userId, currentUser.id)
          )
        )
        .returning();

      if (!row) return null;

      await tx
        .delete(personalQuestionOption)
        .where(eq(personalQuestionOption.questionId, id));

      await tx.insert(personalQuestionOption).values(
        body.options.map((opt, idx) => ({
          id: newId("pqo"),
          questionId: id,
          label: opt.label,
          isCorrect: opt.isCorrect,
          sortOrder: idx + 1,
        }))
      );

      return row;
    });

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy câu hỏi cá nhân.");
    }

    const opts = await db
      .select()
      .from(personalQuestionOption)
      .where(eq(personalQuestionOption.questionId, id))
      .orderBy(asc(personalQuestionOption.sortOrder));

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
    const currentUser = await requireUserApi();
    const { id } = await params;
    const [deleted] = await db
      .delete(personalQuestion)
      .where(
        and(
          eq(personalQuestion.id, id),
          eq(personalQuestion.userId, currentUser.id)
        )
      )
      .returning({ id: personalQuestion.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy câu hỏi cá nhân.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

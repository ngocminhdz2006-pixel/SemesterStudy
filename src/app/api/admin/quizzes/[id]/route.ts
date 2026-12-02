import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { officialQuestion, officialQuiz, officialQuizQuestion } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { officialQuizInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = officialQuizInputSchema.parse(await req.json());
    const uniqueQuestionIds = [...new Set(body.questionIds)];

    const foundQuestions = await db
      .select({
        id: officialQuestion.id,
        isPublished: officialQuestion.isPublished,
      })
      .from(officialQuestion)
      .where(inArray(officialQuestion.id, uniqueQuestionIds));

    if (foundQuestions.length !== uniqueQuestionIds.length) {
      throw new DomainError(400, "Một số câu hỏi được chọn không tồn tại.");
    }

    if (body.isPublished && foundQuestions.some((q) => !q.isPublished)) {
      throw new DomainError(
        400,
        "Không thể xuất bản quiz có chứa câu hỏi đang ở trạng thái nháp."
      );
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(officialQuiz)
        .set({
          subjectId: body.subjectId,
          chapterId: body.chapterId || null,
          lessonId: body.lessonId || null,
          title: body.title,
          description: body.description,
          timeLimitMinutes: body.timeLimitMinutes ?? null,
          showAnswersMode: body.showAnswersMode,
          isPublished: body.isPublished,
          updatedAt: new Date(),
        })
        .where(eq(officialQuiz.id, id))
        .returning();

      if (!row) return null;

      await tx
        .delete(officialQuizQuestion)
        .where(eq(officialQuizQuestion.quizId, id));

      await tx.insert(officialQuizQuestion).values(
        uniqueQuestionIds.map((qId, idx) => ({
          id: newId("oqq"),
          quizId: id,
          questionId: qId,
          sortOrder: idx + 1,
        }))
      );

      return row;
    });

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy bài quiz chính thức.");
    }

    return NextResponse.json({
      quiz: { ...updated, questionIds: uniqueQuestionIds },
    });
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
      .delete(officialQuiz)
      .where(eq(officialQuiz.id, id))
      .returning({ id: officialQuiz.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy bài quiz chính thức.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

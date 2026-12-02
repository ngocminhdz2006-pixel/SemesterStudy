import { NextResponse } from "next/server";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { officialQuestion, officialQuiz, officialQuizQuestion } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { officialQuizInputSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminApi();
    const quizzes = await db
      .select()
      .from(officialQuiz)
      .orderBy(desc(officialQuiz.updatedAt));

    const ids = quizzes.map((q) => q.id);
    const links =
      ids.length > 0
        ? await db
            .select()
            .from(officialQuizQuestion)
            .where(inArray(officialQuizQuestion.quizId, ids))
            .orderBy(asc(officialQuizQuestion.sortOrder))
        : [];

    const byQuiz = new Map<string, string[]>();
    for (const l of links) {
      const arr = byQuiz.get(l.quizId) ?? [];
      arr.push(l.questionId);
      byQuiz.set(l.quizId, arr);
    }

    return NextResponse.json({
      quizzes: quizzes.map((q) => ({
        ...q,
        questionIds: byQuiz.get(q.id) ?? [],
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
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

    if (
      body.isPublished &&
      foundQuestions.some((q) => !q.isPublished)
    ) {
      throw new DomainError(
        400,
        "Không thể xuất bản quiz có chứa câu hỏi đang ở trạng thái nháp."
      );
    }

    const quizId = newId("quiz");

    await db.transaction(async (tx) => {
      await tx.insert(officialQuiz).values({
        id: quizId,
        subjectId: body.subjectId,
        chapterId: body.chapterId || null,
        lessonId: body.lessonId || null,
        title: body.title,
        description: body.description,
        timeLimitMinutes: body.timeLimitMinutes ?? null,
        showAnswersMode: body.showAnswersMode,
        isPublished: body.isPublished,
        createdById: admin.id,
      });

      await tx.insert(officialQuizQuestion).values(
        uniqueQuestionIds.map((qId, idx) => ({
          id: newId("oqq"),
          quizId,
          questionId: qId,
          sortOrder: idx + 1,
        }))
      );
    });

    const [created] = await db
      .select()
      .from(officialQuiz)
      .where(eq(officialQuiz.id, quizId))
      .limit(1);

    return NextResponse.json(
      { quiz: { ...created, questionIds: uniqueQuestionIds } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { officialQuestion, officialQuestionOption } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { questionInputSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    await requireAdminApi();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId");

    const questions = subjectId
      ? await db
          .select()
          .from(officialQuestion)
          .where(eq(officialQuestion.subjectId, subjectId))
          .orderBy(desc(officialQuestion.updatedAt))
      : await db
          .select()
          .from(officialQuestion)
          .orderBy(desc(officialQuestion.updatedAt));

    const ids = questions.map((q) => q.id);
    const options =
      ids.length > 0
        ? await db
            .select()
            .from(officialQuestionOption)
            .where(inArray(officialQuestionOption.questionId, ids))
            .orderBy(asc(officialQuestionOption.sortOrder))
        : [];

    const optionsByQ = new Map<string, typeof options>();
    for (const opt of options) {
      const arr = optionsByQ.get(opt.questionId) ?? [];
      arr.push(opt);
      optionsByQ.set(opt.questionId, arr);
    }

    return NextResponse.json({
      questions: questions.map((q) => ({
        ...q,
        options: optionsByQ.get(q.id) ?? [],
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
    const body = questionInputSchema.parse(await req.json());
    const questionId = newId("oq");

    await db.transaction(async (tx) => {
      await tx.insert(officialQuestion).values({
        id: questionId,
        questionCode: body.questionCode || null,
        subjectId: body.subjectId,
        chapterId: body.chapterId || null,
        lessonId: body.lessonId || null,
        questionType: body.questionType,
        prompt: body.prompt,
        explanation: body.explanation,
        difficulty: body.difficulty,
        points: body.points,
        version: 1,
        isPublished: body.isPublished,
        createdById: admin.id,
      });

      await tx.insert(officialQuestionOption).values(
        body.options.map((opt, idx) => ({
          id: newId("oqo"),
          questionId,
          label: opt.label,
          isCorrect: opt.isCorrect,
          sortOrder: idx + 1,
        }))
      );
    });

    const [created] = await db
      .select()
      .from(officialQuestion)
      .where(eq(officialQuestion.id, questionId))
      .limit(1);
    const opts = await db
      .select()
      .from(officialQuestionOption)
      .where(eq(officialQuestionOption.questionId, questionId))
      .orderBy(asc(officialQuestionOption.sortOrder));

    return NextResponse.json(
      { question: { ...created, options: opts } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

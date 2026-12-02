import { NextResponse } from "next/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { personalQuestion, personalQuestionOption } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { questionInputSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId");

    const questions = await db
      .select()
      .from(personalQuestion)
      .where(
        subjectId
          ? and(
              eq(personalQuestion.userId, currentUser.id),
              eq(personalQuestion.subjectId, subjectId)
            )
          : eq(personalQuestion.userId, currentUser.id)
      )
      .orderBy(desc(personalQuestion.updatedAt));

    const ids = questions.map((q) => q.id);
    const options =
      ids.length > 0
        ? await db
            .select()
            .from(personalQuestionOption)
            .where(inArray(personalQuestionOption.questionId, ids))
            .orderBy(asc(personalQuestionOption.sortOrder))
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
    const currentUser = await requireUserApi();
    const body = questionInputSchema.parse(await req.json());
    const questionId = newId("pq");

    await db.transaction(async (tx) => {
      await tx.insert(personalQuestion).values({
        id: questionId,
        userId: currentUser.id,
        subjectId: body.subjectId,
        chapterId: body.chapterId || null,
        lessonId: body.lessonId || null,
        questionType: body.questionType,
        prompt: body.prompt,
        explanation: body.explanation,
        points: body.points,
        version: 1,
      });

      await tx.insert(personalQuestionOption).values(
        body.options.map((opt, idx) => ({
          id: newId("pqo"),
          questionId,
          label: opt.label,
          isCorrect: opt.isCorrect,
          sortOrder: idx + 1,
        }))
      );
    });

    const [created] = await db
      .select()
      .from(personalQuestion)
      .where(eq(personalQuestion.id, questionId))
      .limit(1);
    const opts = await db
      .select()
      .from(personalQuestionOption)
      .where(eq(personalQuestionOption.questionId, questionId))
      .orderBy(asc(personalQuestionOption.sortOrder));

    return NextResponse.json(
      { question: { ...created, options: opts } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

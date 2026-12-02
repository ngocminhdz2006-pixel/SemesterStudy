import { NextResponse } from "next/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  officialQuestion,
  personalQuestion,
  personalQuizSet,
  personalQuizSetItem,
} from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { personalQuizSetInputSchema } from "@/lib/validation";

export async function GET() {
  try {
    const currentUser = await requireUserApi();
    const sets = await db
      .select()
      .from(personalQuizSet)
      .where(eq(personalQuizSet.userId, currentUser.id))
      .orderBy(desc(personalQuizSet.updatedAt));

    const ids = sets.map((s) => s.id);
    const items =
      ids.length > 0
        ? await db
            .select()
            .from(personalQuizSetItem)
            .where(inArray(personalQuizSetItem.quizSetId, ids))
            .orderBy(asc(personalQuizSetItem.sortOrder))
        : [];

    const bySet = new Map<string, typeof items>();
    for (const item of items) {
      const arr = bySet.get(item.quizSetId) ?? [];
      arr.push(item);
      bySet.set(item.quizSetId, arr);
    }

    return NextResponse.json({
      quizSets: sets.map((s) => ({
        ...s,
        items: bySet.get(s.id) ?? [],
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = personalQuizSetInputSchema.parse(await req.json());

    const officialIds = body.items
      .filter((i) => i.sourceType === "OFFICIAL")
      .map((i) => i.questionId);
    const personalIds = body.items
      .filter((i) => i.sourceType === "PERSONAL")
      .map((i) => i.questionId);

    if (officialIds.length > 0) {
      const foundOfficial = await db
        .select({ id: officialQuestion.id })
        .from(officialQuestion)
        .where(
          and(
            inArray(officialQuestion.id, officialIds),
            eq(officialQuestion.isPublished, true)
          )
        );
      if (foundOfficial.length !== new Set(officialIds).size) {
        throw new DomainError(400, "Có câu hỏi chính thức không hợp lệ hoặc chưa xuất bản.");
      }
    }

    if (personalIds.length > 0) {
      const foundPersonal = await db
        .select({ id: personalQuestion.id })
        .from(personalQuestion)
        .where(
          and(
            inArray(personalQuestion.id, personalIds),
            eq(personalQuestion.userId, currentUser.id)
          )
        );
      if (foundPersonal.length !== new Set(personalIds).size) {
        throw new DomainError(403, "Có câu hỏi cá nhân không thuộc quyền sở hữu của bạn.");
      }
    }

    const setId = newId("pqs");
    await db.transaction(async (tx) => {
      await tx.insert(personalQuizSet).values({
        id: setId,
        userId: currentUser.id,
        subjectId: body.subjectId,
        title: body.title,
        description: body.description,
        mode: body.mode,
        timeLimitMinutes: body.timeLimitMinutes ?? null,
      });

      await tx.insert(personalQuizSetItem).values(
        body.items.map((item, idx) => ({
          id: newId("pqsi"),
          quizSetId: setId,
          sourceType: item.sourceType,
          officialQuestionId:
            item.sourceType === "OFFICIAL" ? item.questionId : null,
          personalQuestionId:
            item.sourceType === "PERSONAL" ? item.questionId : null,
          sortOrder: idx + 1,
        }))
      );
    });

    const [created] = await db
      .select()
      .from(personalQuizSet)
      .where(eq(personalQuizSet.id, setId))
      .limit(1);

    return NextResponse.json({ quizSet: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

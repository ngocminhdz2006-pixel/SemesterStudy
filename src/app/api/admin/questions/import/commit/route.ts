import { NextResponse } from "next/server";
import { isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { officialQuestion, officialQuestionOption } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";

const commitImportSchema = z.object({
  rows: z
    .array(
      z.object({
        questionCode: z.string().trim().max(40).nullable().optional(),
        subjectId: z.string().min(1),
        chapterId: z.string().nullable().optional(),
        questionType: z.enum(["SINGLE_CHOICE", "MULTI_CHOICE"]),
        prompt: z.string().trim().min(3).max(4000),
        explanation: z.string().trim().max(4000).default(""),
        difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
        points: z.number().int().min(1).max(100).default(1),
        options: z
          .array(
            z.object({
              label: z.string().trim().min(1).max(500),
              isCorrect: z.boolean(),
            })
          )
          .min(2)
          .max(8),
      })
    )
    .min(1)
    .max(500),
});

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
    const body = commitImportSchema.parse(await req.json());

    const existingRows = await db
      .select({ code: officialQuestion.questionCode })
      .from(officialQuestion)
      .where(isNotNull(officialQuestion.questionCode));
    const existingSet = new Set(
      existingRows
        .map((r) => r.code?.trim().toUpperCase())
        .filter((x): x is string => Boolean(x))
    );

    const seenInPayload = new Set<string>();
    for (const r of body.rows) {
      if (r.questionCode) {
        const up = r.questionCode.trim().toUpperCase();
        if (existingSet.has(up) || seenInPayload.has(up)) {
          throw new DomainError(
            400,
            `Mã câu hỏi '${r.questionCode}' bị trùng lặp hoặc đã tồn tại.`
          );
        }
        seenInPayload.add(up);
      }
      const correctCount = r.options.filter((o) => o.isCorrect).length;
      if (correctCount === 0) {
        throw new DomainError(400, "Mỗi câu hỏi nhập phải có ít nhất 1 đáp án đúng.");
      }
      if (r.questionType === "SINGLE_CHOICE" && correctCount !== 1) {
        throw new DomainError(
          400,
          "Câu hỏi SINGLE_CHOICE phải có đúng 1 đáp án đúng."
        );
      }
    }

    const insertedIds: string[] = [];

    await db.transaction(async (tx) => {
      for (const row of body.rows) {
        const qId = newId("oq");
        insertedIds.push(qId);
        await tx.insert(officialQuestion).values({
          id: qId,
          questionCode: row.questionCode || null,
          subjectId: row.subjectId,
          chapterId: row.chapterId || null,
          lessonId: null,
          questionType: row.questionType,
          prompt: row.prompt,
          explanation: row.explanation,
          difficulty: row.difficulty,
          points: row.points,
          version: 1,
          // Imported questions always enter as Draft so Admin reviews before publishing
          isPublished: false,
          createdById: admin.id,
        });

        await tx.insert(officialQuestionOption).values(
          row.options.map((opt, idx) => ({
            id: newId("oqo"),
            questionId: qId,
            label: opt.label,
            isCorrect: opt.isCorrect,
            sortOrder: idx + 1,
          }))
        );
      }
    });

    return NextResponse.json(
      { importedCount: insertedIds.length, insertedIds },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { lessonProgress } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";

const progressSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = progressSchema.parse(await req.json());

    const [existing] = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, currentUser.id),
          eq(lessonProgress.lessonId, body.lessonId)
        )
      )
      .limit(1);

    const now = new Date();
    if (existing) {
      const [updated] = await db
        .update(lessonProgress)
        .set({
          completed: body.completed,
          completedAt: body.completed ? now : null,
          lastViewedAt: now,
        })
        .where(eq(lessonProgress.id, existing.id))
        .returning();
      return NextResponse.json({ progress: updated });
    }

    const [created] = await db
      .insert(lessonProgress)
      .values({
        id: newId("prog"),
        userId: currentUser.id,
        lessonId: body.lessonId,
        completed: body.completed,
        completedAt: body.completed ? now : null,
        lastViewedAt: now,
      })
      .returning();

    return NextResponse.json({ progress: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

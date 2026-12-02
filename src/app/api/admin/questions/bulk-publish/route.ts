import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { officialQuestion } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";

const bulkPublishSchema = z.object({
  questionIds: z.array(z.string().min(1)).min(1),
  isPublished: z.boolean(),
});

export async function POST(req: Request) {
  try {
    await requireAdminApi();
    const body = bulkPublishSchema.parse(await req.json());

    const updated = await db
      .update(officialQuestion)
      .set({ isPublished: body.isPublished, updatedAt: new Date() })
      .where(inArray(officialQuestion.id, body.questionIds))
      .returning({ id: officialQuestion.id });

    return NextResponse.json({
      updatedCount: updated.length,
      isPublished: body.isPublished,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

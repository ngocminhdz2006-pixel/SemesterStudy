import { NextResponse } from "next/server";
import { db } from "@/db";
import { lesson } from "@/db/schema";
import { validateLessonPrimaryAttachment } from "@/lib/admin-lesson-helpers";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { lessonInputSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
    const body = lessonInputSchema.parse(await req.json());
    const primaryAttachmentId = await validateLessonPrimaryAttachment(
      body.chapterId,
      body.primaryAttachmentId
    );

    const [created] = await db
      .insert(lesson)
      .values({
        id: newId("lesson"),
        chapterId: body.chapterId,
        title: body.title,
        summary: body.summary,
        contentJson: body.contentJson,
        contentHtml: body.contentHtml,
        sortOrder: body.sortOrder,
        status: body.status,
        estimatedMinutes: body.estimatedMinutes,
        primaryAttachmentId: primaryAttachmentId ?? null,
        createdById: admin.id,
      })
      .returning();

    return NextResponse.json({ lesson: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lesson } from "@/db/schema";
import { validateLessonPrimaryAttachment } from "@/lib/admin-lesson-helpers";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { lessonInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = lessonInputSchema.partial().parse(await req.json());

    const [existing] = await db
      .select({ id: lesson.id, chapterId: lesson.chapterId })
      .from(lesson)
      .where(eq(lesson.id, id))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, "Không tìm thấy bài học.");
    }

    const targetChapterId = body.chapterId ?? existing.chapterId;
    if (body.primaryAttachmentId !== undefined) {
      await validateLessonPrimaryAttachment(
        targetChapterId,
        body.primaryAttachmentId
      );
    }

    const [updated] = await db
      .update(lesson)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(lesson.id, id))
      .returning();

    return NextResponse.json({ lesson: updated });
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
      .delete(lesson)
      .where(eq(lesson.id, id))
      .returning({ id: lesson.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy bài học.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

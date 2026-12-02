import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { attachment, chapter, lesson } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { deleteAttachmentObject } from "@/lib/storage";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  isPublished: z.boolean().optional(),
  lessonId: z.string().min(1).nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = patchSchema.parse(await req.json());

    const [existing] = await db
      .select()
      .from(attachment)
      .where(eq(attachment.id, id))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, "Không tìm thấy tài liệu.");
    }

    if (body.lessonId) {
      const [les] = await db
        .select({ id: lesson.id, chapterId: lesson.chapterId })
        .from(lesson)
        .where(eq(lesson.id, body.lessonId))
        .limit(1);
      if (!les) {
        throw new DomainError(404, "Không tìm thấy bài học được chọn.");
      }
      const [chap] = await db
        .select({ subjectId: chapter.subjectId })
        .from(chapter)
        .where(eq(chapter.id, les.chapterId))
        .limit(1);
      if (!chap || chap.subjectId !== existing.subjectId) {
        throw new DomainError(
          400,
          "Bài học được chọn không thuộc cùng môn học với tài liệu này."
        );
      }
    }

    const [updated] = await db
      .update(attachment)
      .set(body)
      .where(eq(attachment.id, id))
      .returning();

    return NextResponse.json({ attachment: updated });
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
      .delete(attachment)
      .where(eq(attachment.id, id))
      .returning();

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy tài liệu.");
    }

    await deleteAttachmentObject({
      storageKey: deleted.storageKey,
      storageDriver: deleted.storageDriver,
    });

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { personalAttachment } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { deleteAttachmentObject } from "@/lib/storage";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;

    const [deleted] = await db
      .delete(personalAttachment)
      .where(
        and(
          eq(personalAttachment.id, id),
          eq(personalAttachment.userId, currentUser.id)
        )
      )
      .returning();

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy tài liệu cá nhân.");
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

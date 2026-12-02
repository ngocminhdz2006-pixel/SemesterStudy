import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { chapter } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { chapterInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = chapterInputSchema.partial().parse(await req.json());

    const [updated] = await db
      .update(chapter)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(chapter.id, id))
      .returning();

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy chương.");
    }

    return NextResponse.json({ chapter: updated });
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
      .delete(chapter)
      .where(eq(chapter.id, id))
      .returning({ id: chapter.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy chương.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

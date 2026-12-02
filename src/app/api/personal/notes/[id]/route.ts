import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { studyNote } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { studyNoteInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const body = studyNoteInputSchema.partial().parse(await req.json());

    const [updated] = await db
      .update(studyNote)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(and(eq(studyNote.id, id), eq(studyNote.userId, currentUser.id)))
      .returning();

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy ghi chú.");
    }

    return NextResponse.json({ note: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;

    const [deleted] = await db
      .delete(studyNote)
      .where(and(eq(studyNote.id, id), eq(studyNote.userId, currentUser.id)))
      .returning({ id: studyNote.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy ghi chú.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

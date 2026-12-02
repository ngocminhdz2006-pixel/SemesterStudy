import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { personalQuizSet } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;

    const [deleted] = await db
      .delete(personalQuizSet)
      .where(
        and(
          eq(personalQuizSet.id, id),
          eq(personalQuizSet.userId, currentUser.id)
        )
      )
      .returning({ id: personalQuizSet.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy bộ đề cá nhân.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subject } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { subjectUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();
    const { id } = await params;
    const body = subjectUpdateSchema.parse(await req.json());

    const [updated] = await db
      .update(subject)
      .set({
        code: body.code,
        name: body.name,
        description: body.description,
        color: body.color,
        semesterLabel: body.semesterLabel,
        updatedAt: new Date(),
      })
      .where(eq(subject.id, id))
      .returning();

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy môn học.");
    }

    return NextResponse.json({ subject: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

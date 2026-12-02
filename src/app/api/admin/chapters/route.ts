import { NextResponse } from "next/server";
import { db } from "@/db";
import { chapter } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { chapterInputSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    await requireAdminApi();
    const body = chapterInputSchema.parse(await req.json());

    const [created] = await db
      .insert(chapter)
      .values({
        id: newId("chap"),
        subjectId: body.subjectId,
        title: body.title,
        description: body.description,
        sortOrder: body.sortOrder,
        isPublished: body.isPublished,
      })
      .returning();

    return NextResponse.json({ chapter: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

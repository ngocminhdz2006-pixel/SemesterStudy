import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { studyNote } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { studyNoteInputSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId");
    const lessonId = searchParams.get("lessonId");

    let notes = await db
      .select()
      .from(studyNote)
      .where(eq(studyNote.userId, currentUser.id))
      .orderBy(desc(studyNote.updatedAt));

    if (subjectId) {
      notes = notes.filter((n) => n.subjectId === subjectId);
    }
    if (lessonId) {
      notes = notes.filter((n) => n.lessonId === lessonId);
    }

    return NextResponse.json({ notes });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = studyNoteInputSchema.parse(await req.json());

    const [created] = await db
      .insert(studyNote)
      .values({
        id: newId("note"),
        userId: currentUser.id,
        subjectId: body.subjectId || null,
        chapterId: body.chapterId || null,
        lessonId: body.lessonId || null,
        title: body.title,
        content: body.content,
      })
      .returning();

    return NextResponse.json({ note: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

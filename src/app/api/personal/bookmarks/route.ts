import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bookmark, lesson } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";

const toggleBookmarkSchema = z.object({
  lessonId: z.string().min(1),
  subjectId: z.string().optional().nullable(),
  chapterId: z.string().optional().nullable(),
  note: z.string().trim().max(300).default(""),
});

export async function GET() {
  try {
    const currentUser = await requireUserApi();
    const rows = await db
      .select({
        id: bookmark.id,
        lessonId: bookmark.lessonId,
        subjectId: bookmark.subjectId,
        chapterId: bookmark.chapterId,
        note: bookmark.note,
        createdAt: bookmark.createdAt,
        lessonTitle: lesson.title,
      })
      .from(bookmark)
      .leftJoin(lesson, eq(bookmark.lessonId, lesson.id))
      .where(eq(bookmark.userId, currentUser.id))
      .orderBy(desc(bookmark.createdAt));

    return NextResponse.json({ bookmarks: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = toggleBookmarkSchema.parse(await req.json());

    const [existing] = await db
      .select()
      .from(bookmark)
      .where(
        and(
          eq(bookmark.userId, currentUser.id),
          eq(bookmark.lessonId, body.lessonId)
        )
      )
      .limit(1);

    if (existing) {
      await db.delete(bookmark).where(eq(bookmark.id, existing.id));
      return NextResponse.json({ bookmarked: false });
    }

    const [created] = await db
      .insert(bookmark)
      .values({
        id: newId("bmk"),
        userId: currentUser.id,
        lessonId: body.lessonId,
        subjectId: body.subjectId || null,
        chapterId: body.chapterId || null,
        note: body.note,
      })
      .returning();

    return NextResponse.json(
      { bookmarked: true, bookmark: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      throw new DomainError(400, "Thiếu id bookmark.");
    }
    await db
      .delete(bookmark)
      .where(and(eq(bookmark.id, id), eq(bookmark.userId, currentUser.id)));
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    return handleApiError(err);
  }
}

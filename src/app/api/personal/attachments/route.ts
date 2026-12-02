import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chapter, lesson, personalAttachment } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import {
  sanitizeFileName,
  storeAttachmentObject,
  validateUploadFile,
} from "@/lib/storage";
import { newId } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const { searchParams } = new URL(req.url);
    const lessonId = searchParams.get("lessonId");
    const subjectId = searchParams.get("subjectId");

    let rows = await db
      .select()
      .from(personalAttachment)
      .where(eq(personalAttachment.userId, currentUser.id))
      .orderBy(desc(personalAttachment.createdAt));

    if (lessonId) {
      rows = rows.filter((r) => r.lessonId === lessonId);
    }
    if (subjectId) {
      rows = rows.filter((r) => r.subjectId === subjectId);
    }

    return NextResponse.json({ attachments: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const formData = await req.formData();

    const file = formData.get("file");
    const subjectId = String(formData.get("subjectId") ?? "").trim();
    const lessonIdRaw = String(formData.get("lessonId") ?? "").trim();
    const titleRaw = String(formData.get("title") ?? "").trim();

    if (!subjectId) {
      throw new DomainError(400, "Thiếu thông tin môn học cho tài liệu cá nhân.");
    }
    if (!(file instanceof File)) {
      throw new DomainError(400, "Vui lòng chọn tệp hợp lệ để tải lên.");
    }

    if (lessonIdRaw) {
      const [les] = await db
        .select({
          id: lesson.id,
          status: lesson.status,
          chapterId: lesson.chapterId,
        })
        .from(lesson)
        .where(eq(lesson.id, lessonIdRaw))
        .limit(1);
      if (!les || (les.status !== "PUBLISHED" && currentUser.role !== "ADMIN")) {
        throw new DomainError(404, "Không tìm thấy bài học hợp lệ.");
      }
      const [chap] = await db
        .select({ subjectId: chapter.subjectId, isPublished: chapter.isPublished })
        .from(chapter)
        .where(eq(chapter.id, les.chapterId))
        .limit(1);
      if (
        !chap ||
        chap.subjectId !== subjectId ||
        (!chap.isPublished && currentUser.role !== "ADMIN")
      ) {
        throw new DomainError(400, "Bài học không thuộc môn học này.");
      }
    }

    validateUploadFile({
      type: file.type,
      size: file.size,
      name: file.name,
    });

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storeAttachmentObject({
      subjectId,
      fileName: file.name,
      mimeType: file.type,
      buffer,
      prefix: `personal/${sanitizeFileName(currentUser.id)}/${sanitizeFileName(subjectId)}`,
    });

    const [created] = await db
      .insert(personalAttachment)
      .values({
        id: newId("patt"),
        userId: currentUser.id,
        subjectId,
        lessonId: lessonIdRaw || null,
        title: titleRaw || file.name,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        storageKey: stored.storageKey,
        storageDriver: stored.storageDriver,
      })
      .returning();

    return NextResponse.json({ attachment: created }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Error &&
      !(err instanceof DomainError) &&
      err.name !== "HttpAuthError"
    ) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleApiError(err);
  }
}

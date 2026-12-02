import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { attachment } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";
import { storeAttachmentObject, validateUploadFile } from "@/lib/storage";
import { newId } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdminApi();
    const rows = await db
      .select()
      .from(attachment)
      .orderBy(desc(attachment.createdAt));
    return NextResponse.json({ attachments: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
    const formData = await req.formData();

    const file = formData.get("file");
    const subjectId = String(formData.get("subjectId") ?? "").trim();
    const lessonIdRaw = String(formData.get("lessonId") ?? "").trim();
    const titleRaw = String(formData.get("title") ?? "").trim();
    const isPublished = String(formData.get("isPublished") ?? "false") === "true";

    if (!subjectId) {
      throw new DomainError(400, "Vui lòng chọn môn học cho tài liệu.");
    }
    if (!(file instanceof File)) {
      throw new DomainError(400, "Vui lòng chọn tệp hợp lệ để tải lên.");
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
    });

    const [created] = await db
      .insert(attachment)
      .values({
        id: newId("attm"),
        subjectId,
        lessonId: lessonIdRaw || null,
        title: titleRaw || file.name,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        storageKey: stored.storageKey,
        storageDriver: stored.storageDriver,
        isPublished,
        uploadedById: admin.id,
      })
      .returning();

    return NextResponse.json({ attachment: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && !(err instanceof DomainError)) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleApiError(err);
  }
}

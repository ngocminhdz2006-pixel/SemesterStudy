import { NextResponse } from "next/server";
import { db } from "@/db";
import { attachment } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { importLessonFromBuffer } from "@/lib/lesson-importer";
import { requireAdminApi } from "@/lib/session";
import { storeAttachmentObject } from "@/lib/storage";
import { newId } from "@/lib/utils";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi();
    const formData = await req.formData();

    const file = formData.get("file");
    const subjectId = String(formData.get("subjectId") ?? "").trim();
    const lessonIdRaw = String(formData.get("lessonId") ?? "").trim();
    const alsoAttachOriginal =
      String(formData.get("alsoAttachOriginal") ?? "false") === "true";

    if (!(file instanceof File)) {
      throw new DomainError(400, "Vui lòng chọn tệp hợp lệ để trích xuất.");
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
      throw new DomainError(
        400,
        "Dung lượng tệp phải lớn hơn 0 và không vượt quá 15 MB."
      );
    }
    if (alsoAttachOriginal && !subjectId) {
      throw new DomainError(
        400,
        "Vui lòng chọn môn học trước khi lưu tệp gốc vào thư viện."
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await importLessonFromBuffer({
      buffer,
      fileName: file.name,
      mimeType: file.type,
    });

    let savedAttachment: {
      id: string;
      subjectId: string;
      lessonId: string | null;
      title: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      isPublished: boolean;
    } | null = null;

    if (alsoAttachOriginal) {
      const stored = await storeAttachmentObject({
        subjectId,
        fileName: file.name,
        mimeType: result.inferredMimeType,
        buffer,
      });

      const [created] = await db
        .insert(attachment)
        .values({
          id: newId("attm"),
          subjectId,
          lessonId: lessonIdRaw || null,
          title: result.suggestedTitle || file.name,
          fileName: file.name,
          mimeType: result.inferredMimeType,
          sizeBytes: file.size,
          storageKey: stored.storageKey,
          storageDriver: stored.storageDriver,
          // Always save imported original file as Draft until Admin reviews & publishes
          isPublished: false,
          uploadedById: admin.id,
        })
        .returning({
          id: attachment.id,
          subjectId: attachment.subjectId,
          lessonId: attachment.lessonId,
          title: attachment.title,
          fileName: attachment.fileName,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          isPublished: attachment.isPublished,
        });

      savedAttachment = created;
    }

    return NextResponse.json({
      format: result.format,
      html: result.html,
      suggestedTitle: result.suggestedTitle,
      warnings: result.warnings,
      stats: result.stats,
      attachment: savedAttachment,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

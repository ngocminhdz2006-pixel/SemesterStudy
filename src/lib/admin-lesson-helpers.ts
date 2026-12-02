import { eq } from "drizzle-orm";
import { db } from "@/db";
import { attachment, chapter } from "@/db/schema";
import { DomainError } from "@/lib/api-helpers";

/**
 * Validates that a lesson's optional primary PDF attachment exists, is a PDF,
 * and belongs to the same subject as the lesson's chapter.
 */
export async function validateLessonPrimaryAttachment(
  chapterId: string,
  primaryAttachmentId: string | null | undefined
): Promise<string | null | undefined> {
  if (primaryAttachmentId === undefined) return undefined;
  if (primaryAttachmentId === null) return null;

  const [chapterRow] = await db
    .select({ id: chapter.id, subjectId: chapter.subjectId })
    .from(chapter)
    .where(eq(chapter.id, chapterId))
    .limit(1);

  if (!chapterRow) {
    throw new DomainError(404, "Không tìm thấy chương của bài học.");
  }

  const [att] = await db
    .select({
      id: attachment.id,
      subjectId: attachment.subjectId,
      mimeType: attachment.mimeType,
    })
    .from(attachment)
    .where(eq(attachment.id, primaryAttachmentId))
    .limit(1);

  if (!att) {
    throw new DomainError(404, "Không tìm thấy tệp PDF chính đã chọn.");
  }
  if (att.subjectId !== chapterRow.subjectId) {
    throw new DomainError(
      400,
      "Tệp PDF chính phải thuộc cùng môn học với bài học."
    );
  }
  if (att.mimeType !== "application/pdf") {
    throw new DomainError(
      400,
      "Chỉ tệp định dạng PDF (application/pdf) mới có thể nhúng làm nội dung chính."
    );
  }

  return att.id;
}

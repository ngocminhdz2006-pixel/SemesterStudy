import { NextResponse } from "next/server";
import { asc, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { chapter, officialQuestion, subject } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { parseQuestionImportFile } from "@/lib/excel-questions";
import { requireAdminApi } from "@/lib/session";

const MAX_EXCEL_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    await requireAdminApi();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new DomainError(400, "Vui lòng chọn tệp .xlsx hoặc .csv để tải lên.");
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".csv")) {
      throw new DomainError(400, "Chỉ hỗ trợ định dạng .xlsx hoặc .csv.");
    }
    if (file.size <= 0 || file.size > MAX_EXCEL_BYTES) {
      throw new DomainError(400, "Dung lượng tệp Excel/CSV phải từ 1 byte đến 5 MB.");
    }

    const [subjects, chapters, existingCodes] = await Promise.all([
      db
        .select({ id: subject.id, code: subject.code, name: subject.name })
        .from(subject)
        .orderBy(asc(subject.sortOrder)),
      db
        .select({
          id: chapter.id,
          subjectId: chapter.subjectId,
          title: chapter.title,
        })
        .from(chapter),
      db
        .select({ code: officialQuestion.questionCode })
        .from(officialQuestion)
        .where(isNotNull(officialQuestion.questionCode)),
    ]);

    const buffer = Buffer.from(await file.arrayBuffer());
    let preview;
    try {
      preview = await parseQuestionImportFile(buffer, file.name, {
        subjects,
        chapters,
        existingQuestionCodes: existingCodes
          .map((r) => r.code)
          .filter((c): c is string => Boolean(c)),
      });
    } catch (parseErr) {
      throw new DomainError(
        400,
        parseErr instanceof Error
          ? parseErr.message
          : "Không thể đọc tệp Excel/CSV. Vui lòng kiểm tra lại định dạng tệp."
      );
    }

    return NextResponse.json(preview);
  } catch (err) {
    return handleApiError(err);
  }
}

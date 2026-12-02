import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { subject } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { buildQuestionTemplateBuffer } from "@/lib/excel-questions";
import { requireAdminApi } from "@/lib/session";

export async function GET() {
  try {
    await requireAdminApi();
    const subjects = await db
      .select({ id: subject.id, code: subject.code, name: subject.name })
      .from(subject)
      .orderBy(asc(subject.sortOrder));

    const buffer = await buildQuestionTemplateBuffer(subjects);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="my-learning-hub-question-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

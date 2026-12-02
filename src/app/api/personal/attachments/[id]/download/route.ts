import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { personalAttachment } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import {
  buildAttachmentResponseHeaders,
  readAttachmentObject,
} from "@/lib/storage";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const inline = new URL(req.url).searchParams.get("inline") === "1";

    // Strictly only owner can preview or download personal attachments
    const [fileRow] = await db
      .select()
      .from(personalAttachment)
      .where(
        and(
          eq(personalAttachment.id, id),
          eq(personalAttachment.userId, currentUser.id)
        )
      )
      .limit(1);

    if (!fileRow) {
      throw new DomainError(404, "Không tìm thấy tài liệu cá nhân.");
    }

    const buffer = await readAttachmentObject({
      storageKey: fileRow.storageKey,
      storageDriver: fileRow.storageDriver,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: buildAttachmentResponseHeaders({
        fileName: fileRow.fileName,
        mimeType: fileRow.mimeType,
        inline,
      }),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

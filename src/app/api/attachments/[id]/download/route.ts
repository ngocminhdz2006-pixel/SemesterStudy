import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { attachment } from "@/db/schema";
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

    const [fileRow] = await db
      .select()
      .from(attachment)
      .where(eq(attachment.id, id))
      .limit(1);

    if (!fileRow) {
      throw new DomainError(404, "Không tìm thấy tài liệu.");
    }

    // Never serve unpublished files to regular users
    if (!fileRow.isPublished && currentUser.role !== "ADMIN") {
      throw new DomainError(403, "Tài liệu này chưa được xuất bản.");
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

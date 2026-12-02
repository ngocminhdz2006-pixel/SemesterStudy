import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpAuthError } from "@/lib/session";

export class DomainError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof HttpAuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof DomainError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Dữ liệu đầu vào không hợp lệ.",
        issues: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }
  const refId = `err_${crypto.randomBytes(4).toString("hex")}`;
  console.error(`[API Error ${refId}]`, err);
  return NextResponse.json(
    {
      error: `Đã xảy ra lỗi hệ thống (mã tham chiếu: ${refId}). Vui lòng thử lại.`,
      referenceId: refId,
    },
    { status: 500 }
  );
}

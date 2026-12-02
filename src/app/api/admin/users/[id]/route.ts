import { NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { user } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";

const patchUserSchema = z.object({
  role: z.enum(["ADMIN", "USER"]).optional(),
  banned: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();
    const { id } = await params;
    const body = patchUserSchema.parse(await req.json());

    if (id === admin.id && (body.role === "USER" || body.banned === true)) {
      throw new DomainError(
        400,
        "Không thể tự hạ quyền hoặc tự khóa tài khoản đang đăng nhập."
      );
    }

    const [target] = await db
      .select({ id: user.id, role: user.role, banned: user.banned })
      .from(user)
      .where(eq(user.id, id))
      .limit(1);

    if (!target) {
      throw new DomainError(404, "Không tìm thấy tài khoản.");
    }

    const wouldRemoveActiveAdmin =
      target.role === "ADMIN" &&
      !target.banned &&
      (body.role === "USER" || body.banned === true);

    if (wouldRemoveActiveAdmin) {
      const [{ value: activeAdmins }] = await db
        .select({ value: count() })
        .from(user)
        .where(and(eq(user.role, "ADMIN"), eq(user.banned, false)));

      if (activeAdmins <= 1) {
        throw new DomainError(
          400,
          "Không thể hạ quyền hoặc khóa Admin cuối cùng của hệ thống."
        );
      }
    }

    const [updated] = await db
      .update(user)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(user.id, id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        createdAt: user.createdAt,
      });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

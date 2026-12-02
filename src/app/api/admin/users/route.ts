import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireAdminApi } from "@/lib/session";

export async function GET() {
  try {
    await requireAdminApi();
    // Minimal account governance fields only; never expose private study data
    const users = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt));

    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

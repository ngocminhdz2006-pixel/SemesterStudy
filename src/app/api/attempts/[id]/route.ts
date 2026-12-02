import { NextResponse } from "next/server";
import { db } from "@/db";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { getAttemptDetailForUser } from "@/services/quiz-service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const attempt = await getAttemptDetailForUser(db, currentUser.id, id);
    return NextResponse.json({ attempt });
  } catch (err) {
    return handleApiError(err);
  }
}

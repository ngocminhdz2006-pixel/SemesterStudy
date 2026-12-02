import { NextResponse } from "next/server";
import { db } from "@/db";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { submitAttemptInputSchema } from "@/lib/validation";
import { submitAssessmentAttempt } from "@/services/quiz-service";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const body = submitAttemptInputSchema.parse(await req.json());
    const attempt = await submitAssessmentAttempt(
      db,
      currentUser.id,
      id,
      body.answers
    );
    return NextResponse.json({ attempt });
  } catch (err) {
    return handleApiError(err);
  }
}

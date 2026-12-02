import { NextResponse } from "next/server";
import { db } from "@/db";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { startAttemptInputSchema } from "@/lib/validation";
import {
  listUserAttempts,
  startAssessmentAttempt,
} from "@/services/quiz-service";

export async function GET() {
  try {
    const currentUser = await requireUserApi();
    const attempts = await listUserAttempts(db, currentUser.id);
    return NextResponse.json({ attempts });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = startAttemptInputSchema.parse(await req.json());
    const attempt = await startAssessmentAttempt(db, currentUser.id, body);
    return NextResponse.json({ attempt }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

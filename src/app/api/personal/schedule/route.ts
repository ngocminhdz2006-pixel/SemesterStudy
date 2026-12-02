import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { personalScheduleEvent } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { newId } from "@/lib/utils";
import { scheduleEventInputSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const { searchParams } = new URL(req.url);
    const eventType = searchParams.get("eventType");

    const events = await db
      .select()
      .from(personalScheduleEvent)
      .where(
        eventType
          ? and(
              eq(personalScheduleEvent.userId, currentUser.id),
              eq(
                personalScheduleEvent.eventType,
                eventType as "SCHOOL_CLASS" | "EXAM" | "SELF_STUDY" | "OTHER"
              )
            )
          : eq(personalScheduleEvent.userId, currentUser.id)
      )
      .orderBy(asc(personalScheduleEvent.startAt));

    return NextResponse.json({ events });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = scheduleEventInputSchema.parse(await req.json());

    const [created] = await db
      .insert(personalScheduleEvent)
      .values({
        id: newId("evt"),
        userId: currentUser.id,
        subjectId: body.subjectId || null,
        title: body.title,
        eventType: body.eventType,
        startAt: body.startAt,
        endAt: body.endAt,
        allDay: body.allDay,
        location: body.location,
        description: body.description,
      })
      .returning();

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { personalScheduleEvent } from "@/db/schema";
import { DomainError, handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { scheduleEventInputSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;
    const body = scheduleEventInputSchema.parse(await req.json());

    const [updated] = await db
      .update(personalScheduleEvent)
      .set({
        subjectId: body.subjectId || null,
        title: body.title,
        eventType: body.eventType,
        startAt: body.startAt,
        endAt: body.endAt,
        allDay: body.allDay,
        location: body.location,
        description: body.description,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(personalScheduleEvent.id, id),
          eq(personalScheduleEvent.userId, currentUser.id)
        )
      )
      .returning();

    if (!updated) {
      throw new DomainError(404, "Không tìm thấy sự kiện lịch cá nhân.");
    }

    return NextResponse.json({ event: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await requireUserApi();
    const { id } = await params;

    const [deleted] = await db
      .delete(personalScheduleEvent)
      .where(
        and(
          eq(personalScheduleEvent.id, id),
          eq(personalScheduleEvent.userId, currentUser.id)
        )
      )
      .returning({ id: personalScheduleEvent.id });

    if (!deleted) {
      throw new DomainError(404, "Không tìm thấy sự kiện lịch cá nhân.");
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    return handleApiError(err);
  }
}

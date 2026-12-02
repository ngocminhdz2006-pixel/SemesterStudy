import { NextResponse } from "next/server";
import { and, asc, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notification, personalScheduleEvent } from "@/db/schema";
import { handleApiError } from "@/lib/api-helpers";
import { requireUserApi } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

const markReadSchema = z.object({
  notificationId: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  try {
    const currentUser = await requireUserApi();
    const now = new Date();
    const next48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const [storedNotifications, upcomingEvents] = await Promise.all([
      db
        .select()
        .from(notification)
        .where(eq(notification.userId, currentUser.id))
        .orderBy(desc(notification.createdAt))
        .limit(15),
      db
        .select()
        .from(personalScheduleEvent)
        .where(
          and(
            eq(personalScheduleEvent.userId, currentUser.id),
            gte(personalScheduleEvent.startAt, now),
            lte(personalScheduleEvent.startAt, next48h)
          )
        )
        .orderBy(asc(personalScheduleEvent.startAt))
        .limit(10),
    ]);

    const upcomingReminders = upcomingEvents.map((ev) => ({
      id: `upcoming_${ev.id}`,
      title: `Sắp diễn ra: ${ev.title}`,
      body: `${formatDateTime(ev.startAt)}${ev.location ? ` • ${ev.location}` : ""}`,
      kind: "SCHEDULE_REMINDER",
      readAt: null,
      createdAt: ev.startAt,
    }));

    return NextResponse.json({
      notifications: [...upcomingReminders, ...storedNotifications],
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await requireUserApi();
    const body = markReadSchema.parse(await req.json());
    const now = new Date();

    if (body.markAll) {
      await db
        .update(notification)
        .set({ readAt: now })
        .where(
          and(
            eq(notification.userId, currentUser.id),
            isNull(notification.readAt)
          )
        );
    } else if (body.notificationId) {
      await db
        .update(notification)
        .set({ readAt: now })
        .where(
          and(
            eq(notification.id, body.notificationId),
            eq(notification.userId, currentUser.id)
          )
        );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

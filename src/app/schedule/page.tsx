import { asc, eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PersonalCalendar } from "@/components/personal-calendar";
import { db, ensureDbReady } from "@/db";
import { personalScheduleEvent, subject } from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function SchedulePage() {
  const user = await requireUserPage();
  await ensureDbReady();

  const [subjects, events] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db
      .select()
      .from(personalScheduleEvent)
      .where(eq(personalScheduleEvent.userId, user.id))
      .orderBy(asc(personalScheduleEvent.startAt)),
  ]);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Lịch học & Ôn thi cá nhân
          </h1>
          <p className="text-sm text-slate-500">
            Tự nhập lịch học trên trường, lịch thi và phiên tự học của riêng
            bạn. Chỉ mình bạn có quyền xem và chỉnh sửa lịch này.
          </p>
        </div>

        <PersonalCalendar subjects={subjects} initialEvents={events} />
      </div>
    </AppShell>
  );
}

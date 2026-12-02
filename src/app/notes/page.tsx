import { asc, desc, eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { NotesBookmarksManager } from "@/components/notes-bookmarks-manager";
import { db, ensureDbReady } from "@/db";
import { bookmark, lesson, studyNote, subject } from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function NotesPage() {
  const user = await requireUserPage();
  await ensureDbReady();

  const [subjects, notes, bookmarks] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db
      .select()
      .from(studyNote)
      .where(eq(studyNote.userId, user.id))
      .orderBy(desc(studyNote.updatedAt)),
    db
      .select({
        id: bookmark.id,
        lessonId: bookmark.lessonId,
        subjectId: bookmark.subjectId,
        note: bookmark.note,
        lessonTitle: lesson.title,
        createdAt: bookmark.createdAt,
      })
      .from(bookmark)
      .leftJoin(lesson, eq(bookmark.lessonId, lesson.id))
      .where(eq(bookmark.userId, user.id))
      .orderBy(desc(bookmark.createdAt)),
  ]);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ghi chú & Bookmark cá nhân
          </h1>
          <p className="text-sm text-slate-500">
            Lưu trữ ghi chú học tập và các bài học cần xem lại. Dữ liệu này hoàn
            toàn riêng tư theo tài khoản của bạn.
          </p>
        </div>

        <NotesBookmarksManager
          subjects={subjects}
          initialNotes={notes}
          initialBookmarks={bookmarks}
        />
      </div>
    </AppShell>
  );
}

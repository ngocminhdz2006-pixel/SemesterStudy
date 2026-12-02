import { asc, desc } from "drizzle-orm";
import { AdminContentManager } from "@/components/admin-content-manager";
import { AppShell } from "@/components/app-shell";
import { db, ensureDbReady } from "@/db";
import { attachment, chapter, lesson, subject } from "@/db/schema";
import { requireAdminPage } from "@/lib/session";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const admin = await requireAdminPage();
  await ensureDbReady();
  const { subjectId } = await searchParams;

  const [subjects, chapters, lessons, attachments] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db.select().from(chapter).orderBy(asc(chapter.sortOrder)),
    db.select().from(lesson).orderBy(asc(lesson.sortOrder)),
    db
      .select({
        id: attachment.id,
        subjectId: attachment.subjectId,
        lessonId: attachment.lessonId,
        title: attachment.title,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        storageDriver: attachment.storageDriver,
        isPublished: attachment.isPublished,
      })
      .from(attachment)
      .orderBy(desc(attachment.createdAt)),
  ]);

  return (
    <AppShell user={admin}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản trị nội dung học thuật (Admin)
          </h1>
          <p className="text-sm text-slate-500">
            Cập nhật thông tin 5 môn cố định, biên soạn chương/bài học với
            Tiptap và quản lý thư viện tài liệu gốc.
          </p>
        </div>

        <AdminContentManager
          initialSubjects={subjects}
          initialChapters={chapters}
          initialLessons={lessons}
          initialAttachments={attachments}
          initialSubjectId={subjectId}
        />
      </div>
    </AppShell>
  );
}

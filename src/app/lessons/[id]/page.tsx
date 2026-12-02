import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, desc, eq, isNull, or } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { LessonReaderActions } from "@/components/lesson-reader-actions";
import { LessonWorkspace } from "@/components/lesson-workspace";
import { Badge } from "@/components/ui/badge";
import { db, ensureDbReady } from "@/db";
import {
  attachment,
  bookmark,
  chapter,
  lesson,
  lessonProgress,
  officialQuestion,
  officialQuiz,
  personalAttachment,
  personalQuestion,
  studyNote,
  subject,
} from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function LessonReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage();
  await ensureDbReady();
  const { id } = await params;

  const isAdmin = user.role === "ADMIN";

  const [les] = await db
    .select()
    .from(lesson)
    .where(eq(lesson.id, id))
    .limit(1);

  if (!les || (les.status !== "PUBLISHED" && !isAdmin)) {
    notFound();
  }

  const [chap] = await db
    .select()
    .from(chapter)
    .where(eq(chapter.id, les.chapterId))
    .limit(1);

  if (!chap || (!chap.isPublished && !isAdmin)) {
    notFound();
  }

  const [subj] = await db
    .select()
    .from(subject)
    .where(eq(subject.id, chap.subjectId))
    .limit(1);

  const [
    prog,
    bmk,
    officialAttachments,
    userPersonalAttachments,
    lessonNotes,
    [{ value: officialQuestionsCount }],
    [{ value: officialQuizzesCount }],
    userPersonalQuestions,
    primaryPdfResult,
  ] = await Promise.all([
    db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, user.id),
          eq(lessonProgress.lessonId, les.id)
        )
      )
      .limit(1),
    db
      .select()
      .from(bookmark)
      .where(and(eq(bookmark.userId, user.id), eq(bookmark.lessonId, les.id)))
      .limit(1),
    db
      .select({
        id: attachment.id,
        title: attachment.title,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        isPublished: attachment.isPublished,
      })
      .from(attachment)
      .where(
        isAdmin
          ? eq(attachment.lessonId, les.id)
          : and(eq(attachment.lessonId, les.id), eq(attachment.isPublished, true))
      )
      .orderBy(desc(attachment.createdAt)),
    db
      .select({
        id: personalAttachment.id,
        title: personalAttachment.title,
        fileName: personalAttachment.fileName,
        mimeType: personalAttachment.mimeType,
        sizeBytes: personalAttachment.sizeBytes,
      })
      .from(personalAttachment)
      .where(
        and(
          eq(personalAttachment.userId, user.id),
          eq(personalAttachment.lessonId, les.id)
        )
      )
      .orderBy(desc(personalAttachment.createdAt)),
    db
      .select({
        id: studyNote.id,
        title: studyNote.title,
        content: studyNote.content,
        updatedAt: studyNote.updatedAt,
      })
      .from(studyNote)
      .where(
        and(eq(studyNote.userId, user.id), eq(studyNote.lessonId, les.id))
      )
      .orderBy(desc(studyNote.updatedAt)),
    db
      .select({ value: count() })
      .from(officialQuestion)
      .where(
        and(
          or(
            eq(officialQuestion.lessonId, les.id),
            and(
              eq(officialQuestion.chapterId, chap.id),
              isNull(officialQuestion.lessonId)
            )
          ),
          eq(officialQuestion.isPublished, true)
        )
      ),
    db
      .select({ value: count() })
      .from(officialQuiz)
      .where(
        and(
          or(
            eq(officialQuiz.lessonId, les.id),
            and(
              eq(officialQuiz.chapterId, chap.id),
              isNull(officialQuiz.lessonId)
            )
          ),
          eq(officialQuiz.isPublished, true)
        )
      ),
    db
      .select({
        id: personalQuestion.id,
        prompt: personalQuestion.prompt,
        questionType: personalQuestion.questionType,
        points: personalQuestion.points,
      })
      .from(personalQuestion)
      .where(
        and(
          eq(personalQuestion.userId, user.id),
          eq(personalQuestion.lessonId, les.id)
        )
      )
      .orderBy(desc(personalQuestion.createdAt)),
    les.primaryAttachmentId
      ? db
          .select({
            id: attachment.id,
            title: attachment.title,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
            isPublished: attachment.isPublished,
          })
          .from(attachment)
          .where(
            isAdmin
              ? and(
                  eq(attachment.id, les.primaryAttachmentId),
                  eq(attachment.mimeType, "application/pdf")
                )
              : and(
                  eq(attachment.id, les.primaryAttachmentId),
                  eq(attachment.isPublished, true),
                  eq(attachment.mimeType, "application/pdf")
                )
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  return (
    <AppShell user={user}>
      <div className="space-y-6 pb-20 lg:pb-0">
        <div className="space-y-3">
          <Link
            href={`/subjects/${chap.subjectId}`}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {subj?.name || "Môn học"} / {chap.title}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{les.title}</h1>
            {les.status === "DRAFT" && <Badge variant="warning">Bản nháp</Badge>}
            <span className="text-xs text-slate-400">
              • ~{les.estimatedMinutes} phút đọc
            </span>
          </div>
          {les.summary && (
            <p className="max-w-3xl text-sm text-slate-600">{les.summary}</p>
          )}
          <LessonReaderActions
            lessonId={les.id}
            subjectId={chap.subjectId}
            chapterId={chap.id}
            lessonTitle={les.title}
            initialCompleted={Boolean(prog[0]?.completed)}
            initialBookmarked={Boolean(bmk[0])}
          />
        </div>

        <LessonWorkspace
          lessonId={les.id}
          subjectId={chap.subjectId}
          chapterId={chap.id}
          lessonTitle={les.title}
          lessonSummary={les.summary}
          contentHtml={les.contentHtml}
          isAdmin={isAdmin}
          initialNotes={lessonNotes}
          officialAttachments={officialAttachments}
          initialPersonalAttachments={userPersonalAttachments}
          primaryPdfAttachment={primaryPdfResult[0] ?? null}
          officialQuestionsCount={officialQuestionsCount}
          officialQuizzesCount={officialQuizzesCount}
          initialPersonalQuestions={userPersonalQuestions}
        />
      </div>
    </AppShell>
  );
}

import { asc, desc, eq, inArray } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PersonalQuestionsManager } from "@/components/personal-questions-manager";
import { db, ensureDbReady } from "@/db";
import {
  officialQuestion,
  personalQuestion,
  personalQuestionOption,
  personalQuizSet,
  personalQuizSetItem,
  subject,
} from "@/db/schema";
import { requireUserPage } from "@/lib/session";

export default async function PersonalQuestionsPage() {
  const user = await requireUserPage();
  await ensureDbReady();

  const [subjects, pQuestions, oQuestions, quizSets] = await Promise.all([
    db.select().from(subject).orderBy(asc(subject.sortOrder)),
    db
      .select()
      .from(personalQuestion)
      .where(eq(personalQuestion.userId, user.id))
      .orderBy(desc(personalQuestion.updatedAt)),
    db
      .select({
        id: officialQuestion.id,
        subjectId: officialQuestion.subjectId,
        prompt: officialQuestion.prompt,
      })
      .from(officialQuestion)
      .where(eq(officialQuestion.isPublished, true)),
    db
      .select()
      .from(personalQuizSet)
      .where(eq(personalQuizSet.userId, user.id))
      .orderBy(desc(personalQuizSet.updatedAt)),
  ]);

  const pIds = pQuestions.map((q) => q.id);
  const pOpts =
    pIds.length > 0
      ? await db
          .select()
          .from(personalQuestionOption)
          .where(inArray(personalQuestionOption.questionId, pIds))
          .orderBy(asc(personalQuestionOption.sortOrder))
      : [];

  const optsByQ = new Map<string, typeof pOpts>();
  for (const o of pOpts) {
    const arr = optsByQ.get(o.questionId) ?? [];
    arr.push(o);
    optsByQ.set(o.questionId, arr);
  }

  const setIds = quizSets.map((s) => s.id);
  const setItems =
    setIds.length > 0
      ? await db
          .select()
          .from(personalQuizSetItem)
          .where(inArray(personalQuizSetItem.quizSetId, setIds))
      : [];
  const countBySet = new Map<string, number>();
  for (const item of setItems) {
    countBySet.set(item.quizSetId, (countBySet.get(item.quizSetId) ?? 0) + 1);
  }

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ngân hàng câu hỏi & Bộ đề cá nhân
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý câu hỏi ôn tập riêng và tạo bộ đề kết hợp với ngân hàng
            chính thức.
          </p>
        </div>

        <PersonalQuestionsManager
          subjects={subjects}
          initialQuestions={pQuestions.map((q) => ({
            ...q,
            options: optsByQ.get(q.id) ?? [],
          }))}
          officialQuestions={oQuestions}
          initialQuizSets={quizSets.map((s) => ({
            ...s,
            itemsCount: countBySet.get(s.id) ?? 0,
          }))}
        />
      </div>
    </AppShell>
  );
}

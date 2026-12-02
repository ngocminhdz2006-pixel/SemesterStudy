import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import {
  assessmentAttempt,
  attemptAnswer,
  attemptQuestionSnapshot,
  officialQuestion,
  officialQuestionOption,
  officialQuiz,
  officialQuizQuestion,
  personalQuestion,
  personalQuestionOption,
  personalQuizSet,
  personalQuizSetItem,
  type QuestionSourceType,
  type QuestionType,
  type ShowAnswersMode,
  type SnapshotOption,
} from "@/db/schema";
import { DomainError } from "@/lib/api-helpers";
import { newId } from "@/lib/utils";

type StartAttemptInput =
  | { sourceKind: "OFFICIAL_QUIZ"; officialQuizId: string }
  | { sourceKind: "PERSONAL_SET"; personalQuizSetId: string }
  | {
      sourceKind: "PRACTICE_CUSTOM";
      subjectId: string;
      title: string;
      items: Array<{ sourceType: QuestionSourceType; questionId: string }>;
    };

interface PreparedQuestion {
  sourceType: QuestionSourceType;
  sourceQuestionId: string;
  sourceVersion: number;
  questionType: QuestionType;
  prompt: string;
  explanation: string;
  points: number;
  options: SnapshotOption[];
  correctOptionKeys: string[];
}

export interface SanitizedSnapshotQuestion {
  snapshotId: string;
  sortOrder: number;
  sourceType: QuestionSourceType;
  questionType: QuestionType;
  prompt: string;
  points: number;
  options: SnapshotOption[];
  selectedOptionKeys: string[];
  correctOptionKeys?: string[];
  explanation?: string;
  isCorrect?: boolean;
  pointsEarned?: number;
}

export interface AttemptDetailView {
  id: string;
  userId: string;
  subjectId: string | null;
  title: string;
  sourceKind: string;
  status: "IN_PROGRESS" | "SUBMITTED";
  showAnswersMode: ShowAnswersMode;
  startedAt: Date;
  submittedAt: Date | null;
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  questions: SanitizedSnapshotQuestion[];
}

function setsEqual(a: string[], b: string[]): boolean {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const item of sa) {
    if (!sb.has(item)) return false;
  }
  return true;
}

async function loadOfficialQuestionsMap(
  database: AppDatabase,
  ids: string[],
  requirePublished: boolean
) {
  if (ids.length === 0) return new Map<string, PreparedQuestion>();
  const uniqueIds = [...new Set(ids)];

  const rows = await database
    .select()
    .from(officialQuestion)
    .where(inArray(officialQuestion.id, uniqueIds));

  const optionRows = await database
    .select()
    .from(officialQuestionOption)
    .where(inArray(officialQuestionOption.questionId, uniqueIds))
    .orderBy(asc(officialQuestionOption.sortOrder));

  const optionsByQ = new Map<string, typeof optionRows>();
  for (const opt of optionRows) {
    const arr = optionsByQ.get(opt.questionId) ?? [];
    arr.push(opt);
    optionsByQ.set(opt.questionId, arr);
  }

  const map = new Map<string, PreparedQuestion>();
  for (const q of rows) {
    if (requirePublished && !q.isPublished) continue;
    const opts = optionsByQ.get(q.id) ?? [];
    if (opts.length < 2) continue;
    const snapshotOpts: SnapshotOption[] = opts.map((o, idx) => ({
      key: `opt_${idx + 1}`,
      label: o.label,
      sortOrder: o.sortOrder,
    }));
    const correctKeys = opts
      .map((o, idx) => (o.isCorrect ? `opt_${idx + 1}` : null))
      .filter((k): k is string => k !== null);

    map.set(q.id, {
      sourceType: "OFFICIAL",
      sourceQuestionId: q.id,
      sourceVersion: q.version,
      questionType: q.questionType,
      prompt: q.prompt,
      explanation: q.explanation,
      points: q.points,
      options: snapshotOpts,
      correctOptionKeys: correctKeys,
    });
  }
  return map;
}

async function loadPersonalQuestionsMap(
  database: AppDatabase,
  userId: string,
  ids: string[]
) {
  if (ids.length === 0) return new Map<string, PreparedQuestion>();
  const uniqueIds = [...new Set(ids)];

  // Strictly enforce userId ownership on personal questions
  const rows = await database
    .select()
    .from(personalQuestion)
    .where(
      and(
        inArray(personalQuestion.id, uniqueIds),
        eq(personalQuestion.userId, userId)
      )
    );

  const ownedIds = rows.map((r) => r.id);
  if (ownedIds.length === 0) return new Map<string, PreparedQuestion>();

  const optionRows = await database
    .select()
    .from(personalQuestionOption)
    .where(inArray(personalQuestionOption.questionId, ownedIds))
    .orderBy(asc(personalQuestionOption.sortOrder));

  const optionsByQ = new Map<string, typeof optionRows>();
  for (const opt of optionRows) {
    const arr = optionsByQ.get(opt.questionId) ?? [];
    arr.push(opt);
    optionsByQ.set(opt.questionId, arr);
  }

  const map = new Map<string, PreparedQuestion>();
  for (const q of rows) {
    const opts = optionsByQ.get(q.id) ?? [];
    if (opts.length < 2) continue;
    const snapshotOpts: SnapshotOption[] = opts.map((o, idx) => ({
      key: `opt_${idx + 1}`,
      label: o.label,
      sortOrder: o.sortOrder,
    }));
    const correctKeys = opts
      .map((o, idx) => (o.isCorrect ? `opt_${idx + 1}` : null))
      .filter((k): k is string => k !== null);

    map.set(q.id, {
      sourceType: "PERSONAL",
      sourceQuestionId: q.id,
      sourceVersion: q.version,
      questionType: q.questionType,
      prompt: q.prompt,
      explanation: q.explanation,
      points: q.points,
      options: snapshotOpts,
      correctOptionKeys: correctKeys,
    });
  }
  return map;
}

export async function startAssessmentAttempt(
  database: AppDatabase,
  userId: string,
  input: StartAttemptInput
): Promise<AttemptDetailView> {
  let subjectId: string | null = null;
  let title = "Bài luyện tập";
  let officialQuizId: string | null = null;
  let personalQuizSetId: string | null = null;
  let showAnswersMode: ShowAnswersMode = "AFTER_SUBMIT";
  let preparedList: PreparedQuestion[] = [];

  if (input.sourceKind === "OFFICIAL_QUIZ") {
    const [quiz] = await database
      .select()
      .from(officialQuiz)
      .where(eq(officialQuiz.id, input.officialQuizId))
      .limit(1);

    if (!quiz || !quiz.isPublished) {
      throw new DomainError(404, "Không tìm thấy bài quiz chính thức hoặc bài chưa xuất bản.");
    }

    subjectId = quiz.subjectId;
    title = quiz.title;
    officialQuizId = quiz.id;
    showAnswersMode = quiz.showAnswersMode;

    const links = await database
      .select()
      .from(officialQuizQuestion)
      .where(eq(officialQuizQuestion.quizId, quiz.id))
      .orderBy(asc(officialQuizQuestion.sortOrder));

    const qMap = await loadOfficialQuestionsMap(
      database,
      links.map((l) => l.questionId),
      true
    );

    preparedList = links
      .map((link) => {
        const base = qMap.get(link.questionId);
        if (!base) return null;
        return {
          ...base,
          points: link.pointsOverride ?? base.points,
        };
      })
      .filter((x): x is PreparedQuestion => x !== null);
  } else if (input.sourceKind === "PERSONAL_SET") {
    const [setRow] = await database
      .select()
      .from(personalQuizSet)
      .where(
        and(
          eq(personalQuizSet.id, input.personalQuizSetId),
          eq(personalQuizSet.userId, userId)
        )
      )
      .limit(1);

    if (!setRow) {
      throw new DomainError(404, "Không tìm thấy bộ đề cá nhân.");
    }

    subjectId = setRow.subjectId;
    title = setRow.title;
    personalQuizSetId = setRow.id;

    const items = await database
      .select()
      .from(personalQuizSetItem)
      .where(eq(personalQuizSetItem.quizSetId, setRow.id))
      .orderBy(asc(personalQuizSetItem.sortOrder));

    const officialIds = items
      .filter((i) => i.sourceType === "OFFICIAL" && i.officialQuestionId)
      .map((i) => i.officialQuestionId as string);
    const personalIds = items
      .filter((i) => i.sourceType === "PERSONAL" && i.personalQuestionId)
      .map((i) => i.personalQuestionId as string);

    const [oMap, pMap] = await Promise.all([
      loadOfficialQuestionsMap(database, officialIds, true),
      loadPersonalQuestionsMap(database, userId, personalIds),
    ]);

    preparedList = items
      .map((item) => {
        if (item.sourceType === "OFFICIAL" && item.officialQuestionId) {
          return oMap.get(item.officialQuestionId) ?? null;
        }
        if (item.sourceType === "PERSONAL" && item.personalQuestionId) {
          return pMap.get(item.personalQuestionId) ?? null;
        }
        return null;
      })
      .filter((x): x is PreparedQuestion => x !== null);
  } else {
    subjectId = input.subjectId;
    title = input.title;
    const officialIds = input.items
      .filter((i) => i.sourceType === "OFFICIAL")
      .map((i) => i.questionId);
    const personalIds = input.items
      .filter((i) => i.sourceType === "PERSONAL")
      .map((i) => i.questionId);

    const [oMap, pMap] = await Promise.all([
      loadOfficialQuestionsMap(database, officialIds, true),
      loadPersonalQuestionsMap(database, userId, personalIds),
    ]);

    for (const item of input.items) {
      const q =
        item.sourceType === "OFFICIAL"
          ? oMap.get(item.questionId)
          : pMap.get(item.questionId);
      if (!q) {
        throw new DomainError(
          403,
          "Một hoặc nhiều câu hỏi không tồn tại hoặc không thuộc quyền truy cập của bạn."
        );
      }
      preparedList.push(q);
    }
  }

  if (preparedList.length === 0) {
    throw new DomainError(400, "Bài làm phải có ít nhất 1 câu hỏi hợp lệ.");
  }

  const attemptId = newId("att");
  const maxScore = preparedList.reduce((acc, q) => acc + q.points, 0);

  await database.transaction(async (tx) => {
    await tx.insert(assessmentAttempt).values({
      id: attemptId,
      userId,
      subjectId,
      title,
      sourceKind: input.sourceKind,
      officialQuizId,
      personalQuizSetId,
      status: "IN_PROGRESS",
      showAnswersMode,
      startedAt: new Date(),
      score: 0,
      maxScore,
      correctCount: 0,
      totalQuestions: preparedList.length,
    });

    await tx.insert(attemptQuestionSnapshot).values(
      preparedList.map((q, index) => ({
        id: newId("snap"),
        attemptId,
        sortOrder: index + 1,
        sourceType: q.sourceType,
        sourceQuestionId: q.sourceQuestionId,
        sourceVersion: q.sourceVersion,
        questionType: q.questionType,
        promptSnapshot: q.prompt,
        explanationSnapshot: q.explanation,
        pointsSnapshot: q.points,
        optionsSnapshotJson: q.options,
        correctOptionKeysJson: q.correctOptionKeys,
      }))
    );
  });

  return getAttemptDetailForUser(database, userId, attemptId);
}

export async function submitAssessmentAttempt(
  database: AppDatabase,
  userId: string,
  attemptId: string,
  answersInput: Array<{ snapshotId: string; selectedOptionKeys: string[] }>
): Promise<AttemptDetailView> {
  const [attempt] = await database
    .select()
    .from(assessmentAttempt)
    .where(
      and(
        eq(assessmentAttempt.id, attemptId),
        eq(assessmentAttempt.userId, userId)
      )
    )
    .limit(1);

  if (!attempt) {
    throw new DomainError(404, "Không tìm thấy lượt làm bài.");
  }

  if (attempt.status === "SUBMITTED") {
    throw new DomainError(400, "Lượt làm bài này đã được nộp trước đó.");
  }

  const snapshots = await database
    .select()
    .from(attemptQuestionSnapshot)
    .where(eq(attemptQuestionSnapshot.attemptId, attemptId))
    .orderBy(asc(attemptQuestionSnapshot.sortOrder));

  const answersBySnapshotId = new Map<string, string[]>();
  for (const ans of answersInput) {
    answersBySnapshotId.set(ans.snapshotId, [...new Set(ans.selectedOptionKeys)]);
  }

  let totalScore = 0;
  let correctCount = 0;

  await database.transaction(async (tx) => {
    await tx.delete(attemptAnswer).where(eq(attemptAnswer.attemptId, attemptId));

    const answerRows = snapshots.map((snap) => {
      const validKeys = new Set(snap.optionsSnapshotJson.map((o) => o.key));
      const selected = (answersBySnapshotId.get(snap.id) ?? []).filter((k) =>
        validKeys.has(k)
      );
      const isCorrect =
        selected.length > 0 && setsEqual(selected, snap.correctOptionKeysJson);
      const pointsEarned = isCorrect ? snap.pointsSnapshot : 0;

      if (isCorrect) {
        correctCount += 1;
        totalScore += pointsEarned;
      }

      return {
        id: newId("ans"),
        attemptId,
        snapshotId: snap.id,
        selectedOptionKeysJson: selected,
        isCorrect,
        pointsEarned,
        answeredAt: new Date(),
      };
    });

    if (answerRows.length > 0) {
      await tx.insert(attemptAnswer).values(answerRows);
    }

    await tx
      .update(assessmentAttempt)
      .set({
        status: "SUBMITTED",
        submittedAt: new Date(),
        score: totalScore,
        correctCount,
      })
      .where(eq(assessmentAttempt.id, attemptId));
  });

  return getAttemptDetailForUser(database, userId, attemptId);
}

export async function getAttemptDetailForUser(
  database: AppDatabase,
  userId: string,
  attemptId: string
): Promise<AttemptDetailView> {
  const [attempt] = await database
    .select()
    .from(assessmentAttempt)
    .where(
      and(
        eq(assessmentAttempt.id, attemptId),
        eq(assessmentAttempt.userId, userId)
      )
    )
    .limit(1);

  if (!attempt) {
    throw new DomainError(404, "Không tìm thấy lượt làm bài.");
  }

  const snapshots = await database
    .select()
    .from(attemptQuestionSnapshot)
    .where(eq(attemptQuestionSnapshot.attemptId, attemptId))
    .orderBy(asc(attemptQuestionSnapshot.sortOrder));

  const answers = await database
    .select()
    .from(attemptAnswer)
    .where(eq(attemptAnswer.attemptId, attemptId));

  const answerMap = new Map(answers.map((a) => [a.snapshotId, a]));

  // Never leak answers before submission, and respect showAnswersMode after submission
  const canRevealAnswers =
    attempt.status === "SUBMITTED" && attempt.showAnswersMode === "AFTER_SUBMIT";

  const questions: SanitizedSnapshotQuestion[] = snapshots.map((snap) => {
    const ans = answerMap.get(snap.id);
    const base: SanitizedSnapshotQuestion = {
      snapshotId: snap.id,
      sortOrder: snap.sortOrder,
      sourceType: snap.sourceType,
      questionType: snap.questionType,
      prompt: snap.promptSnapshot,
      points: snap.pointsSnapshot,
      options: snap.optionsSnapshotJson,
      selectedOptionKeys: ans?.selectedOptionKeysJson ?? [],
    };

    if (attempt.status === "SUBMITTED") {
      base.isCorrect = ans?.isCorrect ?? false;
      base.pointsEarned = ans?.pointsEarned ?? 0;
    }

    if (canRevealAnswers) {
      base.correctOptionKeys = snap.correctOptionKeysJson;
      base.explanation = snap.explanationSnapshot;
    }

    return base;
  });

  return {
    id: attempt.id,
    userId: attempt.userId,
    subjectId: attempt.subjectId,
    title: attempt.title,
    sourceKind: attempt.sourceKind,
    status: attempt.status,
    showAnswersMode: attempt.showAnswersMode,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    score: attempt.score,
    maxScore: attempt.maxScore,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    questions,
  };
}

export async function listUserAttempts(database: AppDatabase, userId: string) {
  return database
    .select()
    .from(assessmentAttempt)
    .where(eq(assessmentAttempt.userId, userId))
    .orderBy(desc(assessmentAttempt.startedAt));
}

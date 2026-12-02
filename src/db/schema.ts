import {
  type AnyPgColumn,
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type UserRole = "ADMIN" | "USER";
export type LessonStatus = "DRAFT" | "PUBLISHED";
export type QuestionType = "SINGLE_CHOICE" | "MULTI_CHOICE";
export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";
export type ShowAnswersMode = "AFTER_SUBMIT" | "SCORE_ONLY";
export type ScheduleEventType = "SCHOOL_CLASS" | "EXAM" | "SELF_STUDY" | "OTHER";
export type QuestionSourceType = "OFFICIAL" | "PERSONAL";
export type QuizSetMode = "OFFICIAL" | "PERSONAL" | "MIXED";
export type AttemptSourceKind = "OFFICIAL_QUIZ" | "PERSONAL_SET" | "PRACTICE_CUSTOM";
export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED";
export type StorageDriver = "r2" | "local";

export interface SnapshotOption {
  key: string;
  label: string;
  sortOrder: number;
}

// ============================================================================
// 1. Authentication & Users (Better Auth compatible)
// ============================================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").$type<UserRole>().notNull().default("USER"),
  banned: boolean("banned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============================================================================
// 2. Shared Academic Content (Admin-managed, 5 fixed subjects)
// ============================================================================

export const subject = pgTable("subject", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#2563eb"),
  sortOrder: integer("sort_order").notNull(),
  semesterLabel: text("semester_label").notNull().default("Học kỳ hiện tại"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const chapter = pgTable("chapter", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(1),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const lesson = pgTable("lesson", {
  id: text("id").primaryKey(),
  chapterId: text("chapter_id")
    .notNull()
    .references(() => chapter.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  contentJson: jsonb("content_json").$type<Record<string, unknown>>().notNull(),
  contentHtml: text("content_html").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(1),
  status: text("status").$type<LessonStatus>().notNull().default("PUBLISHED"),
  estimatedMinutes: integer("estimated_minutes").notNull().default(20),
  primaryAttachmentId: text("primary_attachment_id").references(
    (): AnyPgColumn => attachment.id,
    { onDelete: "set null" }
  ),
  createdById: text("created_by_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const attachment = pgTable("attachment", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  storageDriver: text("storage_driver").$type<StorageDriver>().notNull().default("local"),
  isPublished: boolean("is_published").notNull().default(true),
  uploadedById: text("uploaded_by_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const officialQuestion = pgTable("official_question", {
  id: text("id").primaryKey(),
  questionCode: text("question_code"),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  chapterId: text("chapter_id").references(() => chapter.id, {
    onDelete: "set null",
  }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "set null",
  }),
  questionType: text("question_type")
    .$type<QuestionType>()
    .notNull()
    .default("SINGLE_CHOICE"),
  prompt: text("prompt").notNull(),
  explanation: text("explanation").notNull().default(""),
  difficulty: text("difficulty")
    .$type<DifficultyLevel>()
    .notNull()
    .default("MEDIUM"),
  points: integer("points").notNull().default(1),
  version: integer("version").notNull().default(1),
  isPublished: boolean("is_published").notNull().default(true),
  createdById: text("created_by_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const officialQuestionOption = pgTable("official_question_option", {
  id: text("id").primaryKey(),
  questionId: text("question_id")
    .notNull()
    .references(() => officialQuestion.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(1),
});

export const officialQuiz = pgTable("official_quiz", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  chapterId: text("chapter_id").references(() => chapter.id, {
    onDelete: "set null",
  }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  timeLimitMinutes: integer("time_limit_minutes"),
  showAnswersMode: text("show_answers_mode")
    .$type<ShowAnswersMode>()
    .notNull()
    .default("AFTER_SUBMIT"),
  isPublished: boolean("is_published").notNull().default(true),
  createdById: text("created_by_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const officialQuizQuestion = pgTable("official_quiz_question", {
  id: text("id").primaryKey(),
  quizId: text("quiz_id")
    .notNull()
    .references(() => officialQuiz.id, { onDelete: "cascade" }),
  questionId: text("question_id")
    .notNull()
    .references(() => officialQuestion.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(1),
  pointsOverride: integer("points_override"),
});

// ============================================================================
// 3. Personal User Data (Strictly isolated by userId)
// ============================================================================

export const personalScheduleEvent = pgTable("personal_schedule_event", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").references(() => subject.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  eventType: text("event_type")
    .$type<ScheduleEventType>()
    .notNull()
    .default("SELF_STUDY"),
  startAt: timestamp("start_at").notNull(),
  endAt: timestamp("end_at").notNull(),
  allDay: boolean("all_day").notNull().default(false),
  location: text("location").notNull().default(""),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const studyNote = pgTable("study_note", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").references(() => subject.id, {
    onDelete: "set null",
  }),
  chapterId: text("chapter_id").references(() => chapter.id, {
    onDelete: "set null",
  }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const bookmark = pgTable(
  "bookmark",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").references(() => subject.id, {
      onDelete: "set null",
    }),
    chapterId: text("chapter_id").references(() => chapter.id, {
      onDelete: "set null",
    }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lesson.id, { onDelete: "cascade" }),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("bookmark_user_lesson_idx").on(t.userId, t.lessonId)]
);

export const personalAttachment = pgTable("personal_attachment", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  storageDriver: text("storage_driver")
    .$type<StorageDriver>()
    .notNull()
    .default("local"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const personalQuestion = pgTable("personal_question", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  chapterId: text("chapter_id").references(() => chapter.id, {
    onDelete: "set null",
  }),
  lessonId: text("lesson_id").references(() => lesson.id, {
    onDelete: "set null",
  }),
  questionType: text("question_type")
    .$type<QuestionType>()
    .notNull()
    .default("SINGLE_CHOICE"),
  prompt: text("prompt").notNull(),
  explanation: text("explanation").notNull().default(""),
  points: integer("points").notNull().default(1),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const personalQuestionOption = pgTable("personal_question_option", {
  id: text("id").primaryKey(),
  questionId: text("question_id")
    .notNull()
    .references(() => personalQuestion.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(1),
});

export const personalQuizSet = pgTable("personal_quiz_set", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id")
    .notNull()
    .references(() => subject.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  mode: text("mode").$type<QuizSetMode>().notNull().default("MIXED"),
  timeLimitMinutes: integer("time_limit_minutes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const personalQuizSetItem = pgTable("personal_quiz_set_item", {
  id: text("id").primaryKey(),
  quizSetId: text("quiz_set_id")
    .notNull()
    .references(() => personalQuizSet.id, { onDelete: "cascade" }),
  sourceType: text("source_type").$type<QuestionSourceType>().notNull(),
  officialQuestionId: text("official_question_id").references(
    () => officialQuestion.id,
    { onDelete: "cascade" }
  ),
  personalQuestionId: text("personal_question_id").references(
    () => personalQuestion.id,
    { onDelete: "cascade" }
  ),
  sortOrder: integer("sort_order").notNull().default(1),
});

// ============================================================================
// 4. Assessment Attempts, Immutable Snapshots & Progress
// ============================================================================

export const assessmentAttempt = pgTable("assessment_attempt", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").references(() => subject.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  sourceKind: text("source_kind").$type<AttemptSourceKind>().notNull(),
  officialQuizId: text("official_quiz_id").references(() => officialQuiz.id, {
    onDelete: "set null",
  }),
  personalQuizSetId: text("personal_quiz_set_id").references(
    () => personalQuizSet.id,
    { onDelete: "set null" }
  ),
  status: text("status").$type<AttemptStatus>().notNull().default("IN_PROGRESS"),
  showAnswersMode: text("show_answers_mode")
    .$type<ShowAnswersMode>()
    .notNull()
    .default("AFTER_SUBMIT"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  submittedAt: timestamp("submitted_at"),
  score: integer("score").notNull().default(0),
  maxScore: integer("max_score").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  totalQuestions: integer("total_questions").notNull().default(0),
});

export const attemptQuestionSnapshot = pgTable("attempt_question_snapshot", {
  id: text("id").primaryKey(),
  attemptId: text("attempt_id")
    .notNull()
    .references(() => assessmentAttempt.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull(),
  sourceType: text("source_type").$type<QuestionSourceType>().notNull(),
  sourceQuestionId: text("source_question_id").notNull(),
  sourceVersion: integer("source_version").notNull().default(1),
  questionType: text("question_type").$type<QuestionType>().notNull(),
  promptSnapshot: text("prompt_snapshot").notNull(),
  explanationSnapshot: text("explanation_snapshot").notNull().default(""),
  pointsSnapshot: integer("points_snapshot").notNull().default(1),
  optionsSnapshotJson: jsonb("options_snapshot_json")
    .$type<SnapshotOption[]>()
    .notNull(),
  correctOptionKeysJson: jsonb("correct_option_keys_json")
    .$type<string[]>()
    .notNull(),
});

export const attemptAnswer = pgTable(
  "attempt_answer",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => assessmentAttempt.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id")
      .notNull()
      .references(() => attemptQuestionSnapshot.id, { onDelete: "cascade" }),
    selectedOptionKeysJson: jsonb("selected_option_keys_json")
      .$type<string[]>()
      .notNull(),
    isCorrect: boolean("is_correct").notNull().default(false),
    pointsEarned: integer("points_earned").notNull().default(0),
    answeredAt: timestamp("answered_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("attempt_answer_snapshot_idx").on(t.attemptId, t.snapshotId)]
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lesson.id, { onDelete: "cascade" }),
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at"),
    lastViewedAt: timestamp("last_viewed_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lesson_progress_user_lesson_idx").on(t.userId, t.lessonId)]
);

// ============================================================================
// 5. In-App Notifications
// ============================================================================

export const notification = pgTable("notification", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  kind: text("kind").notNull().default("SYSTEM"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

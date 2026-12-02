import { z } from "zod";

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const subjectUpdateSchema = z.object({
  code: z.string().trim().min(2).max(24),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  semesterLabel: z.string().trim().min(1).max(60).default("Học kỳ hiện tại"),
});

export const chapterInputSchema = z.object({
  subjectId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(""),
  sortOrder: z.coerce.number().int().min(1).max(999).default(1),
  isPublished: z.boolean().default(true),
});

export const lessonInputSchema = z.object({
  chapterId: z.string().min(1),
  title: z.string().trim().min(2).max(200),
  summary: z.string().trim().max(1000).default(""),
  contentJson: z.record(z.unknown()),
  contentHtml: z.string().default(""),
  sortOrder: z.coerce.number().int().min(1).max(999).default(1),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  estimatedMinutes: z.coerce.number().int().min(1).max(600).default(20),
  primaryAttachmentId: z.string().trim().min(1).nullable().optional(),
});

export const questionOptionSchema = z.object({
  label: z.string().trim().min(1).max(500),
  isCorrect: z.boolean(),
});

export const questionInputSchema = z
  .object({
    questionCode: z.string().trim().max(40).optional().nullable(),
    subjectId: z.string().min(1),
    chapterId: z.string().optional().nullable(),
    lessonId: z.string().optional().nullable(),
    questionType: z.enum(["SINGLE_CHOICE", "MULTI_CHOICE"]),
    prompt: z.string().trim().min(3).max(4000),
    explanation: z.string().trim().max(4000).default(""),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
    points: z.coerce.number().int().min(1).max(100).default(1),
    isPublished: z.boolean().default(false),
    options: z.array(questionOptionSchema).min(2).max(8),
  })
  .superRefine((data, ctx) => {
    const correctCount = data.options.filter((o) => o.isCorrect).length;
    if (correctCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cần ít nhất 1 đáp án đúng.",
        path: ["options"],
      });
    }
    if (data.questionType === "SINGLE_CHOICE" && correctCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Câu hỏi một đáp án phải có đúng 1 đáp án đúng.",
        path: ["options"],
      });
    }
  });

export const officialQuizInputSchema = z.object({
  subjectId: z.string().min(1),
  chapterId: z.string().optional().nullable(),
  lessonId: z.string().optional().nullable(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).default(""),
  timeLimitMinutes: z.coerce.number().int().min(1).max(300).optional().nullable(),
  showAnswersMode: z.enum(["AFTER_SUBMIT", "SCORE_ONLY"]).default("AFTER_SUBMIT"),
  isPublished: z.boolean().default(false),
  questionIds: z.array(z.string().min(1)).min(1),
});

export const scheduleEventInputSchema = z
  .object({
    subjectId: z.string().optional().nullable(),
    title: z.string().trim().min(2).max(160),
    eventType: z.enum(["SCHOOL_CLASS", "EXAM", "SELF_STUDY", "OTHER"]),
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    allDay: z.boolean().default(false),
    location: z.string().trim().max(200).default(""),
    description: z.string().trim().max(1000).default(""),
  })
  .refine((d) => d.endAt >= d.startAt, {
    message: "Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu.",
    path: ["endAt"],
  });

export const studyNoteInputSchema = z.object({
  subjectId: z.string().optional().nullable(),
  chapterId: z.string().optional().nullable(),
  lessonId: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
});

export const personalQuizSetInputSchema = z.object({
  subjectId: z.string().min(1),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).default(""),
  mode: z.enum(["OFFICIAL", "PERSONAL", "MIXED"]).default("MIXED"),
  timeLimitMinutes: z.coerce.number().int().min(1).max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        sourceType: z.enum(["OFFICIAL", "PERSONAL"]),
        questionId: z.string().min(1),
      })
    )
    .min(1),
});

export const startAttemptInputSchema = z.discriminatedUnion("sourceKind", [
  z.object({
    sourceKind: z.literal("OFFICIAL_QUIZ"),
    officialQuizId: z.string().min(1),
  }),
  z.object({
    sourceKind: z.literal("PERSONAL_SET"),
    personalQuizSetId: z.string().min(1),
  }),
  z.object({
    sourceKind: z.literal("PRACTICE_CUSTOM"),
    subjectId: z.string().min(1),
    title: z.string().trim().min(2).max(200).default("Bài luyện tập tự chọn"),
    items: z
      .array(
        z.object({
          sourceType: z.enum(["OFFICIAL", "PERSONAL"]),
          questionId: z.string().min(1),
        })
      )
      .min(1),
  }),
]);

export const submitAttemptInputSchema = z.object({
  answers: z.array(
    z.object({
      snapshotId: z.string().min(1),
      selectedOptionKeys: z.array(z.string()),
    })
  ),
});

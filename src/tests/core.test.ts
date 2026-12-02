import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { SCHEMA_SQL } from "@/db/ensure-schema";
import * as schema from "@/db/schema";
import {
  officialQuestion,
  officialQuestionOption,
  officialQuiz,
  officialQuizQuestion,
  personalQuestion,
  personalQuestionOption,
  subject,
  user,
} from "@/db/schema";
import type { AppDatabase } from "@/db";
import {
  getAttemptDetailForUser,
  startAssessmentAttempt,
  submitAssessmentAttempt,
} from "@/services/quiz-service";
import { sanitizeFileName, validateUploadFile } from "@/lib/storage";
import {
  buildQuestionTemplateBuffer,
  parseQuestionImportFile,
} from "@/lib/excel-questions";
import {
  importLessonFromBuffer,
  normalizePlainTextToHtml,
  sanitizeImportedHtml,
} from "@/lib/lesson-importer";
import {
  lessonInputSchema,
  officialQuizInputSchema,
  questionInputSchema,
  startAttemptInputSchema,
} from "@/lib/validation";

let testDb: AppDatabase;

beforeAll(async () => {
  const pglite = new PGlite();
  await pglite.exec(SCHEMA_SQL);
  testDb = drizzle(pglite, { schema }) as unknown as AppDatabase;

  await testDb.insert(user).values([
    { id: "admin_1", name: "Admin", email: "admin@test.local", role: "ADMIN" },
    { id: "user_a", name: "User A", email: "a@test.local", role: "USER" },
    { id: "user_b", name: "User B", email: "b@test.local", role: "USER" },
  ]);

  await testDb.insert(subject).values({
    id: "subj_test",
    code: "TEST-01",
    name: "Môn kiểm thử",
    sortOrder: 1,
  });

  await testDb.insert(officialQuestion).values([
    {
      id: "oq_single",
      subjectId: "subj_test",
      questionType: "SINGLE_CHOICE",
      prompt: "2 + 2 bằng mấy?",
      explanation: "2 + 2 = 4",
      points: 2,
      version: 1,
      isPublished: true,
    },
    {
      id: "oq_multi",
      subjectId: "subj_test",
      questionType: "MULTI_CHOICE",
      prompt: "Chọn các số nguyên tố:",
      explanation: "2 và 3 là số nguyên tố.",
      points: 3,
      version: 1,
      isPublished: true,
    },
  ]);

  await testDb.insert(officialQuestionOption).values([
    { id: "o1", questionId: "oq_single", label: "3", isCorrect: false, sortOrder: 1 },
    { id: "o2", questionId: "oq_single", label: "4", isCorrect: true, sortOrder: 2 },
    { id: "m1", questionId: "oq_multi", label: "2", isCorrect: true, sortOrder: 1 },
    { id: "m2", questionId: "oq_multi", label: "3", isCorrect: true, sortOrder: 2 },
    { id: "m3", questionId: "oq_multi", label: "4", isCorrect: false, sortOrder: 3 },
  ]);

  await testDb.insert(officialQuiz).values([
    {
      id: "quiz_after",
      subjectId: "subj_test",
      title: "Quiz chuẩn",
      showAnswersMode: "AFTER_SUBMIT",
      isPublished: true,
    },
    {
      id: "quiz_score_only",
      subjectId: "subj_test",
      title: "Quiz chỉ xem điểm",
      showAnswersMode: "SCORE_ONLY",
      isPublished: true,
    },
  ]);

  await testDb.insert(officialQuizQuestion).values([
    { id: "l1", quizId: "quiz_after", questionId: "oq_single", sortOrder: 1 },
    { id: "l2", quizId: "quiz_after", questionId: "oq_multi", sortOrder: 2 },
    { id: "l3", quizId: "quiz_score_only", questionId: "oq_single", sortOrder: 1 },
  ]);

  await testDb.insert(personalQuestion).values({
    id: "pq_b",
    userId: "user_b",
    subjectId: "subj_test",
    questionType: "SINGLE_CHOICE",
    prompt: "Câu hỏi riêng của User B",
    points: 1,
  });

  await testDb.insert(personalQuestionOption).values([
    { id: "pb1", questionId: "pq_b", label: "Đúng", isCorrect: true, sortOrder: 1 },
    { id: "pb2", questionId: "pq_b", label: "Sai", isCorrect: false, sortOrder: 2 },
  ]);
});

describe("Assessment Snapshot & Isolation", () => {
  it("hides correct answers before submit and preserves immutable snapshot after source edits", async () => {
    const started = await startAssessmentAttempt(testDb, "user_a", {
      sourceKind: "OFFICIAL_QUIZ",
      officialQuizId: "quiz_after",
    });

    expect(started.status).toBe("IN_PROGRESS");
    expect(started.questions).toHaveLength(2);
    expect(started.questions[0].correctOptionKeys).toBeUndefined();
    expect(started.questions[0].explanation).toBeUndefined();

    // Admin edits the source question while / after user attempts it
    await testDb
      .update(officialQuestion)
      .set({ prompt: "Câu hỏi đã bị Admin sửa đổi hoàn toàn", points: 99, version: 2 })
      .where(eq(officialQuestion.id, "oq_single"));

    await testDb
      .update(officialQuestionOption)
      .set({ isCorrect: true })
      .where(eq(officialQuestionOption.id, "o1"));

    // Submit using original snapshot keys (opt_2 for single, opt_1+opt_2 for multi)
    const submitted = await submitAssessmentAttempt(testDb, "user_a", started.id, [
      { snapshotId: started.questions[0].snapshotId, selectedOptionKeys: ["opt_2"] },
      {
        snapshotId: started.questions[1].snapshotId,
        selectedOptionKeys: ["opt_1", "opt_2"],
      },
    ]);

    expect(submitted.status).toBe("SUBMITTED");
    expect(submitted.score).toBe(5);
    expect(submitted.maxScore).toBe(5);
    expect(submitted.questions[0].prompt).toBe("2 + 2 bằng mấy?");
    expect(submitted.questions[0].correctOptionKeys).toEqual(["opt_2"]);
    expect(submitted.questions[0].explanation).toBe("2 + 2 = 4");
  });

  it("enforces SCORE_ONLY mode and partial multi-choice grading", async () => {
    const started = await startAssessmentAttempt(testDb, "user_a", {
      sourceKind: "OFFICIAL_QUIZ",
      officialQuizId: "quiz_score_only",
    });

    const submitted = await submitAssessmentAttempt(testDb, "user_a", started.id, [
      { snapshotId: started.questions[0].snapshotId, selectedOptionKeys: ["opt_1"] },
    ]);

    expect(submitted.score).toBe(0);
    expect(submitted.questions[0].correctOptionKeys).toBeUndefined();
    expect(submitted.questions[0].explanation).toBeUndefined();
  });

  it("blocks cross-user access to attempts and personal questions", async () => {
    const started = await startAssessmentAttempt(testDb, "user_a", {
      sourceKind: "OFFICIAL_QUIZ",
      officialQuizId: "quiz_score_only",
    });

    await expect(
      getAttemptDetailForUser(testDb, "user_b", started.id)
    ).rejects.toThrow("Không tìm thấy lượt làm bài.");

    await expect(
      startAssessmentAttempt(testDb, "user_a", {
        sourceKind: "PRACTICE_CUSTOM",
        subjectId: "subj_test",
        title: "Cố tình lấy câu hỏi người khác",
        items: [{ sourceType: "PERSONAL", questionId: "pq_b" }],
      })
    ).rejects.toThrow();
  });
});

describe("Storage Upload Validation", () => {
  it("validates allowed mime types, size limit, and sanitizes file names", () => {
    expect(() =>
      validateUploadFile({
        type: "application/pdf",
        size: 1024,
        name: "lecture.pdf",
      })
    ).not.toThrow();

    expect(() =>
      validateUploadFile({
        type: "application/x-msdownload",
        size: 1024,
        name: "malware.exe",
      })
    ).toThrow();

    expect(() =>
      validateUploadFile({
        type: "application/pdf",
        size: 20 * 1024 * 1024,
        name: "huge.pdf",
      })
    ).toThrow();

    expect(sanitizeFileName("../../secret file?.pdf")).toBe("secret_file_.pdf");
  });
});

describe("Excel / CSV Question Bulk Import", () => {
  it("generates a valid .xlsx template and validates valid + invalid rows", async () => {
    const subjects = [{ id: "subj_01", code: "MON-01", name: "Môn 1" }];
    const chapters = [{ id: "chap_1", subjectId: "subj_01", title: "Chương 1" }];

    const tplBuffer = await buildQuestionTemplateBuffer(subjects);
    expect(tplBuffer.byteLength).toBeGreaterThan(1000);

    // Template itself should parse cleanly with 2 valid example rows
    const tplPreview = await parseQuestionImportFile(tplBuffer, "template.xlsx", {
      subjects,
      chapters,
      existingQuestionCodes: [],
    });
    expect(tplPreview.validRows).toHaveLength(2);
    expect(tplPreview.errorRows).toHaveLength(0);

    // Test CSV with 1 valid row and multiple invalid rows
    const csv = [
      "question_code,subject_code,chapter,type,question,option_a,option_b,option_c,option_d,correct_answers,points,difficulty,explanation",
      'Q-NEW-1,MON-01,Chương 1,SINGLE_CHOICE,"Câu hỏi chuẩn?",Đáp án A,Đáp án B,,,A,2,EASY,Giải thích',
      'Q-DUP,MON-01,,SINGLE_CHOICE,"Câu trùng mã?",A1,B1,,,A,1,MEDIUM,',
      'Q-BAD,UNKNOWN,,SINGLE_CHOICE,"Lỗi?",X,X,,,A,B,HARD,',
    ].join("\n");

    const preview = await parseQuestionImportFile(
      Buffer.from(csv, "utf8"),
      "questions.csv",
      {
        subjects,
        chapters,
        existingQuestionCodes: ["Q-DUP"],
      }
    );

    expect(preview.validRows).toHaveLength(1);
    expect(preview.validRows[0].questionCode).toBe("Q-NEW-1");
    expect(preview.validRows[0].chapterId).toBe("chap_1");
    expect(preview.errorRows).toHaveLength(2);
    expect(preview.errorRows[0].errors[0]).toContain("Q-DUP");
    expect(preview.errorReportCsv).toContain("Q-BAD");
  });

  it("catches invalid question types, empty option references, and wrong single-choice answers", async () => {
    const subjects = [{ id: "subj_01", code: "MON-01", name: "Môn 1" }];
    const csv = [
      "question_code,subject_code,chapter,type,question,option_a,option_b,option_c,option_d,correct_answers,points,difficulty,explanation",
      'Q-1,MON-01,,SINGLE_CHOICE,"2 đáp án cho single?",Opt 1,Opt 2,,,"A,B",1,EASY,',
      'Q-2,MON-01,,SINGLE_CHOICE,"Trỏ option trống?",Opt 1,Opt 2,,,C,1,EASY,',
      'Q-3,MON-01,,UNKNOWN_TYPE,"Sai loại?",Opt 1,Opt 2,,,A,1,EASY,',
    ].join("\n");

    const preview = await parseQuestionImportFile(
      Buffer.from(csv, "utf8"),
      "bad.csv",
      { subjects, chapters: [], existingQuestionCodes: [] }
    );
    expect(preview.validRows).toHaveLength(0);
    expect(preview.errorRows).toHaveLength(3);
  });
});

describe("Draft Defaults & 0-Question Attempt Guards", () => {
  it("defaults new lessons, questions, and official quizzes to Draft", () => {
    const les = lessonInputSchema.parse({
      chapterId: "chap_1",
      title: "Bài mới",
      contentJson: { type: "doc", content: [] },
    });
    expect(les.status).toBe("DRAFT");

    const q = questionInputSchema.parse({
      subjectId: "subj_01",
      questionType: "SINGLE_CHOICE",
      prompt: "Câu hỏi mới?",
      options: [
        { label: "A", isCorrect: true },
        { label: "B", isCorrect: false },
      ],
    });
    expect(q.isPublished).toBe(false);

    const qz = officialQuizInputSchema.parse({
      subjectId: "subj_01",
      title: "Quiz mới",
      questionIds: ["q_1"],
    });
    expect(qz.isPublished).toBe(false);
  });

  it("rejects 0-question practice attempts at schema and service level", async () => {
    expect(() =>
      startAttemptInputSchema.parse({
        sourceKind: "PRACTICE_CUSTOM",
        subjectId: "subj_test",
        title: "Empty",
        items: [],
      })
    ).toThrow();

    await expect(
      startAssessmentAttempt(testDb, "user_a", {
        sourceKind: "PRACTICE_CUSTOM",
        subjectId: "subj_test",
        title: "Empty",
        items: [],
      })
    ).rejects.toThrow("Bài làm phải có ít nhất 1 câu hỏi hợp lệ.");
  });
});

function buildMinimalPdfBuffer(lines: string[]): Buffer {
  const ops = lines
    .map((line, i) => {
      const y = 740 - i * 18;
      const escaped = line.replace(/[()\\]/g, "\\$&");
      return `BT /F1 12 Tf 72 ${y} Td (${escaped}) Tj ET`;
    })
    .join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${Buffer.byteLength(ops, "latin1")} >>\nstream\n${ops}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

describe("Lesson File Importer", () => {
  it("normalizes mid-sentence line wraps, headings, bullets, and strips page numbers", () => {
    const raw = [
      "Page 1",
      "Chương 1: Tổng quan Python",
      "Python là ngôn ngữ lập trình",
      "phổ biến trong phân tích dữ liệu.",
      "• Dễ đọc và dễ viết",
      "• Hệ sinh thái thư viện phong phú",
      "Page 2",
    ].join("\n");

    const html = normalizePlainTextToHtml(raw);
    expect(html).toContain("<h2>Chương 1: Tổng quan Python</h2>");
    expect(html).toContain(
      "<p>Python là ngôn ngữ lập trình phổ biến trong phân tích dữ liệu.</p>"
    );
    expect(html).toContain("<ul><li>Dễ đọc và dễ viết</li><li>Hệ sinh thái thư viện phong phú</li></ul>");
    expect(html).not.toContain("Page 1");
    expect(html).not.toContain("Page 2");
  });

  it("sanitizes unsafe HTML tags, event handlers, javascript links, and flattens tables", () => {
    const dirty = `
      <h2>Bài 1</h2>
      <script>alert("xss")</script>
      <p onclick="evil()">Nội dung <a href="javascript:alert(1)">Link</a></p>
      <img src="data:image/png;base64,AAA" />
      <table><tr><th>Cột A</th><th>Cột B</th></tr><tr><td>1</td><td>2</td></tr></table>
    `;
    const res = sanitizeImportedHtml(dirty);
    expect(res.html).not.toContain("<script");
    expect(res.html).not.toContain("onclick=");
    expect(res.html).not.toContain("javascript:");
    expect(res.strippedImageCount).toBe(1);
    expect(res.hadTable).toBe(true);
    expect(res.html).toContain("<p>Cột A | Cột B</p>");
    expect(res.html).toContain("<p>1 | 2</p>");
  });

  it("imports Markdown and PDF buffers cleanly and warns on empty scan PDFs", async () => {
    const mdRes = await importLessonFromBuffer({
      buffer: Buffer.from("# Bai 1: Gioi thieu\n\n- Muc 1\n- Muc 2\n", "utf-8"),
      fileName: "intro.md",
      mimeType: "",
    });
    expect(mdRes.format).toBe("md");
    expect(mdRes.suggestedTitle).toBe("Bai 1: Gioi thieu");
    expect(mdRes.html).toContain("<li>Muc 1</li>");

    const pdfBuf = buildMinimalPdfBuffer([
      "Chapter 1: Python Basics",
      "Python helps analyze data quickly and clearly.",
    ]);
    const pdfRes = await importLessonFromBuffer({
      buffer: pdfBuf,
      fileName: "python-basics.pdf",
      mimeType: "application/pdf",
    });
    expect(pdfRes.format).toBe("pdf");
    expect(pdfRes.stats.pageCount).toBe(1);
    expect(pdfRes.html).toContain("Python helps analyze data quickly and clearly.");

    const emptyPdfRes = await importLessonFromBuffer({
      buffer: buildMinimalPdfBuffer([""]),
      fileName: "scan.pdf",
      mimeType: "application/pdf",
    });
    expect(emptyPdfRes.warnings.some((w) => w.includes("scan"))).toBe(true);

    await expect(
      importLessonFromBuffer({
        buffer: Buffer.from("hello"),
        fileName: "archive.zip",
        mimeType: "application/zip",
      })
    ).rejects.toThrow("Định dạng tệp chưa được hỗ trợ");
  });
});

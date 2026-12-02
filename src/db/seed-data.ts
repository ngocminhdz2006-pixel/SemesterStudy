import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  chapter,
  lesson,
  officialQuestion,
  officialQuestionOption,
  officialQuiz,
  officialQuizQuestion,
  personalScheduleEvent,
  studyNote,
  subject,
  user,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { newId } from "@/lib/utils";

const SAMPLE_SUBJECTS = [
  {
    id: "subj_01",
    code: "MON-01",
    name: "Môn học 1 — Cấu trúc dữ liệu & Giải thuật",
    description:
      "Danh mục môn học mẫu số 1. Admin có thể cập nhật tên, mã môn và học kỳ phù hợp với chương trình thực tế.",
    color: "#2563eb",
    sortOrder: 1,
    semesterLabel: "HK1 2026-2027",
  },
  {
    id: "subj_02",
    code: "MON-02",
    name: "Môn học 2 — Cơ sở dữ liệu",
    description:
      "Danh mục môn học mẫu số 2. Mô hình quan hệ, SQL, chuẩn hóa dữ liệu và giao dịch.",
    color: "#059669",
    sortOrder: 2,
    semesterLabel: "HK1 2026-2027",
  },
  {
    id: "subj_03",
    code: "MON-03",
    name: "Môn học 3 — Hệ điều hành",
    description:
      "Danh mục môn học mẫu số 3. Tiến trình, luồng, lập lịch CPU và quản lý bộ nhớ.",
    color: "#d97706",
    sortOrder: 3,
    semesterLabel: "HK1 2026-2027",
  },
  {
    id: "subj_04",
    code: "MON-04",
    name: "Môn học 4 — Mạng máy tính",
    description:
      "Danh mục môn học mẫu số 4. Mô hình OSI, TCP/IP, định tuyến và bảo mật cơ bản.",
    color: "#7c3aed",
    sortOrder: 4,
    semesterLabel: "HK1 2026-2027",
  },
  {
    id: "subj_05",
    code: "MON-05",
    name: "Môn học 5 — Công nghệ phần mềm",
    description:
      "Danh mục môn học mẫu số 5. Quy trình phát triển, kiến trúc, kiểm thử và bảo trì.",
    color: "#e11d48",
    sortOrder: 5,
    semesterLabel: "HK1 2026-2027",
  },
];

async function ensureSeedUser(params: {
  email: string;
  password: string;
  name: string;
  role: "ADMIN" | "USER";
}): Promise<string> {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, params.email))
    .limit(1);

  if (existing) {
    await db
      .update(user)
      .set({ role: params.role })
      .where(eq(user.id, existing.id));
    return existing.id;
  }

  const created = await auth.api.signUpEmail({
    body: {
      email: params.email,
      password: params.password,
      name: params.name,
    },
  });

  const userId = created.user.id;
  await db
    .update(user)
    .set({ role: params.role, emailVerified: true })
    .where(eq(user.id, userId));

  return userId;
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const [{ value: subjectCount }] = await db
    .select({ value: count() })
    .from(subject);

  if (subjectCount > 0) {
    return;
  }

  for (const s of SAMPLE_SUBJECTS) {
    await db.insert(subject).values(s).onConflictDoNothing();
  }

  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    // In production, never auto-seed default demo passwords/accounts at runtime.
    // Use explicit CLI `npm run db:seed` with strong SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD if needed.
    return;
  }

  const adminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim() || "admin@learninghub.local";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD?.trim() || "Admin123456!";
  const studentEmail =
    process.env.SEED_USER_EMAIL?.trim() || "student@learninghub.local";
  const studentPassword =
    process.env.SEED_USER_PASSWORD?.trim() || "Student123456!";

  const adminId = await ensureSeedUser({
    email: adminEmail,
    password: adminPassword,
    name: "Quản trị viên (Admin)",
    role: "ADMIN",
  });

  const studentId = await ensureSeedUser({
    email: studentEmail,
    password: studentPassword,
    name: "Sinh viên mẫu",
    role: "USER",
  });

  // Seed Chapter + Lesson + Questions + Quiz for Subject 1 & 2
  const chap1Id = "chap_01_01";
  const chap2Id = "chap_02_01";
  await db
    .insert(chapter)
    .values([
      {
        id: chap1Id,
        subjectId: "subj_01",
        title: "Chương 1: Độ phức tạp thuật toán & Mảng",
        description: "Phân tích Big-O, mảng động và danh sách liên kết.",
        sortOrder: 1,
        isPublished: true,
      },
      {
        id: chap2Id,
        subjectId: "subj_02",
        title: "Chương 1: Mô hình quan hệ & SQL cơ bản",
        description: "Khóa chính, khóa ngoại, truy vấn SELECT và JOIN.",
        sortOrder: 1,
        isPublished: true,
      },
    ])
    .onConflictDoNothing();

  const lesson1Id = "lesson_01_01";
  const lesson2Id = "lesson_02_01";

  const lesson1Json = {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "1. Ký hiệu tiệm cận Big-O" }],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Big-O mô tả tốc độ tăng trưởng cận trên của thời gian chạy hoặc bộ nhớ theo kích thước đầu vào n.",
          },
        ],
      },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "O(1): Truy cập phần tử mảng theo chỉ số." }],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "O(log n): Tìm kiếm nhị phân trên mảng đã sắp xếp." }],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "O(n log n): Merge Sort, Quick Sort trung bình." }],
              },
            ],
          },
        ],
      },
    ],
  };

  const lesson2Json = {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "1. Toàn vẹn thực thể và tham chiếu" }],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Khóa chính (Primary Key) xác định duy nhất mỗi bản ghi. Khóa ngoại (Foreign Key) đảm bảo liên kết hợp lệ giữa các bảng.",
          },
        ],
      },
    ],
  };

  await db
    .insert(lesson)
    .values([
      {
        id: lesson1Id,
        chapterId: chap1Id,
        title: "Bài 1: Đánh giá độ phức tạp Big-O",
        summary: "Nắm vững các mức độ phức tạp O(1), O(log n), O(n), O(n log n).",
        contentJson: lesson1Json,
        contentHtml:
          "<h2>1. Ký hiệu tiệm cận Big-O</h2><p>Big-O mô tả tốc độ tăng trưởng cận trên của thời gian chạy hoặc bộ nhớ theo kích thước đầu vào n.</p><ul><li>O(1): Truy cập phần tử mảng theo chỉ số.</li><li>O(log n): Tìm kiếm nhị phân trên mảng đã sắp xếp.</li><li>O(n log n): Merge Sort, Quick Sort trung bình.</li></ul>",
        sortOrder: 1,
        status: "PUBLISHED",
        estimatedMinutes: 25,
        createdById: adminId,
      },
      {
        id: lesson2Id,
        chapterId: chap2Id,
        title: "Bài 1: Khóa chính, khóa ngoại và chuẩn hóa",
        summary: "Thiết kế bảng quan hệ an toàn và tránh dư thừa dữ liệu.",
        contentJson: lesson2Json,
        contentHtml:
          "<h2>1. Toàn vẹn thực thể và tham chiếu</h2><p>Khóa chính (Primary Key) xác định duy nhất mỗi bản ghi. Khóa ngoại (Foreign Key) đảm bảo liên kết hợp lệ giữa các bảng.</p>",
        sortOrder: 1,
        status: "PUBLISHED",
        estimatedMinutes: 20,
        createdById: adminId,
      },
    ])
    .onConflictDoNothing();

  const q1Id = "oq_01";
  const q2Id = "oq_02";
  await db
    .insert(officialQuestion)
    .values([
      {
        id: q1Id,
        subjectId: "subj_01",
        chapterId: chap1Id,
        lessonId: lesson1Id,
        questionType: "SINGLE_CHOICE",
        prompt:
          "Độ phức tạp thời gian của thuật toán tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp kích thước n là bao nhiêu?",
        explanation:
          "Mỗi bước tìm kiếm nhị phân chia đôi không gian tìm kiếm, do đó số bước tối đa tỉ lệ với log2(n).",
        difficulty: "EASY",
        points: 2,
        version: 1,
        isPublished: true,
        createdById: adminId,
      },
      {
        id: q2Id,
        subjectId: "subj_01",
        chapterId: chap1Id,
        lessonId: lesson1Id,
        questionType: "MULTI_CHOICE",
        prompt:
          "Những thuật toán sắp xếp nào sau đây có độ phức tạp trung bình là O(n log n)? (Chọn nhiều đáp án)",
        explanation:
          "Merge Sort và Quick Sort đều đạt độ phức tạp trung bình O(n log n), trong khi Bubble Sort và Insertion Sort là O(n^2).",
        difficulty: "MEDIUM",
        points: 3,
        version: 1,
        isPublished: true,
        createdById: adminId,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(officialQuestionOption)
    .values([
      { id: "oqo_01_a", questionId: q1Id, label: "O(1)", isCorrect: false, sortOrder: 1 },
      { id: "oqo_01_b", questionId: q1Id, label: "O(log n)", isCorrect: true, sortOrder: 2 },
      { id: "oqo_01_c", questionId: q1Id, label: "O(n)", isCorrect: false, sortOrder: 3 },
      { id: "oqo_01_d", questionId: q1Id, label: "O(n^2)", isCorrect: false, sortOrder: 4 },
      { id: "oqo_02_a", questionId: q2Id, label: "Merge Sort", isCorrect: true, sortOrder: 1 },
      { id: "oqo_02_b", questionId: q2Id, label: "Bubble Sort", isCorrect: false, sortOrder: 2 },
      { id: "oqo_02_c", questionId: q2Id, label: "Quick Sort", isCorrect: true, sortOrder: 3 },
      { id: "oqo_02_d", questionId: q2Id, label: "Insertion Sort", isCorrect: false, sortOrder: 4 },
    ])
    .onConflictDoNothing();

  const quiz1Id = "quiz_01_01";
  await db
    .insert(officialQuiz)
    .values({
      id: quiz1Id,
      subjectId: "subj_01",
      chapterId: chap1Id,
      lessonId: lesson1Id,
      title: "Quiz kiểm tra Chương 1: Big-O & Thuật toán cơ bản",
      description: "Bài quiz chính thức gồm câu hỏi trắc nghiệm một lựa chọn và nhiều lựa chọn.",
      timeLimitMinutes: 15,
      showAnswersMode: "AFTER_SUBMIT",
      isPublished: true,
      createdById: adminId,
    })
    .onConflictDoNothing();

  await db
    .insert(officialQuizQuestion)
    .values([
      { id: "oqq_01", quizId: quiz1Id, questionId: q1Id, sortOrder: 1 },
      { id: "oqq_02", quizId: quiz1Id, questionId: q2Id, sortOrder: 2 },
    ])
    .onConflictDoNothing();

  // Sample personal events and notes for student
  const now = new Date();
  const tomorrowStart = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  tomorrowStart.setHours(8, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrowStart.getTime() + 2 * 60 * 60 * 1000);

  const reviewStart = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  reviewStart.setHours(19, 30, 0, 0);
  const reviewEnd = new Date(reviewStart.getTime() + 90 * 60 * 1000);

  await db
    .insert(personalScheduleEvent)
    .values([
      {
        id: newId("evt"),
        userId: studentId,
        subjectId: "subj_01",
        title: "Học trên lớp: Cấu trúc dữ liệu & Giải thuật",
        eventType: "SCHOOL_CLASS",
        startAt: tomorrowStart,
        endAt: tomorrowEnd,
        allDay: false,
        location: "Phòng A2-304",
        description: "Mang tài liệu chương 1.",
      },
      {
        id: newId("evt"),
        userId: studentId,
        subjectId: "subj_02",
        title: "Tự học & ôn tập SQL JOIN",
        eventType: "SELF_STUDY",
        startAt: reviewStart,
        endAt: reviewEnd,
        allDay: false,
        location: "Thư viện / Ở nhà",
        description: "Làm lại bài tập mô hình quan hệ.",
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(studyNote)
    .values({
      id: newId("note"),
      userId: studentId,
      subjectId: "subj_01",
      chapterId: chap1Id,
      lessonId: lesson1Id,
      title: "Ghi chú nhanh về Big-O",
      content:
        "Nhớ phân biệt trường hợp tốt nhất (Omega), trung bình (Theta) và xấu nhất (Big-O). Binary Search luôn yêu cầu mảng đã sắp xếp.",
    })
    .onConflictDoNothing();
}

import ExcelJS from "exceljs";
import type { DifficultyLevel, QuestionType } from "@/db/schema";

export const QUESTION_IMPORT_HEADERS = [
  "question_code",
  "subject_code",
  "chapter",
  "type",
  "question",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_answers",
  "points",
  "difficulty",
  "explanation",
] as const;

export interface ImportSubjectContext {
  id: string;
  code: string;
  name: string;
}

export interface ImportChapterContext {
  id: string;
  subjectId: string;
  title: string;
}

export interface ValidatedImportQuestion {
  rowNumber: number;
  questionCode: string | null;
  subjectId: string;
  subjectCode: string;
  chapterId: string | null;
  chapterTitle: string | null;
  questionType: QuestionType;
  prompt: string;
  options: Array<{ label: string; isCorrect: boolean }>;
  points: number;
  difficulty: DifficultyLevel;
  explanation: string;
}

export interface ImportErrorRow {
  rowNumber: number;
  questionCode: string;
  errors: string[];
}

export interface QuestionImportPreviewResult {
  totalRows: number;
  validRows: ValidatedImportQuestion[];
  errorRows: ImportErrorRow[];
  errorReportCsv: string;
}

export async function buildQuestionTemplateBuffer(
  subjects: ImportSubjectContext[]
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Questions");

  ws.addRow([...QUESTION_IMPORT_HEADERS]);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true };

  const firstCode = subjects[0]?.code || "MON-01";
  const secondCode = subjects[1]?.code || firstCode;

  ws.addRow([
    "Q-DEMO-001",
    firstCode,
    "",
    "SINGLE_CHOICE",
    "Độ phức tạp của truy cập phần tử mảng theo chỉ số là gì?",
    "O(1)",
    "O(log n)",
    "O(n)",
    "O(n^2)",
    "A",
    1,
    "EASY",
    "Truy cập phần tử mảng qua chỉ số thực hiện trong thời gian hằng số.",
  ]);

  ws.addRow([
    "Q-DEMO-002",
    secondCode,
    "",
    "MULTI_CHOICE",
    "Những yếu tố nào thuộc mô hình quan hệ? (Chọn nhiều đáp án)",
    "Bảng (Relation)",
    "Khóa chính (Primary Key)",
    "Con trỏ thanh ghi CPU",
    "Khóa ngoại (Foreign Key)",
    "A,B,D",
    2,
    "MEDIUM",
    "Bảng, khóa chính và khóa ngoại là thành phần cốt lõi của CSDL quan hệ.",
  ]);

  ws.columns.forEach((col, i) => {
    col.width = i === 4 || i === 12 ? 38 : 18;
  });

  const guide = wb.addWorksheet("Huong_dan");
  guide.addRow(["Cột", "Bắt buộc", "Quy tắc / Giá trị hợp lệ"]);
  guide.getRow(1).font = { bold: true };
  guide.addRow(["question_code", "Không", "Mã câu hỏi duy nhất (ví dụ: Q-001)"]);
  guide.addRow([
    "subject_code",
    "Có",
    `Mã môn học hiện có: ${subjects.map((s) => s.code).join(", ")}`,
  ]);
  guide.addRow(["chapter", "Không", "Tên chương khớp chính xác trong môn (hoặc để trống)"]);
  guide.addRow(["type", "Có", "SINGLE_CHOICE (hoặc 1) / MULTI_CHOICE (hoặc nhieu)"]);
  guide.addRow(["question", "Có", "Nội dung câu hỏi"]);
  guide.addRow(["option_a .. option_d", "A, B bắt buộc", "Tối thiểu 2 lựa chọn, không trùng lặp"]);
  guide.addRow(["correct_answers", "Có", "Chữ cái đáp án đúng: A hoặc A,C"]);
  guide.addRow(["points", "Không", "Số nguyên >= 1 (mặc định 1)"]);
  guide.addRow(["difficulty", "Không", "EASY / MEDIUM / HARD (mặc định MEDIUM)"]);
  guide.addRow(["explanation", "Không", "Giải thích đáp án"]);
  guide.columns.forEach((col, i) => {
    col.width = i === 2 ? 56 : 22;
  });

  const arrBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}

function normalizeText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && "text" in (v as Record<string, unknown>)) {
    return String((v as { text: unknown }).text ?? "").trim();
  }
  return String(v).trim();
}

function normalizeQuestionType(raw: string): QuestionType | null {
  const val = raw.trim().toUpperCase();
  if (
    val === "SINGLE_CHOICE" ||
    val === "SINGLE" ||
    val === "1" ||
    val === "ONE" ||
    val === "MOT_DAP_AN"
  ) {
    return "SINGLE_CHOICE";
  }
  if (
    val === "MULTI_CHOICE" ||
    val === "MULTI" ||
    val === "MULTIPLE" ||
    val === "NHIEU" ||
    val === "NHIEU_DAP_AN"
  ) {
    return "MULTI_CHOICE";
  }
  return null;
}

function normalizeDifficulty(raw: string): DifficultyLevel | null {
  if (!raw.trim()) return "MEDIUM";
  const val = raw
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (val === "EASY" || val === "DE") return "EASY";
  if (val === "MEDIUM" || val === "TRUNG BINH" || val === "TB") return "MEDIUM";
  if (val === "HARD" || val === "KHO") return "HARD";
  return null;
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;
  const text = csvText.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }
  return rows;
}

async function readSpreadsheetRows(
  buffer: Buffer,
  fileName: string
): Promise<string[][]> {
  if (fileName.toLowerCase().endsWith(".csv")) {
    return parseCsvRows(buffer.toString("utf8"));
  }
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  } catch {
    throw new Error(
      "Tệp Excel bị hỏng hoặc không đúng định dạng .xlsx. Vui lòng dùng tệp mẫu chuẩn và thử lại."
    );
  }
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const rows: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const vals: string[] = [];
    for (let col = 1; col <= Math.max(row.cellCount, QUESTION_IMPORT_HEADERS.length); col++) {
      vals.push(normalizeText(row.getCell(col).value));
    }
    rows.push(vals);
  });
  return rows;
}

export function buildErrorReportCsv(errorRows: ImportErrorRow[]): string {
  const lines = ["row_number,question_code,errors"];
  for (const row of errorRows) {
    const escapedCode = `"${row.questionCode.replace(/"/g, '""')}"`;
    const escapedErr = `"${row.errors.join("; ").replace(/"/g, '""')}"`;
    lines.push(`${row.rowNumber},${escapedCode},${escapedErr}`);
  }
  return "\uFEFF" + lines.join("\n");
}

export async function parseQuestionImportFile(
  buffer: Buffer,
  fileName: string,
  context: {
    subjects: ImportSubjectContext[];
    chapters: ImportChapterContext[];
    existingQuestionCodes: string[];
  }
): Promise<QuestionImportPreviewResult> {
  const rawRows = await readSpreadsheetRows(buffer, fileName);
  if (rawRows.length < 2) {
    return {
      totalRows: 0,
      validRows: [],
      errorRows: [
        {
          rowNumber: 1,
          questionCode: "",
          errors: ["Tệp không có dữ liệu câu hỏi (cần dòng tiêu đề và ít nhất 1 dòng dữ liệu)."],
        },
      ],
      errorReportCsv: buildErrorReportCsv([
        {
          rowNumber: 1,
          questionCode: "",
          errors: ["Tệp không có dữ liệu câu hỏi."],
        },
      ]),
    };
  }

  const headerMap = new Map<string, number>();
  rawRows[0].forEach((h, idx) => {
    const key = h.trim().toLowerCase();
    if (key) headerMap.set(key, idx);
  });

  const missingHeaders = ["subject_code", "type", "question", "option_a", "option_b", "correct_answers"].filter(
    (reqCol) => !headerMap.has(reqCol)
  );
  if (missingHeaders.length > 0) {
    const errRow: ImportErrorRow = {
      rowNumber: 1,
      questionCode: "",
      errors: [`Thiếu cột bắt buộc trong dòng tiêu đề: ${missingHeaders.join(", ")}`],
    };
    return {
      totalRows: 0,
      validRows: [],
      errorRows: [errRow],
      errorReportCsv: buildErrorReportCsv([errRow]),
    };
  }

  const subjectByCode = new Map(
    context.subjects.map((s) => [s.code.trim().toUpperCase(), s])
  );
  const existingCodes = new Set(
    context.existingQuestionCodes
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean)
  );
  const seenFileCodes = new Set<string>();

  const validRows: ValidatedImportQuestion[] = [];
  const errorRows: ImportErrorRow[] = [];

  const getVal = (row: string[], col: string) => {
    const idx = headerMap.get(col);
    return idx !== undefined ? (row[idx] ?? "").trim() : "";
  };

  for (let i = 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    const rowNumber = i + 1;
    if (row.every((c) => c.trim() === "")) continue;

    const errors: string[] = [];
    const questionCode = getVal(row, "question_code");
    const subjectCodeRaw = getVal(row, "subject_code");
    const chapterRaw = getVal(row, "chapter");
    const typeRaw = getVal(row, "type");
    const prompt = getVal(row, "question");
    const optLabels = [
      { key: "A", label: getVal(row, "option_a") },
      { key: "B", label: getVal(row, "option_b") },
      { key: "C", label: getVal(row, "option_c") },
      { key: "D", label: getVal(row, "option_d") },
    ];
    const correctRaw = getVal(row, "correct_answers");
    const pointsRaw = getVal(row, "points");
    const difficultyRaw = getVal(row, "difficulty");
    const explanation = getVal(row, "explanation");

    if (questionCode) {
      const upperCode = questionCode.toUpperCase();
      if (seenFileCodes.has(upperCode)) {
        errors.push(`Mã câu hỏi '${questionCode}' bị lặp trong tệp.`);
      } else if (existingCodes.has(upperCode)) {
        errors.push(`Mã câu hỏi '${questionCode}' đã tồn tại trong ngân hàng câu hỏi.`);
      }
      seenFileCodes.add(upperCode);
    }

    const subj = subjectByCode.get(subjectCodeRaw.toUpperCase());
    if (!subjectCodeRaw) {
      errors.push("Thiếu mã môn học (subject_code).");
    } else if (!subj) {
      errors.push(`Mã môn học '${subjectCodeRaw}' không tồn tại.`);
    }

    let matchedChapterId: string | null = null;
    if (chapterRaw && subj) {
      const foundChap = context.chapters.find(
        (c) =>
          c.subjectId === subj.id &&
          c.title.trim().toLowerCase() === chapterRaw.toLowerCase()
      );
      if (!foundChap) {
        errors.push(
          `Không tìm thấy chương '${chapterRaw}' thuộc môn ${subj.code}.`
        );
      } else {
        matchedChapterId = foundChap.id;
      }
    }

    const qType = normalizeQuestionType(typeRaw);
    if (!typeRaw || !qType) {
      errors.push(
        `Kiểu câu hỏi '${typeRaw || "(trống)"}' không hợp lệ (dùng SINGLE_CHOICE hoặc MULTI_CHOICE).`
      );
    }

    if (!prompt || prompt.length < 3) {
      errors.push("Nội dung câu hỏi phải có ít nhất 3 ký tự.");
    }

    const populatedOptions = optLabels.filter((o) => o.label.length > 0);
    if (populatedOptions.length < 2) {
      errors.push("Cần ít nhất 2 lựa chọn hợp lệ (option_a, option_b).");
    }

    const seenOptTexts = new Set<string>();
    for (const opt of populatedOptions) {
      const norm = opt.label.toLowerCase();
      if (seenOptTexts.has(norm)) {
        errors.push(`Lựa chọn '${opt.label}' bị trùng lặp.`);
        break;
      }
      seenOptTexts.add(norm);
    }

    const answerTokens = correctRaw
      .split(/[,\s;|]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);
    const uniqueAnswers = [...new Set(answerTokens)];
    const validKeySet = new Set(populatedOptions.map((o) => o.key));

    if (uniqueAnswers.length === 0) {
      errors.push("Thiếu đáp án đúng (correct_answers).");
    } else {
      for (const ans of uniqueAnswers) {
        if (!["A", "B", "C", "D"].includes(ans)) {
          errors.push(`Đáp án '${ans}' không hợp lệ (chỉ dùng A, B, C, D).`);
        } else if (!validKeySet.has(ans)) {
          errors.push(`Đáp án '${ans}' trỏ tới lựa chọn đang bị để trống.`);
        }
      }
      if (qType === "SINGLE_CHOICE" && uniqueAnswers.length !== 1) {
        errors.push("Câu hỏi SINGLE_CHOICE phải có đúng 1 đáp án đúng.");
      }
    }

    let points = 1;
    if (pointsRaw) {
      const parsed = Number(pointsRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        errors.push("Điểm (points) phải là số nguyên từ 1 đến 100.");
      } else {
        points = parsed;
      }
    }

    const difficulty = normalizeDifficulty(difficultyRaw);
    if (!difficulty) {
      errors.push(
        `Độ khó '${difficultyRaw}' không hợp lệ (dùng EASY, MEDIUM hoặc HARD).`
      );
    }

    if (errors.length > 0 || !subj || !qType || !difficulty) {
      errorRows.push({
        rowNumber,
        questionCode,
        errors,
      });
    } else {
      validRows.push({
        rowNumber,
        questionCode: questionCode || null,
        subjectId: subj.id,
        subjectCode: subj.code,
        chapterId: matchedChapterId,
        chapterTitle: chapterRaw || null,
        questionType: qType,
        prompt,
        options: populatedOptions.map((o) => ({
          label: o.label,
          isCorrect: uniqueAnswers.includes(o.key),
        })),
        points,
        difficulty,
        explanation,
      });
    }
  }

  return {
    totalRows: validRows.length + errorRows.length,
    validRows,
    errorRows,
    errorReportCsv: buildErrorReportCsv(errorRows),
  };
}

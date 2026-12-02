"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type { ValidatedImportQuestion } from "@/lib/excel-questions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";

interface SubjectRow {
  id: string;
  code: string;
  name: string;
}

interface ChapterRow {
  id: string;
  subjectId: string;
  title: string;
}

interface LessonRow {
  id: string;
  chapterId: string;
  title: string;
}

interface OfficialQuestionRow {
  id: string;
  questionCode: string | null;
  subjectId: string;
  chapterId: string | null;
  lessonId: string | null;
  questionType: "SINGLE_CHOICE" | "MULTI_CHOICE";
  prompt: string;
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  points: number;
  version: number;
  isPublished: boolean;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
}

interface OfficialQuizRow {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  timeLimitMinutes: number | null;
  showAnswersMode: "AFTER_SUBMIT" | "SCORE_ONLY";
  isPublished: boolean;
  questionIds: string[];
}

interface ImportPreviewState {
  totalRows: number;
  validRows: ValidatedImportQuestion[];
  errorRows: Array<{ rowNumber: number; questionCode: string; errors: string[] }>;
  errorReportCsv: string;
}

export function AdminQuestionsManager({
  subjects,
  chapters,
  lessons,
  initialQuestions,
  initialQuizzes,
  initialSubjectId,
}: {
  subjects: SubjectRow[];
  chapters: ChapterRow[];
  lessons: LessonRow[];
  initialQuestions: OfficialQuestionRow[];
  initialQuizzes: OfficialQuizRow[];
  initialSubjectId?: string;
}) {
  const router = useRouter();
  const defaultSubj =
    initialSubjectId && subjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : subjects[0]?.id ?? "";

  const [questions, setQuestions] = useState(initialQuestions);
  const [quizzes, setQuizzes] = useState(initialQuizzes);

  // Excel import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [previewResult, setPreviewResult] = useState<ImportPreviewState | null>(
    null
  );
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Single question form
  const [questionCode, setQuestionCode] = useState("");
  const [subjectId, setSubjectId] = useState(defaultSubj);
  const [chapterId, setChapterId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [questionType, setQuestionType] = useState<"SINGLE_CHOICE" | "MULTI_CHOICE">(
    "SINGLE_CHOICE"
  );
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [points, setPoints] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState([
    { label: "", isCorrect: true },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
  ]);
  const [qError, setQError] = useState<string | null>(null);
  const [qSuccess, setQSuccess] = useState<string | null>(null);
  const [qSaving, setQSaving] = useState(false);

  // Quiz creation form & question filter
  const [quizSubjectId, setQuizSubjectId] = useState(defaultSubj);
  const [quizChapterFilter, setQuizChapterFilter] = useState("ALL");
  const [quizDiffFilter, setQuizDiffFilter] = useState("ALL");
  const [quizStatusFilter, setQuizStatusFilter] = useState("PUBLISHED");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDesc, setQuizDesc] = useState("");
  const [quizTime, setQuizTime] = useState("15");
  const [showAnswersMode, setShowAnswersMode] = useState<
    "AFTER_SUBMIT" | "SCORE_ONLY"
  >("AFTER_SUBMIT");
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizSuccess, setQuizSuccess] = useState<string | null>(null);
  const [quizSaving, setQuizSaving] = useState(false);

  // Bank list filter & bulk publish
  const [bankSubjectFilter, setBankSubjectFilter] = useState("ALL");
  const [bankStatusFilter, setBankStatusFilter] = useState("ALL");
  const [bankSearch, setBankSearch] = useState("");
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);

  async function handlePreviewImport(e: React.FormEvent) {
    e.preventDefault();
    setImportError(null);
    setImportMessage(null);
    if (!importFile) {
      setImportError("Vui lòng chọn tệp .xlsx hoặc .csv để xem trước.");
      return;
    }
    setPreviewing(true);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      const res = await fetch("/api/admin/questions/import/preview", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "Không thể đọc tệp Excel/CSV.");
        return;
      }
      setPreviewResult(data);
    } catch {
      setImportError("Lỗi kết nối khi kiểm tra tệp.");
    } finally {
      setPreviewing(false);
    }
  }

  async function handleCommitImport() {
    if (!previewResult || previewResult.validRows.length === 0) return;
    setImportError(null);
    setImportMessage(null);
    setCommitting(true);
    try {
      const res = await fetch("/api/admin/questions/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: previewResult.validRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "Không thể nhập câu hỏi.");
        return;
      }
      setImportMessage(
        `Đã nhập ${data.importedCount} câu hỏi ở trạng thái NHÁP. Hãy rà soát và xuất bản bên dưới.`
      );
      setPreviewResult(null);
      setImportFile(null);
      const refreshed = await fetch("/api/admin/questions");
      if (refreshed.ok) {
        const refData = await refreshed.json();
        setQuestions(refData.questions);
      }
      router.refresh();
    } catch {
      setImportError("Lỗi kết nối khi lưu câu hỏi nhập từ Excel.");
    } finally {
      setCommitting(false);
    }
  }

  function downloadErrorReport() {
    if (!previewResult?.errorReportCsv) return;
    const blob = new Blob([previewResult.errorReportCsv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bao-cao-loi-nhap-cau-hoi.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function bulkTogglePublish(ids: string[], publish: boolean) {
    if (ids.length === 0) return;
    const res = await fetch("/api/admin/questions/bulk-publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionIds: ids, isPublished: publish }),
    });
    if (res.ok) {
      setQuestions((prev) =>
        prev.map((q) =>
          ids.includes(q.id) ? { ...q, isPublished: publish } : q
        )
      );
      setSelectedDraftIds([]);
      router.refresh();
    }
  }

  async function submitQuestionWithPublish(publishNow: boolean) {
    setQError(null);
    setQSuccess(null);
    if (
      publishNow &&
      !window.confirm(
        "Xuất bản câu hỏi này? Học viên sẽ có thể thấy trong ngân hàng luyện tập."
      )
    ) {
      return;
    }
    setQSaving(true);
    try {
      const cleanedOptions = options.filter((o) => o.label.trim().length > 0);
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionCode: questionCode || null,
          subjectId,
          chapterId: chapterId || null,
          lessonId: lessonId || null,
          questionType,
          difficulty,
          points,
          prompt,
          explanation,
          isPublished: publishNow,
          options: cleanedOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQError(
          data.issues?.[0]?.message || data.error || "Không thể tạo câu hỏi."
        );
        return;
      }
      setQuestions((prev) => [data.question, ...prev]);
      setQuestionCode("");
      setPrompt("");
      setExplanation("");
      setOptions([
        { label: "", isCorrect: true },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
      ]);
      setQSuccess(
        publishNow
          ? "Đã lưu và xuất bản câu hỏi cho User."
          : "Đã lưu câu hỏi ở trạng thái Nháp."
      );
      router.refresh();
    } finally {
      setQSaving(false);
    }
  }

  async function linkQuestionToLesson(qId: string, nextLessonId: string) {
    const res = await fetch(`/api/admin/questions/${qId}/link`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: nextLessonId || null }),
    });
    if (res.ok) {
      const data = await res.json();
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === qId
            ? {
                ...q,
                chapterId: data.question.chapterId,
                lessonId: data.question.lessonId,
              }
            : q
        )
      );
      router.refresh();
    }
  }

  async function deleteQuestion(id: string) {
    const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      setSelectedQuestionIds((prev) => prev.filter((x) => x !== id));
      router.refresh();
    }
  }

  async function submitQuizWithPublish(publishNow: boolean) {
    setQuizError(null);
    setQuizSuccess(null);
    if (!quizTitle.trim() || quizTitle.trim().length < 2) {
      setQuizError("Tên bài quiz phải có ít nhất 2 ký tự.");
      return;
    }
    if (selectedQuestionIds.length === 0) {
      setQuizError("Hãy chọn ít nhất 1 câu hỏi chính thức.");
      return;
    }
    const selectedRows = questions.filter((q) =>
      selectedQuestionIds.includes(q.id)
    );
    if (publishNow && selectedRows.some((q) => !q.isPublished)) {
      setQuizError(
        "Không thể xuất bản quiz vì có câu hỏi đang ở trạng thái Nháp. Hãy xuất bản câu hỏi trước hoặc chọn Lưu quiz nháp."
      );
      return;
    }
    if (
      publishNow &&
      !window.confirm(
        "Xuất bản quiz này? Học viên sẽ thấy và có thể làm bài ngay."
      )
    ) {
      return;
    }

    setQuizSaving(true);
    try {
      const res = await fetch("/api/admin/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: quizSubjectId,
          title: quizTitle,
          description: quizDesc,
          timeLimitMinutes: quizTime ? Number(quizTime) : null,
          showAnswersMode,
          isPublished: publishNow,
          questionIds: selectedQuestionIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizError(data.error || "Không thể tạo bài quiz.");
        return;
      }
      setQuizzes((prev) => [data.quiz, ...prev]);
      setQuizTitle("");
      setQuizDesc("");
      setSelectedQuestionIds([]);
      setQuizSuccess(
        publishNow
          ? "Đã tạo và xuất bản Quiz chính thức cho User."
          : "Đã lưu Quiz ở trạng thái Nháp."
      );
      router.refresh();
    } finally {
      setQuizSaving(false);
    }
  }

  async function deleteQuiz(id: string) {
    const res = await fetch(`/api/admin/quizzes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQuizzes((prev) => prev.filter((q) => q.id !== id));
      router.refresh();
    }
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));

  const formChapters = chapters.filter((c) => c.subjectId === subjectId);
  const formChapterIds = new Set(formChapters.map((c) => c.id));
  const formLessons = lessons.filter((l) =>
    chapterId ? l.chapterId === chapterId : formChapterIds.has(l.chapterId)
  );
  const quizSubjectChapters = chapters.filter(
    (c) => c.subjectId === quizSubjectId
  );

  const quizFilteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (q.subjectId !== quizSubjectId) return false;
      if (quizChapterFilter !== "ALL" && q.chapterId !== quizChapterFilter)
        return false;
      if (quizDiffFilter !== "ALL" && q.difficulty !== quizDiffFilter)
        return false;
      if (quizStatusFilter === "PUBLISHED" && !q.isPublished) return false;
      if (quizStatusFilter === "DRAFT" && q.isPublished) return false;
      return true;
    });
  }, [
    questions,
    quizSubjectId,
    quizChapterFilter,
    quizDiffFilter,
    quizStatusFilter,
  ]);

  const bankFilteredQuestions = useMemo(() => {
    const term = bankSearch.trim().toLowerCase();
    return questions.filter((q) => {
      if (bankSubjectFilter !== "ALL" && q.subjectId !== bankSubjectFilter)
        return false;
      if (bankStatusFilter === "PUBLISHED" && !q.isPublished) return false;
      if (bankStatusFilter === "DRAFT" && q.isPublished) return false;
      if (
        term &&
        !q.prompt.toLowerCase().includes(term) &&
        !(q.questionCode ?? "").toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, bankSubjectFilter, bankStatusFilter, bankSearch]);

  return (
    <div className="space-y-6">
      {/* Excel / CSV Bulk Import Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                Nhập câu hỏi hàng loạt từ Excel / CSV
              </CardTitle>
              <CardDescription>
                Tải mẫu Excel, điền nhiều câu hỏi, tải lên để xem trước và kiểm
                tra lỗi theo từng dòng. Câu hỏi nhập mới mặc định ở trạng thái
                Nháp.
              </CardDescription>
            </div>
            <a
              href="/api/admin/questions/template"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Tải mẫu Excel (.xlsx)
            </a>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handlePreviewImport}
            className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center"
          >
            <Input
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                setImportFile(e.target.files?.[0] ?? null);
                setPreviewResult(null);
              }}
              className="bg-white"
            />
            <Button type="submit" disabled={previewing} className="shrink-0">
              <Upload className="h-4 w-4" />
              {previewing ? "Đang kiểm tra tệp..." : "Tải lên & Xem trước"}
            </Button>
          </form>

          {importError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {importError}
            </div>
          )}
          {importMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {importMessage}
            </div>
          )}

          {previewResult && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="outline">
                    Tổng dòng: {previewResult.totalRows}
                  </Badge>
                  <Badge variant="success">
                    Hợp lệ: {previewResult.validRows.length}
                  </Badge>
                  <Badge
                    variant={
                      previewResult.errorRows.length > 0 ? "danger" : "secondary"
                    }
                  >
                    Lỗi: {previewResult.errorRows.length}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2">
                  {previewResult.errorRows.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={downloadErrorReport}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải báo cáo lỗi (.csv)
                    </Button>
                  )}
                  {previewResult.validRows.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={committing}
                      onClick={handleCommitImport}
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      {committing
                        ? "Đang nhập..."
                        : `Nhập ${previewResult.validRows.length} câu hợp lệ (Nháp)`}
                    </Button>
                  )}
                </div>
              </div>

              {previewResult.errorRows.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-1.5">
                  <div className="text-xs font-semibold text-red-800">
                    Chi tiết dòng lỗi:
                  </div>
                  {previewResult.errorRows.map((err) => (
                    <div key={err.rowNumber} className="text-xs text-red-700">
                      <strong>Dòng {err.rowNumber}</strong>
                      {err.questionCode ? ` (${err.questionCode})` : ""}:{" "}
                      {err.errors.join("; ")}
                    </div>
                  ))}
                </div>
              )}

              {previewResult.validRows.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-600">
                    Xem trước câu hỏi hợp lệ (sẽ lưu nháp):
                  </div>
                  {previewResult.validRows.slice(0, 10).map((row) => (
                    <div
                      key={row.rowNumber}
                      className="rounded border border-slate-100 bg-slate-50 p-2 text-xs"
                    >
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        <Badge variant="default">{row.subjectCode}</Badge>
                        {row.questionCode && (
                          <Badge variant="outline">{row.questionCode}</Badge>
                        )}
                        <Badge variant="secondary">{row.questionType}</Badge>
                        <Badge variant="outline">{row.difficulty}</Badge>
                      </div>
                      <div className="font-medium text-slate-900">
                        {row.prompt}
                      </div>
                    </div>
                  ))}
                  {previewResult.validRows.length > 10 && (
                    <p className="text-xs text-slate-500">
                      ...và {previewResult.validRows.length - 10} câu hỏi khác.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Single Official Question */}
        <Card>
          <CardHeader>
            <CardTitle>Thêm câu hỏi chính thức (từng câu)</CardTitle>
            <CardDescription>
              Sửa/xóa câu hỏi nguồn không làm đổi snapshot của lượt làm bài cũ.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestionWithPublish(false);
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="min-w-0 space-y-1">
                  <Label>Mã câu hỏi</Label>
                  <Input
                    value={questionCode}
                    onChange={(e) => setQuestionCode(e.target.value)}
                    placeholder="VD: Q-001"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <Label>Môn học</Label>
                  <Select
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setChapterId("");
                      setLessonId("");
                    }}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="min-w-0 space-y-1">
                  <Label>Chương</Label>
                  <Select
                    value={chapterId}
                    onChange={(e) => {
                      setChapterId(e.target.value);
                      setLessonId("");
                    }}
                  >
                    <option value="">-- Không chọn --</option>
                    {formChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Gắn vào bài học (tùy chọn)</Label>
                <Select
                  value={lessonId}
                  onChange={(e) => setLessonId(e.target.value)}
                >
                  <option value="">-- Không gắn bài học cụ thể --</option>
                  {formLessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Kiểu câu hỏi</Label>
                  <Select
                    value={questionType}
                    onChange={(e) =>
                      setQuestionType(
                        e.target.value as "SINGLE_CHOICE" | "MULTI_CHOICE"
                      )
                    }
                  >
                    <option value="SINGLE_CHOICE">1 đáp án đúng</option>
                    <option value="MULTI_CHOICE">Nhiều đáp án đúng</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Độ khó</Label>
                  <Select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(
                        e.target.value as "EASY" | "MEDIUM" | "HARD"
                      )
                    }
                  >
                    <option value="EASY">Dễ</option>
                    <option value="MEDIUM">Trung bình</option>
                    <option value="HARD">Khó</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Điểm</Label>
                  <Input
                    type="number"
                    min={1}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Nội dung câu hỏi</Label>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Đáp án (chọn đáp án đúng)</Label>
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type={questionType === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                      name="official_correct"
                      checked={opt.isCorrect}
                      onChange={() => {
                        setOptions((prev) =>
                          prev.map((item, i) => {
                            if (questionType === "SINGLE_CHOICE") {
                              return { ...item, isCorrect: i === idx };
                            }
                            return i === idx
                              ? { ...item, isCorrect: !item.isCorrect }
                              : item;
                          })
                        );
                      }}
                    />
                    <Input
                      value={opt.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOptions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: val } : item
                          )
                        );
                      }}
                      placeholder={`Lựa chọn ${idx + 1}`}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <Label>Giải thích đáp án</Label>
                <Input
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                />
              </div>

              {qError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {qError}
                </div>
              )}
              {qSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {qSuccess}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={qSaving}
                  onClick={() => submitQuestionWithPublish(false)}
                >
                  <Plus className="h-4 w-4" />
                  {qSaving ? "Đang lưu..." : "Lưu nháp"}
                </Button>
                <Button
                  type="button"
                  disabled={qSaving}
                  onClick={() => submitQuestionWithPublish(true)}
                >
                  {qSaving ? "Đang xử lý..." : "Lưu & Xuất bản"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Create Official Quiz with Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Tạo Quiz chính thức từ ngân hàng</CardTitle>
            <CardDescription>
              Lọc theo môn, chương, độ khó và trạng thái. Không cho xuất bản
              quiz rỗng hoặc chứa câu hỏi nháp.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuizWithPublish(false);
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <Label>Môn học</Label>
                <Select
                  value={quizSubjectId}
                  onChange={(e) => {
                    setQuizSubjectId(e.target.value);
                    setQuizChapterFilter("ALL");
                    setSelectedQuestionIds([]);
                  }}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Tên bài quiz</Label>
                <Input
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Thời gian (phút)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={quizTime}
                    onChange={(e) => setQuizTime(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Chính sách xem đáp án</Label>
                  <Select
                    value={showAnswersMode}
                    onChange={(e) =>
                      setShowAnswersMode(
                        e.target.value as "AFTER_SUBMIT" | "SCORE_ONLY"
                      )
                    }
                  >
                    <option value="AFTER_SUBMIT">Hiện đáp án sau khi nộp</option>
                    <option value="SCORE_ONLY">Chỉ hiện điểm số</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Mô tả</Label>
                <Input
                  value={quizDesc}
                  onChange={(e) => setQuizDesc(e.target.value)}
                />
              </div>

              {/* Filters for selecting quiz questions */}
              <div className="grid gap-2 sm:grid-cols-3">
                <Select
                  value={quizChapterFilter}
                  onChange={(e) => setQuizChapterFilter(e.target.value)}
                >
                  <option value="ALL">Mọi chương</option>
                  {quizSubjectChapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </Select>
                <Select
                  value={quizDiffFilter}
                  onChange={(e) => setQuizDiffFilter(e.target.value)}
                >
                  <option value="ALL">Mọi độ khó</option>
                  <option value="EASY">Dễ</option>
                  <option value="MEDIUM">Trung bình</option>
                  <option value="HARD">Khó</option>
                </Select>
                <Select
                  value={quizStatusFilter}
                  onChange={(e) => setQuizStatusFilter(e.target.value)}
                >
                  <option value="PUBLISHED">Đã xuất bản</option>
                  <option value="ALL">Cả nháp & xuất bản</option>
                  <option value="DRAFT">Chỉ bản nháp</option>
                </Select>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Đã chọn {selectedQuestionIds.length} /{" "}
                    {quizFilteredQuestions.length} câu phù hợp
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedQuestionIds(
                          quizFilteredQuestions
                            .filter((q) => q.isPublished)
                            .map((q) => q.id)
                        )
                      }
                      className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      Chọn tất cả câu đã xuất bản
                    </button>
                    {selectedQuestionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedQuestionIds([])}
                        className="text-xs text-slate-500 hover:underline cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    )}
                  </div>
                </div>
                {quizFilteredQuestions.length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-500">
                    Không có câu hỏi nào khớp bộ lọc hiện tại.
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto">
                    {quizFilteredQuestions.map((q) => (
                      <label
                        key={q.id}
                        className="flex items-start gap-2 text-xs cursor-pointer rounded p-1 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={selectedQuestionIds.includes(q.id)}
                          onChange={() =>
                            setSelectedQuestionIds((prev) =>
                              prev.includes(q.id)
                                ? prev.filter((x) => x !== q.id)
                                : [...prev, q.id]
                            )
                          }
                          className="mt-0.5"
                        />
                        <span className="flex-1 line-clamp-2 text-slate-800">
                          {q.questionCode ? `[${q.questionCode}] ` : ""}
                          {q.prompt}
                        </span>
                        {!q.isPublished && (
                          <Badge variant="warning">Nháp</Badge>
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {quizError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {quizError}
                </div>
              )}
              {quizSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {quizSuccess}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={quizSaving}
                  onClick={() => submitQuizWithPublish(false)}
                >
                  <Plus className="h-4 w-4" />
                  {quizSaving ? "Đang lưu..." : "Lưu quiz nháp"}
                </Button>
                <Button
                  type="button"
                  disabled={quizSaving}
                  onClick={() => submitQuizWithPublish(true)}
                >
                  {quizSaving ? "Đang xử lý..." : "Lưu & Xuất bản quiz"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Existing Quizzes */}
      <Card>
        <CardHeader>
          <CardTitle>Quiz chính thức ({quizzes.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {quizzes.length === 0 ? (
            <p className="text-sm text-slate-500">
              Chưa có bài quiz chính thức nào. Hãy chọn câu hỏi ở biểu mẫu phía
              trên để tạo quiz.
            </p>
          ) : (
            quizzes.map((qz) => (
              <div
                key={qz.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {qz.title}
                    </span>
                    <Badge variant="default">
                      {subjectMap.get(qz.subjectId)?.code}
                    </Badge>
                    <Badge variant={qz.isPublished ? "success" : "warning"}>
                      {qz.isPublished ? "Đã xuất bản" : "Nháp"}
                    </Badge>
                    <Badge variant="outline">{qz.showAnswersMode}</Badge>
                  </div>
                  <div className="text-xs text-slate-500">
                    {qz.questionIds.length} câu hỏi
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteQuiz(qz.id)}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Official Question Bank with Filters & Bulk Publish */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>
              Ngân hàng câu hỏi chính thức ({bankFilteredQuestions.length}/
              {questions.length})
            </CardTitle>
            {selectedDraftIds.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => bulkTogglePublish(selectedDraftIds, true)}
                >
                  Xuất bản {selectedDraftIds.length} câu đã chọn
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => bulkTogglePublish(selectedDraftIds, false)}
                >
                  Đưa về Nháp
                </Button>
              </div>
            )}
          </div>
          <div className="grid gap-2 pt-2 sm:grid-cols-3">
            <Input
              value={bankSearch}
              onChange={(e) => setBankSearch(e.target.value)}
              placeholder="Tìm theo mã câu hoặc nội dung..."
            />
            <Select
              value={bankSubjectFilter}
              onChange={(e) => setBankSubjectFilter(e.target.value)}
            >
              <option value="ALL">Tất cả 5 môn</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>
            <Select
              value={bankStatusFilter}
              onChange={(e) => setBankStatusFilter(e.target.value)}
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="PUBLISHED">Đã xuất bản</option>
              <option value="DRAFT">Đang là Nháp</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {bankFilteredQuestions.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">
              Không tìm thấy câu hỏi nào. Bạn có thể thêm câu mới hoặc nhập hàng
              loạt từ mẫu Excel.
            </p>
          ) : (
            bankFilteredQuestions.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedDraftIds.includes(q.id)}
                      onChange={() =>
                        setSelectedDraftIds((prev) =>
                          prev.includes(q.id)
                            ? prev.filter((x) => x !== q.id)
                            : [...prev, q.id]
                        )
                      }
                      className="mt-1"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="default">
                          {subjectMap.get(q.subjectId)?.code}
                        </Badge>
                        {q.questionCode && (
                          <Badge variant="outline">{q.questionCode}</Badge>
                        )}
                        <Badge variant={q.isPublished ? "success" : "warning"}>
                          {q.isPublished ? "Đã xuất bản" : "Nháp"}
                        </Badge>
                        <Badge variant="outline">{q.questionType}</Badge>
                        <Badge variant="secondary">{q.difficulty}</Badge>
                        {q.chapterId && (
                          <span className="text-xs text-slate-500">
                            {chapterMap.get(q.chapterId)?.title}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">
                          {q.points} điểm • v{q.version}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">
                        {q.prompt}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Select
                      className="w-44 h-8 text-xs"
                      value={q.lessonId ?? ""}
                      aria-label={`Gắn bài học cho câu hỏi ${q.questionCode || q.id}`}
                      onChange={(e) =>
                        linkQuestionToLesson(q.id, e.target.value)
                      }
                    >
                      <option value="">-- Môn / Chương --</option>
                      {lessons
                        .filter((l) =>
                          chapters.some(
                            (c) =>
                              c.id === l.chapterId && c.subjectId === q.subjectId
                          )
                        )
                        .map((l) => (
                          <option key={l.id} value={l.id}>
                            Bài: {l.title}
                          </option>
                        ))}
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => bulkTogglePublish([q.id], !q.isPublished)}
                    >
                      {q.isPublished ? "Ẩn về nháp" : "Xuất bản"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteQuestion(q.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

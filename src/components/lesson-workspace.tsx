"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Download,
  ExternalLink,
  Eye,
  FileText,
  HelpCircle,
  Play,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AttachmentPreviewModal,
  type PreviewableAttachment,
} from "@/components/attachment-preview-modal";
import {
  LessonNotesCard,
  type LessonNoteItem,
} from "@/components/lesson-notes-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { formatBytes } from "@/lib/utils";

export interface OfficialAttachmentItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isPublished: boolean;
}

export interface PersonalAttachmentItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PersonalQuestionItem {
  id: string;
  prompt: string;
  questionType: "SINGLE_CHOICE" | "MULTI_CHOICE";
  points: number;
}

export function LessonWorkspace({
  lessonId,
  subjectId,
  chapterId,
  lessonTitle,
  lessonSummary,
  contentHtml,
  isAdmin,
  initialNotes,
  officialAttachments,
  initialPersonalAttachments,
  primaryPdfAttachment = null,
  officialQuestionsCount,
  officialQuizzesCount,
  initialPersonalQuestions,
}: {
  lessonId: string;
  subjectId: string;
  chapterId: string;
  lessonTitle: string;
  lessonSummary: string;
  contentHtml: string;
  isAdmin: boolean;
  initialNotes: LessonNoteItem[];
  officialAttachments: OfficialAttachmentItem[];
  initialPersonalAttachments: PersonalAttachmentItem[];
  primaryPdfAttachment?: OfficialAttachmentItem | null;
  officialQuestionsCount: number;
  officialQuizzesCount: number;
  initialPersonalQuestions: PersonalQuestionItem[];
}) {
  const router = useRouter();

  // Personal attachments & questions state (live-reflected in right rail)
  const [personalAttachments, setPersonalAttachments] = useState(
    initialPersonalAttachments
  );
  const [personalQuestions, setPersonalQuestions] = useState(
    initialPersonalQuestions
  );
  const [previewItem, setPreviewItem] = useState<PreviewableAttachment | null>(
    null
  );

  // Upload personal attachment form state
  const [attTitle, setAttTitle] = useState("");
  const [attFile, setAttFile] = useState<File | null>(null);
  const [attInputKey, setAttInputKey] = useState(0);
  const [uploadingAtt, setUploadingAtt] = useState(false);
  const [attError, setAttError] = useState<string | null>(null);
  const [attSuccess, setAttSuccess] = useState<string | null>(null);

  // Create personal question form state
  const [qType, setQType] = useState<"SINGLE_CHOICE" | "MULTI_CHOICE">(
    "SINGLE_CHOICE"
  );
  const [qPrompt, setQPrompt] = useState("");
  const [qExplanation, setQExplanation] = useState("");
  const [qPoints, setQPoints] = useState(1);
  const [qOptions, setQOptions] = useState([
    { label: "", isCorrect: true },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
  ]);
  const [savingQ, setSavingQ] = useState(false);
  const [qError, setQError] = useState<string | null>(null);
  const [qSuccess, setQSuccess] = useState<string | null>(null);

  async function handleUploadPersonalAttachment(e: React.FormEvent) {
    e.preventDefault();
    setAttError(null);
    setAttSuccess(null);
    if (!attFile) {
      setAttError("Vui lòng chọn tệp để tải lên.");
      return;
    }

    setUploadingAtt(true);
    try {
      const fd = new FormData();
      fd.append("file", attFile);
      fd.append("subjectId", subjectId);
      fd.append("lessonId", lessonId);
      fd.append("title", attTitle.trim() || attFile.name);

      const res = await fetch("/api/personal/attachments", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAttError(data.error || "Không thể tải tệp lên.");
        return;
      }
      setPersonalAttachments((prev) => [data.attachment, ...prev]);
      setAttTitle("");
      setAttFile(null);
      setAttInputKey((k) => k + 1);
      setAttSuccess(
        "Đã tải lên tài liệu cá nhân (hiển thị ở mục Tài liệu bên phải)."
      );
      router.refresh();
    } catch {
      setAttError("Lỗi kết nối khi tải lên tài liệu.");
    } finally {
      setUploadingAtt(false);
    }
  }

  async function handleDeletePersonalAttachment(att: PersonalAttachmentItem) {
    if (!window.confirm(`Xóa tài liệu cá nhân "${att.title}"?`)) {
      return;
    }
    const res = await fetch(`/api/personal/attachments/${att.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPersonalAttachments((prev) => prev.filter((a) => a.id !== att.id));
      router.refresh();
    }
  }

  async function handleCreatePersonalQuestion(e: React.FormEvent) {
    e.preventDefault();
    setQError(null);
    setQSuccess(null);

    const cleanedOptions = qOptions.filter((o) => o.label.trim().length > 0);
    if (cleanedOptions.length < 2) {
      setQError("Vui lòng nhập ít nhất 2 lựa chọn.");
      return;
    }

    setSavingQ(true);
    try {
      const res = await fetch("/api/personal/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          chapterId,
          lessonId,
          questionType: qType,
          prompt: qPrompt,
          explanation: qExplanation,
          points: qPoints,
          options: cleanedOptions,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQError(
          data.issues?.[0]?.message ||
            data.error ||
            "Không thể lưu câu hỏi cá nhân."
        );
        return;
      }
      setPersonalQuestions((prev) => [data.question, ...prev]);
      setQPrompt("");
      setQExplanation("");
      setQOptions([
        { label: "", isCorrect: true },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
      ]);
      setQSuccess(
        "Đã thêm câu hỏi cá nhân cho bài học này. Bấm 'Bắt đầu làm Quiz' bên phải để luyện tập."
      );
      router.refresh();
    } catch {
      setQError("Lỗi kết nối khi lưu câu hỏi cá nhân.");
    } finally {
      setSavingQ(false);
    }
  }

  async function handleDeletePersonalQuestion(id: string) {
    if (!window.confirm("Xóa câu hỏi cá nhân này?")) return;
    const res = await fetch(`/api/personal/questions/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPersonalQuestions((prev) => prev.filter((q) => q.id !== id));
      router.refresh();
    }
  }

  const totalAttachmentsCount =
    officialAttachments.length + personalAttachments.length;
  const totalQuestionsCount =
    officialQuestionsCount + personalQuestions.length;
  const hasRichText = Boolean(
    contentHtml && contentHtml.replace(/<[^>]+>/g, "").trim().length > 0
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left Main Column: Lesson Content -> Add Personal Material -> Add Personal Question */}
      <div className="lg:col-span-8 min-w-0 space-y-6">
        {/* 1a. Optional Direct Embedded PDF Primary Viewer */}
        {primaryPdfAttachment && (
          <Card className="overflow-hidden">
            <CardHeader className="py-3.5 bg-slate-50/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {primaryPdfAttachment.title}
                      </span>
                      {!primaryPdfAttachment.isPublished && (
                        <Badge variant="warning">Nháp (chỉ Admin thấy)</Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {primaryPdfAttachment.fileName} •{" "}
                      {formatBytes(primaryPdfAttachment.sizeBytes)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`/api/attachments/${primaryPdfAttachment.id}/download?inline=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Mở tab mới
                  </a>
                  <a
                    href={`/api/attachments/${primaryPdfAttachment.id}/download`}
                    className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải PDF
                  </a>
                </div>
              </div>
            </CardHeader>
            <iframe
              src={`/api/attachments/${primaryPdfAttachment.id}/download?inline=1`}
              title={primaryPdfAttachment.title}
              className="w-full h-[520px] sm:h-[680px] border-t border-slate-200 bg-slate-100"
            />
          </Card>
        )}

        {/* 1b. Lesson Rich-Text Content */}
        {(hasRichText || !primaryPdfAttachment) && (
          <Card>
            <CardContent className="pt-6">
              <div
                className="tiptap-content prose max-w-none text-slate-800"
                dangerouslySetInnerHTML={{
                  __html:
                    (hasRichText ? contentHtml : "") ||
                    `<p>${lessonSummary || "Nội dung bài học đang được cập nhật."}</p>`,
                }}
              />
            </CardContent>
          </Card>
        )}

        {/* 2. Add Personal Reference Material (directly below lesson content) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4 text-blue-600" />
              Thêm tài liệu tham khảo cá nhân
            </CardTitle>
            <CardDescription>
              Tài liệu bạn tải lên là riêng tư (chỉ mình bạn xem/tải) và sẽ
              hiển thị ở mục Tài liệu bên thanh phải dưới phần Ghi chú.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUploadPersonalAttachment} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="personal-att-title">
                    Tên hiển thị (tùy chọn)
                  </Label>
                  <Input
                    id="personal-att-title"
                    value={attTitle}
                    onChange={(e) => setAttTitle(e.target.value)}
                    placeholder="VD: Slide tự tóm tắt, Đề cương..."
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="personal-att-file">
                    Chọn tệp (PDF, ảnh, DOCX, PPTX, TXT, tối đa 15 MB)
                  </Label>
                  <Input
                    key={attInputKey}
                    id="personal-att-file"
                    type="file"
                    onChange={(e) => setAttFile(e.target.files?.[0] ?? null)}
                    required
                  />
                </div>
              </div>

              {attError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {attError}
                </div>
              )}
              {attSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {attSuccess}
                </div>
              )}

              <Button type="submit" size="sm" disabled={uploadingAtt}>
                <Upload className="h-3.5 w-3.5" />
                {uploadingAtt ? "Đang tải lên..." : "Tải lên tài liệu cá nhân"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 3. Add Personal Review Question (directly below Add Material) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="h-4 w-4 text-emerald-600" />
              Thêm câu hỏi ôn tập của riêng bạn
            </CardTitle>
            <CardDescription>
              Câu hỏi cá nhân được gắn với bài học này để luyện tập ở chế độ{" "}
              <strong>Câu hỏi của chính mình tạo</strong> hoặc{" "}
              <strong>Tất cả</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreatePersonalQuestion} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="lesson-pq-type">Kiểu câu hỏi</Label>
                  <Select
                    id="lesson-pq-type"
                    value={qType}
                    onChange={(e) =>
                      setQType(
                        e.target.value as "SINGLE_CHOICE" | "MULTI_CHOICE"
                      )
                    }
                  >
                    <option value="SINGLE_CHOICE">Trắc nghiệm 1 đáp án</option>
                    <option value="MULTI_CHOICE">
                      Trắc nghiệm nhiều đáp án
                    </option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="lesson-pq-points">Điểm</Label>
                  <Input
                    id="lesson-pq-points"
                    type="number"
                    min={1}
                    max={50}
                    value={qPoints}
                    onChange={(e) => setQPoints(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="lesson-pq-prompt">Nội dung câu hỏi</Label>
                <Textarea
                  id="lesson-pq-prompt"
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  required
                  placeholder="Nhập câu hỏi ôn tập cá nhân cho bài học này..."
                />
              </div>

              <div className="space-y-2">
                <Label>Các lựa chọn (đánh dấu đáp án đúng)</Label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type={qType === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                      name="lesson_pq_correct"
                      checked={opt.isCorrect}
                      aria-label={`Đáp án đúng ${idx + 1}`}
                      onChange={() => {
                        setQOptions((prev) =>
                          prev.map((item, i) => {
                            if (qType === "SINGLE_CHOICE") {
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
                        setQOptions((prev) =>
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
                <Label htmlFor="lesson-pq-exp">Giải thích (tùy chọn)</Label>
                <Input
                  id="lesson-pq-exp"
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Gợi ý/giải thích đáp án đúng..."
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

              <Button type="submit" size="sm" variant="secondary" disabled={savingQ}>
                <Plus className="h-3.5 w-3.5" />
                {savingQ ? "Đang lưu..." : "Lưu câu hỏi cá nhân"}
              </Button>
            </form>

            {personalQuestions.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Câu hỏi cá nhân đã tạo cho bài này ({personalQuestions.length})
                </div>
                <ul className="space-y-2">
                  {personalQuestions.map((pq) => (
                    <li
                      key={pq.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="outline">
                            {pq.questionType === "MULTI_CHOICE"
                              ? "Nhiều đáp án"
                              : "1 đáp án"}
                          </Badge>
                          <span className="text-slate-500">
                            {pq.points} điểm
                          </span>
                        </div>
                        <p className="font-medium text-slate-800">{pq.prompt}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="Xóa câu hỏi cá nhân"
                        onClick={() => handleDeletePersonalQuestion(pq.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Sticky Sidebar: 1. Notes -> 2. Uploaded/Official Materials -> 3. Start Quiz CTA */}
      <aside
        aria-label="Ghi chú, tài liệu và bắt đầu quiz"
        className="lg:col-span-4 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto min-w-0 space-y-4"
      >
        {/* 1. Personal Notes + Detail Modal + Mobile Drawer */}
        <LessonNotesCard
          lessonId={lessonId}
          subjectId={subjectId}
          chapterId={chapterId}
          lessonTitle={lessonTitle}
          initialNotes={initialNotes}
        />

        {/* 2. Materials (Official + User Uploaded, directly below Notes) */}
        <Card>
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-blue-600" />
                Tài liệu tham khảo ({totalAttachmentsCount})
              </CardTitle>
              <Link
                href={`/subjects/${subjectId}`}
                className="text-xs font-medium text-blue-600 hover:underline shrink-0"
              >
                Môn học
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-2.5">
            {totalAttachmentsCount === 0 ? (
              <EmptyState
                icon={FileText}
                title="Chưa có tài liệu tham khảo"
                description="Tải lên tài liệu của riêng bạn ở khung bên dưới nội dung bài học, hoặc xem tài liệu chung ở trang môn học."
                className="px-4 py-5"
              />
            ) : (
              <ul className="space-y-2">
                {officialAttachments.map((att) => (
                  <li
                    key={att.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default">Chính thức</Badge>
                      {!att.isPublished && (
                        <Badge variant="warning">Nháp (Admin)</Badge>
                      )}
                    </div>
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {att.title}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-slate-500">
                        {att.fileName} • {formatBytes(att.sizeBytes)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: att.title,
                              fileName: att.fileName,
                              mimeType: att.mimeType,
                              sizeBytes: att.sizeBytes,
                              downloadUrl: `/api/attachments/${att.id}/download`,
                            })
                          }
                          className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          Xem trước
                        </button>
                        <a
                          href={`/api/attachments/${att.id}/download`}
                          className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Download className="h-3 w-3" />
                          Tải
                        </a>
                      </div>
                    </div>
                  </li>
                ))}

                {personalAttachments.map((att) => (
                  <li
                    key={att.id}
                    className="rounded-lg border border-blue-100 bg-blue-50/40 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <Badge variant="secondary">Cá nhân</Badge>
                      <button
                        type="button"
                        aria-label={`Xóa tài liệu ${att.title}`}
                        title="Xóa tài liệu cá nhân"
                        onClick={() => handleDeletePersonalAttachment(att)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {att.title}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-slate-500">
                        {att.fileName} • {formatBytes(att.sizeBytes)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: att.title,
                              fileName: att.fileName,
                              mimeType: att.mimeType,
                              sizeBytes: att.sizeBytes,
                              downloadUrl: `/api/personal/attachments/${att.id}/download`,
                            })
                          }
                          className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          Xem trước
                        </button>
                        <a
                          href={`/api/personal/attachments/${att.id}/download`}
                          className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Download className="h-3 w-3" />
                          Tải
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 3. Start Quiz CTA (located below Materials in right rail) */}
        <Card>
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckSquare className="h-4 w-4 text-emerald-600" />
                Luyện tập & Quiz bài học
              </CardTitle>
              <Link
                href="/quizzes"
                className="text-xs font-medium text-blue-600 hover:underline shrink-0"
              >
                Tất cả Quiz
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-slate-500">Câu hỏi có sẵn</div>
                <div className="text-base font-bold text-slate-900">
                  {officialQuestionsCount}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-slate-500">Câu hỏi của bạn</div>
                <div className="text-base font-bold text-slate-900">
                  {personalQuestions.length}
                </div>
              </div>
            </div>

            {officialQuizzesCount > 0 && (
              <div className="text-xs text-slate-600">
                Có <strong>{officialQuizzesCount}</strong> bài quiz chính thức
                liên quan.
              </div>
            )}

            <Link
              href={`/lessons/${lessonId}/quiz`}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 shadow-xs"
            >
              <Play className="h-4 w-4" />
              {totalQuestionsCount > 0
                ? `Bắt đầu làm Quiz (${totalQuestionsCount} câu)`
                : "Vào trang làm Quiz"}
            </Link>

            {totalQuestionsCount === 0 && officialQuizzesCount === 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500">
                  Bài này hiện chưa có câu hỏi. Bạn có thể tự thêm câu hỏi ở
                  khung bên dưới nội dung bài học rồi vào làm Quiz.
                </p>
                {isAdmin && (
                  <Link
                    href={`/admin/questions?subjectId=${subjectId}`}
                    className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Gắn câu hỏi (Admin)
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </aside>

      <AttachmentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
      />
    </div>
  );
}

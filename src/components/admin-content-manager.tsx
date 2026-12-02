"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { TiptapEditor } from "@/components/tiptap-editor";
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
import { formatBytes } from "@/lib/utils";

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
  semesterLabel: string;
}

interface ChapterRow {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  sortOrder: number;
  isPublished: boolean;
}

interface LessonRow {
  id: string;
  chapterId: string;
  title: string;
  summary: string;
  contentJson: Record<string, unknown>;
  contentHtml: string;
  sortOrder: number;
  status: "DRAFT" | "PUBLISHED";
  estimatedMinutes: number;
  primaryAttachmentId?: string | null;
}

interface AttachmentRow {
  id: string;
  subjectId: string;
  lessonId: string | null;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageDriver: string;
  isPublished: boolean;
}

export function AdminContentManager({
  initialSubjects,
  initialChapters,
  initialLessons,
  initialAttachments,
  initialSubjectId,
}: {
  initialSubjects: SubjectRow[];
  initialChapters: ChapterRow[];
  initialLessons: LessonRow[];
  initialAttachments: AttachmentRow[];
  initialSubjectId?: string;
}) {
  const router = useRouter();
  const [subjects, setSubjects] = useState(initialSubjects);
  const [chapters, setChapters] = useState(initialChapters);
  const [lessons, setLessons] = useState(initialLessons);
  const [attachments, setAttachments] = useState(initialAttachments);

  const defaultSubjId =
    initialSubjectId && initialSubjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : initialSubjects[0]?.id ?? "";

  const [selectedSubjectId, setSelectedSubjectId] = useState(defaultSubjId);
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);

  // Subject edit state
  const [subjCode, setSubjCode] = useState(activeSubject?.code ?? "");
  const [subjName, setSubjName] = useState(activeSubject?.name ?? "");
  const [subjDesc, setSubjDesc] = useState(activeSubject?.description ?? "");
  const [subjColor, setSubjColor] = useState(activeSubject?.color ?? "#2563eb");
  const [subjSemester, setSubjSemester] = useState(
    activeSubject?.semesterLabel ?? "HK1 2026-2027"
  );

  // New chapter state
  const [chapTitle, setChapTitle] = useState("");
  const [chapDesc, setChapDesc] = useState("");

  // Lesson editor state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lesChapterId, setLesChapterId] = useState(
    initialChapters.find((c) => c.subjectId === defaultSubjId)?.id ?? ""
  );
  const [lesTitle, setLesTitle] = useState("");
  const [lesSummary, setLesSummary] = useState("");
  const [lesStatus, setLesStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [lesMinutes, setLesMinutes] = useState(20);
  const [lesJson, setLesJson] = useState<Record<string, unknown>>({
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  const [lesHtml, setLesHtml] = useState("");
  const [lesPrimaryAttachmentId, setLesPrimaryAttachmentId] = useState("");
  const [editorReady, setEditorReady] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  // Smart file import state (.pdf/.docx/.md/.txt -> Tiptap Draft)
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importAttachOriginal, setImportAttachOriginal] = useState(true);
  const [importingFile, setImportingFile] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importedHtmlPayload, setImportedHtmlPayload] = useState<string | null>(
    null
  );
  const [importNonce, setImportNonce] = useState(0);
  const [lastImportedAttachmentId, setLastImportedAttachmentId] = useState<
    string | null
  >(null);

  // Attachment upload state
  const [attTitle, setAttTitle] = useState("");
  const [attLessonId, setAttLessonId] = useState("");
  const [attFile, setAttFile] = useState<File | null>(null);
  const [attPublished, setAttPublished] = useState(false);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function selectSubject(id: string) {
    setSelectedSubjectId(id);
    const s = subjects.find((x) => x.id === id);
    if (s) {
      setSubjCode(s.code);
      setSubjName(s.name);
      setSubjDesc(s.description);
      setSubjColor(s.color);
      setSubjSemester(s.semesterLabel);
    }
    const firstChap = chapters.find((c) => c.subjectId === id);
    setLesChapterId(firstChap?.id ?? "");
    setEditingLessonId(null);
    setLesTitle("");
    setLesSummary("");
    setLesPrimaryAttachmentId("");
    setImportWarnings([]);
    setLastImportedAttachmentId(null);
    setAttLessonId("");
  }

  async function saveSubject(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/subjects/${selectedSubjectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: subjCode,
        name: subjName,
        description: subjDesc,
        color: subjColor,
        semesterLabel: subjSemester,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Không thể cập nhật môn học.");
      return;
    }
    setSubjects((prev) =>
      prev.map((s) => (s.id === selectedSubjectId ? data.subject : s))
    );
    setStatusMsg("Đã cập nhật thông tin môn học.");
    router.refresh();
  }

  async function createChapter(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const sortOrder =
      chapters.filter((c) => c.subjectId === selectedSubjectId).length + 1;
    const res = await fetch("/api/admin/chapters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subjectId: selectedSubjectId,
        title: chapTitle,
        description: chapDesc,
        sortOrder,
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Không thể tạo chương.");
      return;
    }
    setChapters((prev) => [...prev, data.chapter]);
    setChapTitle("");
    setChapDesc("");
    if (!lesChapterId) setLesChapterId(data.chapter.id);
    setStatusMsg("Đã thêm chương mới.");
    router.refresh();
  }

  async function toggleChapterPublish(chap: ChapterRow) {
    const res = await fetch(`/api/admin/chapters/${chap.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !chap.isPublished }),
    });
    if (res.ok) {
      const data = await res.json();
      setChapters((prev) =>
        prev.map((c) => (c.id === chap.id ? data.chapter : c))
      );
      router.refresh();
    }
  }

  async function deleteChapter(id: string) {
    const res = await fetch(`/api/admin/chapters/${id}`, { method: "DELETE" });
    if (res.ok) {
      setChapters((prev) => prev.filter((c) => c.id !== id));
      setLessons((prev) => prev.filter((l) => l.chapterId !== id));
      router.refresh();
    }
  }

  function startEditLesson(les: LessonRow) {
    setEditingLessonId(les.id);
    setLesChapterId(les.chapterId);
    setLesTitle(les.title);
    setLesSummary(les.summary);
    setLesStatus(les.status);
    setLesMinutes(les.estimatedMinutes);
    setLesJson(les.contentJson);
    setLesHtml(les.contentHtml);
    setLesPrimaryAttachmentId(les.primaryAttachmentId ?? "");
    setImportWarnings([]);
    setLastImportedAttachmentId(null);
  }

  function resetLessonForm() {
    setEditingLessonId(null);
    setLesTitle("");
    setLesSummary("");
    setLesStatus("DRAFT");
    setLesMinutes(20);
    setLesJson({ type: "doc", content: [{ type: "paragraph" }] });
    setLesHtml("");
    setLesPrimaryAttachmentId("");
    setImportFile(null);
    setImportWarnings([]);
    setLastImportedAttachmentId(null);
  }

  async function handleImportLessonFile() {
    setErrorMsg(null);
    setStatusMsg(null);
    setImportWarnings([]);
    setLastImportedAttachmentId(null);

    if (!importFile) {
      setErrorMsg("Vui lòng chọn tệp PDF, DOCX, MD hoặc TXT để trích xuất.");
      return;
    }

    setImportingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      fd.append("subjectId", selectedSubjectId);
      if (editingLessonId) fd.append("lessonId", editingLessonId);
      fd.append("alsoAttachOriginal", String(importAttachOriginal));

      const res = await fetch("/api/admin/lessons/import-file", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Không thể trích xuất nội dung từ tệp.");
        return;
      }

      // Always keep/switch lesson into DRAFT state for Admin review before publishing
      setLesStatus("DRAFT");
      if (!lesTitle.trim() && data.suggestedTitle) {
        setLesTitle(data.suggestedTitle);
      }
      setImportedHtmlPayload(data.html);
      setImportNonce((n) => n + 1);
      setImportWarnings(Array.isArray(data.warnings) ? data.warnings : []);

      if (data.attachment) {
        setAttachments((prev) => [data.attachment, ...prev]);
        if (data.attachment.mimeType === "application/pdf") {
          setLastImportedAttachmentId(data.attachment.id);
        }
      }

      const pageNote = data.stats?.pageCount
        ? `, ${data.stats.pageCount} trang`
        : "";
      setStatusMsg(
        `Đã trích xuất ${data.stats?.characterCount ?? 0} ký tự (${String(
          data.format ?? ""
        ).toUpperCase()}${pageNote}) vào trình soạn thảo ở trạng thái Nháp.${
          data.attachment
            ? " Tệp gốc đã lưu vào thư viện (Nháp)."
            : ""
        }`
      );
      setImportFile(null);
      router.refresh();
    } finally {
      setImportingFile(false);
    }
  }

  async function submitLessonWithStatus(targetStatus: "DRAFT" | "PUBLISHED") {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!editorReady) {
      setErrorMsg("Trình soạn thảo chưa sẵn sàng. Vui lòng đợi hoặc chọn chế độ dự phòng.");
      return;
    }
    if (!lesChapterId) {
      setErrorMsg("Vui lòng tạo hoặc chọn một chương trước.");
      return;
    }
    if (!lesTitle.trim() || lesTitle.trim().length < 2) {
      setErrorMsg("Tiêu đề bài học phải có ít nhất 2 ký tự.");
      return;
    }
    if (
      targetStatus === "PUBLISHED" &&
      !window.confirm(
        "Xuất bản bài học này? Học viên sẽ nhìn thấy nội dung ngay lập tức."
      )
    ) {
      return;
    }

    setSavingLesson(true);
    try {
      const payload = {
        chapterId: lesChapterId,
        title: lesTitle,
        summary: lesSummary,
        contentJson: lesJson,
        contentHtml: lesHtml,
        sortOrder: editingLessonId
          ? lessons.find((l) => l.id === editingLessonId)?.sortOrder ?? 1
          : lessons.filter((l) => l.chapterId === lesChapterId).length + 1,
        status: targetStatus,
        estimatedMinutes: lesMinutes,
        primaryAttachmentId: lesPrimaryAttachmentId || null,
      };

      const res = await fetch(
        editingLessonId
          ? `/api/admin/lessons/${editingLessonId}`
          : "/api/admin/lessons",
        {
          method: editingLessonId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Không thể lưu bài học.");
        return;
      }
      if (editingLessonId) {
        setLessons((prev) =>
          prev.map((l) => (l.id === editingLessonId ? data.lesson : l))
        );
        setStatusMsg(
          `Đã cập nhật bài học (${data.lesson.status === "PUBLISHED" ? "Đã xuất bản cho User" : "Đã lưu nháp"}).`
        );
      } else {
        setLessons((prev) => [...prev, data.lesson]);
        setStatusMsg(
          `Đã tạo bài học mới (${data.lesson.status === "PUBLISHED" ? "Đã xuất bản cho User" : "Đã lưu nháp"}).`
        );
      }
      resetLessonForm();
      router.refresh();
    } finally {
      setSavingLesson(false);
    }
  }

  async function toggleLessonPublish(les: LessonRow) {
    const nextStatus: "DRAFT" | "PUBLISHED" =
      les.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    if (
      nextStatus === "PUBLISHED" &&
      !window.confirm(
        `Xuất bản bài "${les.title}"? Học viên sẽ nhìn thấy bài học này.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/lessons/${les.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = await res.json();
      setLessons((prev) =>
        prev.map((l) => (l.id === les.id ? data.lesson : l))
      );
      setStatusMsg(
        nextStatus === "PUBLISHED"
          ? `Đã xuất bản bài "${les.title}" cho User.`
          : `Đã đưa bài "${les.title}" về trạng thái Nháp.`
      );
      router.refresh();
    }
  }

  async function deleteLesson(id: string) {
    const res = await fetch(`/api/admin/lessons/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLessons((prev) => prev.filter((l) => l.id !== id));
      if (editingLessonId === id) resetLessonForm();
      router.refresh();
    }
  }

  async function uploadAttachment(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!attFile) {
      setErrorMsg("Vui lòng chọn tệp để tải lên.");
      return;
    }
    const fd = new FormData();
    fd.append("file", attFile);
    fd.append("subjectId", selectedSubjectId);
    if (attLessonId) fd.append("lessonId", attLessonId);
    fd.append("title", attTitle || attFile.name);
    fd.append("isPublished", String(attPublished));

    const res = await fetch("/api/admin/attachments", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Tải tệp thất bại.");
      return;
    }
    setAttachments((prev) => [data.attachment, ...prev]);
    setAttTitle("");
    setAttFile(null);
    setStatusMsg("Đã tải lên tài liệu.");
    router.refresh();
  }

  async function toggleAttachmentPublish(att: AttachmentRow) {
    const res = await fetch(`/api/admin/attachments/${att.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !att.isPublished }),
    });
    if (res.ok) {
      const data = await res.json();
      setAttachments((prev) =>
        prev.map((a) => (a.id === att.id ? data.attachment : a))
      );
      router.refresh();
    }
  }

  async function updateAttachmentLesson(att: AttachmentRow, nextLessonId: string) {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/attachments/${att.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: nextLessonId || null }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Không thể cập nhật liên kết bài học cho tài liệu.");
      return;
    }
    setAttachments((prev) =>
      prev.map((a) => (a.id === att.id ? data.attachment : a))
    );
    setStatusMsg(
      nextLessonId
        ? `Đã gắn tài liệu "${att.title}" vào bài học.`
        : `Đã chuyển tài liệu "${att.title}" về mức môn học chung.`
    );
    router.refresh();
  }

  async function deleteAttachment(id: string) {
    const res = await fetch(`/api/admin/attachments/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAttachments((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  }

  const subjectChapters = chapters.filter(
    (c) => c.subjectId === selectedSubjectId
  );
  const chapterIdsSet = new Set(subjectChapters.map((c) => c.id));
  const subjectLessons = lessons.filter((l) => chapterIdsSet.has(l.chapterId));
  const subjectAttachments = attachments.filter(
    (a) => a.subjectId === selectedSubjectId
  );
  const subjectPdfAttachments = subjectAttachments.filter(
    (a) => a.mimeType === "application/pdf"
  );
  const selectedPrimaryPdf = subjectPdfAttachments.find(
    (a) => a.id === lesPrimaryAttachmentId
  );

  return (
    <div className="space-y-6">
      {/* 5 Fixed Subject Selector */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => selectSubject(s.id)}
            className={`rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
              s.id === selectedSubjectId
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <div className="font-bold">{s.code}</div>
            <div className="max-w-[180px] truncate">{s.name}</div>
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Subject Metadata Editor */}
      <Card>
        <CardHeader>
          <CardTitle>Thông tin môn học cố định</CardTitle>
          <CardDescription>
            Danh mục duy trì 5 môn học; Admin có thể cập nhật tên, mã môn và học
            kỳ.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveSubject} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label>Mã môn</Label>
                <Input
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Tên môn học</Label>
                <Input
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Học kỳ</Label>
                <Input
                  value={subjSemester}
                  onChange={(e) => setSubjSemester(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-3 space-y-1">
                <Label>Mô tả</Label>
                <Input
                  value={subjDesc}
                  onChange={(e) => setSubjDesc(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Màu hiển thị</Label>
                <Input
                  type="color"
                  value={subjColor}
                  onChange={(e) => setSubjColor(e.target.value)}
                />
              </div>
            </div>

            <Button type="submit" size="sm">
              <Save className="h-4 w-4" />
              Lưu thông tin môn
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Chapters + Lessons List & Tiptap Editor */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Thêm chương mới</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createChapter} className="space-y-2.5">
                <Input
                  value={chapTitle}
                  onChange={(e) => setChapTitle(e.target.value)}
                  required
                  placeholder="Tên chương..."
                />
                <Input
                  value={chapDesc}
                  onChange={(e) => setChapDesc(e.target.value)}
                  placeholder="Mô tả ngắn..."
                />
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Thêm chương
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Chương & Bài học ({subjectChapters.length} chương)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {subjectChapters.map((chap) => {
                const cLessons = subjectLessons.filter(
                  (l) => l.chapterId === chap.id
                );
                return (
                  <div
                    key={chap.id}
                    className="rounded-lg border border-slate-200 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {chap.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleChapterPublish(chap)}
                          title={
                            chap.isPublished ? "Đang xuất bản" : "Đang ẩn"
                          }
                        >
                          {chap.isPublished ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteChapter(chap.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </div>
                    </div>

                    <ul className="space-y-1">
                      {cLessons.map((les) => (
                        <li
                          key={les.id}
                          className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => startEditLesson(les)}
                            className="flex-1 text-left font-medium text-slate-800 hover:text-blue-600 cursor-pointer truncate"
                          >
                            {les.title}
                          </button>
                          {les.primaryAttachmentId && (
                            <Badge variant="outline" title="Có nhúng PDF gốc">
                              PDF
                            </Badge>
                          )}
                          <Badge
                            variant={
                              les.status === "PUBLISHED" ? "success" : "warning"
                            }
                          >
                            {les.status === "PUBLISHED" ? "Xuất bản" : "Nháp"}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => toggleLessonPublish(les)}
                            className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer shrink-0"
                          >
                            {les.status === "PUBLISHED" ? "Ẩn" : "Xuất bản"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLesson(les.id)}
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Tiptap Lesson Editor */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {editingLessonId ? "Chỉnh sửa bài học" : "Soạn bài học mới (Tiptap)"}
              </CardTitle>
              {editingLessonId && (
                <Button size="sm" variant="ghost" onClick={resetLessonForm}>
                  Tạo bài mới
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitLessonWithStatus(lesStatus);
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Thuộc chương</Label>
                  <Select
                    value={lesChapterId}
                    onChange={(e) => setLesChapterId(e.target.value)}
                    required
                  >
                    <option value="">-- Chọn chương --</option>
                    {subjectChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2 items-end">
                  <div className="space-y-1">
                    <Label>Thời lượng (phút)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={lesMinutes}
                      onChange={(e) => setLesMinutes(Number(e.target.value))}
                    />
                  </div>
                  <div className="pb-1.5">
                    <Badge
                      variant={
                        lesStatus === "PUBLISHED" ? "success" : "warning"
                      }
                    >
                      {editingLessonId
                        ? lesStatus === "PUBLISHED"
                          ? "Đang xuất bản"
                          : "Đang là Nháp"
                        : "Mặc định: Nháp"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Tiêu đề bài học</Label>
                <Input
                  value={lesTitle}
                  onChange={(e) => setLesTitle(e.target.value)}
                  required
                  placeholder="Ví dụ: Bài 2: Danh sách liên kết đơn"
                />
              </div>

              <div className="space-y-1">
                <Label>Tóm tắt ngắn</Label>
                <Textarea
                  value={lesSummary}
                  onChange={(e) => setLesSummary(e.target.value)}
                  placeholder="Mô tả mục tiêu bài học..."
                />
              </div>

              {/* Smart File Import into Tiptap (Draft) */}
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                    <FileUp className="h-4 w-4 text-blue-600 shrink-0" />
                    <span>Nhập nội dung từ tệp (PDF, DOCX, MD, TXT)</span>
                  </div>
                  <Badge variant="outline" className="bg-white text-[11px]">
                    Giữ cấu trúc • Tự về Nháp
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  Hệ thống tự nối dòng ngắt giữa câu, giữ tiêu đề/danh sách thay
                  vì copy-paste bị vỡ định dạng. Nội dung đưa vào khung soạn
                  bên dưới để bạn rà soát trước khi xuất bản.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    key={importNonce}
                    type="file"
                    accept=".pdf,.docx,.md,.markdown,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/markdown,text/plain"
                    onChange={(e) =>
                      setImportFile(e.target.files?.[0] ?? null)
                    }
                    className="max-w-xs bg-white text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!importFile || importingFile || !editorReady}
                    onClick={handleImportLessonFile}
                    className="bg-white"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {importingFile ? "Đang trích xuất..." : "Trích xuất vào bài"}
                  </Button>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importAttachOriginal}
                    onChange={(e) => setImportAttachOriginal(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Lưu luôn tệp gốc vào Thư viện tài liệu (trạng thái Nháp)
                </label>

                {importWarnings.length > 0 && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 space-y-1 text-xs text-amber-900">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      Lưu ý sau khi trích xuất:
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {importWarnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {lastImportedAttachmentId && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-200 bg-white px-2.5 py-1.5 text-xs">
                    <span className="text-slate-700">
                      Tệp PDF gốc vừa lưu thành công (Nháp). Muốn hiển thị luôn
                      bản PDF gốc trong bài?
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setLesPrimaryAttachmentId(lastImportedAttachmentId)
                      }
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Nhúng làm PDF chính
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Label>Nội dung bài học (Rich Text)</Label>
                <TiptapEditor
                  initialJson={lesJson}
                  initialHtml={lesHtml}
                  importedHtml={importedHtmlPayload}
                  importNonce={importNonce}
                  onReadyChange={setEditorReady}
                  onChange={({ json, html }) => {
                    setLesJson(json);
                    setLesHtml(html);
                  }}
                />
              </div>

              {/* Optional Direct Embedded PDF Viewer Mode */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="primary-pdf-select" className="text-xs font-semibold">
                    PDF gốc hiển thị trực tiếp trong bài (Tùy chọn)
                  </Label>
                  <span className="text-[11px] text-slate-500">
                    Giữ 100% bố cục slide/công thức toán
                  </span>
                </div>
                <Select
                  id="primary-pdf-select"
                  value={lesPrimaryAttachmentId}
                  onChange={(e) => setLesPrimaryAttachmentId(e.target.value)}
                >
                  <option value="">
                    -- Không nhúng PDF (chỉ hiển thị nội dung Rich Text) --
                  </option>
                  {subjectPdfAttachments.map((att) => (
                    <option key={att.id} value={att.id}>
                      {att.title} ({att.fileName}) —{" "}
                      {att.isPublished ? "Đã xuất bản" : "Nháp"}
                    </option>
                  ))}
                </Select>
                {selectedPrimaryPdf && !selectedPrimaryPdf.isPublished && (
                  <p className="text-xs text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Tệp PDF này đang ở trạng thái <strong>Nháp</strong> — User
                    sẽ chưa xem được khung PDF nhúng cho đến khi bạn{" "}
                    <strong>Xuất bản</strong> tệp trong Thư viện tài liệu bên
                    dưới.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!editorReady || savingLesson}
                  onClick={() => submitLessonWithStatus("DRAFT")}
                >
                  <Save className="h-4 w-4" />
                  {savingLesson
                    ? "Đang lưu..."
                    : !editorReady
                    ? "Đang đợi trình soạn thảo..."
                    : "Lưu nháp"}
                </Button>
                <Button
                  type="button"
                  disabled={!editorReady || savingLesson}
                  onClick={() => submitLessonWithStatus("PUBLISHED")}
                >
                  <Eye className="h-4 w-4" />
                  {savingLesson ? "Đang xử lý..." : "Xuất bản"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Attachment Library */}
      <Card>
        <CardHeader>
          <CardTitle>Thư viện tài liệu gốc (Cloudflare R2 / Local Fallback)</CardTitle>
          <CardDescription>
            Hỗ trợ PDF, PNG, JPG, WEBP, TXT, MD, DOCX, PPTX (tối đa 15 MB). Tệp
            chưa xuất bản không được tải xuống bởi User thường.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={uploadAttachment}
            className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-4"
          >
            <Input
              value={attTitle}
              onChange={(e) => setAttTitle(e.target.value)}
              placeholder="Tên hiển thị tài liệu"
            />
            <Select
              value={attLessonId}
              onChange={(e) => setAttLessonId(e.target.value)}
            >
              <option value="">-- Gắn vào môn học chung --</option>
              {subjectLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  Bài: {l.title}
                </option>
              ))}
            </Select>
            <Input
              type="file"
              onChange={(e) => setAttFile(e.target.files?.[0] ?? null)}
              required
            />
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={attPublished}
                  onChange={(e) => setAttPublished(e.target.checked)}
                />
                Xuất bản ngay (mặc định nháp)
              </label>
              <Button type="submit" size="sm">
                <Upload className="h-4 w-4" />
                Tải lên
              </Button>
            </div>
          </form>

          {subjectAttachments.length === 0 ? (
            <p className="text-sm text-slate-500">
              Chưa có tài liệu nào cho môn này.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {subjectAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {att.title}
                      </span>
                      <Badge variant={att.isPublished ? "success" : "warning"}>
                        {att.isPublished ? "Đã xuất bản" : "Ẩn / Nháp"}
                      </Badge>
                      <Badge variant="outline">{att.storageDriver}</Badge>
                    </div>
                    <div className="text-xs text-slate-500">
                      {att.fileName} • {formatBytes(att.sizeBytes)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      className="w-52 h-8 text-xs"
                      value={att.lessonId ?? ""}
                      aria-label={`Gắn bài học cho ${att.title}`}
                      onChange={(e) =>
                        updateAttachmentLesson(att, e.target.value)
                      }
                    >
                      <option value="">-- Môn học chung --</option>
                      {subjectLessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          Bài: {l.title}
                        </option>
                      ))}
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleAttachmentPublish(att)}
                    >
                      {att.isPublished ? "Ẩn tài liệu" : "Xuất bản"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteAttachment(att.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

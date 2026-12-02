"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, NotebookPen, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-controls";
import { formatDateTime } from "@/lib/utils";

export interface LessonNoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string | Date;
}

export function LessonNotesCard({
  lessonId,
  subjectId,
  chapterId,
  lessonTitle,
  initialNotes,
}: {
  lessonId: string;
  subjectId: string;
  chapterId: string;
  lessonTitle: string;
  initialNotes: LessonNoteItem[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState<LessonNoteItem[]>(initialNotes);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [viewingNote, setViewingNote] = useState<LessonNoteItem | null>(null);

  // Composer / editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState(`Ghi chú: ${lessonTitle}`);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!mobileDrawerOpen && !viewingNote) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (viewingNote) {
          setViewingNote(null);
        } else {
          setMobileDrawerOpen(false);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen, viewingNote]);

  function startEdit(note: LessonNoteItem) {
    setViewingNote(null);
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  function resetForm() {
    setEditingId(null);
    setTitle(`Ghi chú: ${lessonTitle}`);
    setContent("");
    setErrorMsg(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề và nội dung ghi chú.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(
        editingId ? `/api/personal/notes/${editingId}` : "/api/personal/notes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subjectId,
            chapterId,
            lessonId,
            title: title.trim(),
            content: content.trim(),
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "Không thể lưu ghi chú. Nội dung bạn vừa nhập vẫn được giữ nguyên."
        );
        return;
      }

      if (editingId) {
        setNotes((prev) =>
          prev.map((n) => (n.id === editingId ? data.note : n))
        );
        setSuccessMsg("Đã cập nhật ghi chú cá nhân.");
      } else {
        setNotes((prev) => [data.note, ...prev]);
        setSuccessMsg("Đã lưu ghi chú mới cho bài học.");
      }
      resetForm();
      router.refresh();
    } catch {
      setErrorMsg(
        "Mất kết nối mạng khi lưu ghi chú. Vui lòng thử lại — nội dung vẫn được giữ."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(note: LessonNoteItem) {
    if (!window.confirm(`Xóa ghi chú "${note.title}"?`)) {
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/personal/notes/${note.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Không thể xóa ghi chú.");
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      if (editingId === note.id) resetForm();
      if (viewingNote?.id === note.id) setViewingNote(null);
      setSuccessMsg("Đã xóa ghi chú.");
      router.refresh();
    } catch {
      setErrorMsg("Lỗi kết nối khi xóa ghi chú.");
    }
  }

  const panelBody = (
    <div className="space-y-4">
      <form onSubmit={handleSave} className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="lesson-note-title" className="text-xs">
            {editingId ? "Đang sửa ghi chú" : "Ghi chú mới"}
          </Label>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Hủy sửa
            </button>
          )}
        </div>

        <Input
          id="lesson-note-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Tiêu đề ghi chú..."
        />

        <Textarea
          id="lesson-note-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          className="min-h-[96px]"
          placeholder="Ghi lại ý chính, công thức hoặc câu hỏi cần ôn..."
        />

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {successMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={saving}>
            {editingId ? (
              <Save className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {saving
              ? "Đang lưu..."
              : editingId
              ? "Cập nhật ghi chú"
              : "Lưu ghi chú"}
          </Button>
          {(editingId || content.length > 0) && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={resetForm}
            >
              Hủy
            </Button>
          )}
        </div>
      </form>

      <div className="border-t border-slate-200 pt-3 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Ghi chú đã lưu ({notes.length})
        </div>
        {notes.length === 0 ? (
          <p className="text-xs text-slate-500">
            Chưa có ghi chú nào cho bài học này. Ghi chú của bạn chỉ hiển thị
            cho riêng bạn.
          </p>
        ) : (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li
                key={n.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewingNote(n)}
                    className="min-w-0 text-left flex-1 cursor-pointer group"
                    title="Bấm để xem chi tiết ghi chú"
                  >
                    <div className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                      {n.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateTime(n.updatedAt)}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Xem chi tiết ghi chú ${n.title}`}
                      title="Xem chi tiết"
                      onClick={() => setViewingNote(n)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-blue-600 hover:bg-blue-50 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Sửa ghi chú ${n.title}`}
                      title="Sửa ghi chú"
                      onClick={() => startEdit(n)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa ghi chú ${n.title}`}
                      title="Xóa ghi chú"
                      onClick={() => handleDelete(n)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p
                  onClick={() => setViewingNote(n)}
                  className="line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 cursor-pointer"
                >
                  {n.content}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Card inside right rail (desktop) and inline stack (mobile) */}
      <Card>
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="flex items-center justify-between text-base">
            <span className="flex items-center gap-2">
              <NotebookPen className="h-4 w-4 text-blue-600" />
              Ghi chú cá nhân
            </span>
            <Badge variant="outline">Riêng tư</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">{panelBody}</CardContent>
      </Card>

      {/* Mobile Floating Trigger (accessible from anywhere while reading) */}
      <div className="fixed bottom-5 right-4 z-40 lg:hidden">
        <Button
          type="button"
          size="lg"
          onClick={() => setMobileDrawerOpen(true)}
          className="rounded-full shadow-lg"
          aria-label={`Mở ghi chú cá nhân (${notes.length})`}
        >
          <NotebookPen className="h-4 w-4" />
          <span>Ghi chú ({notes.length})</span>
        </Button>
      </div>

      {/* Mobile Bottom Sheet / Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Ghi chú cá nhân cho bài học"
        >
          <div
            className="fixed inset-0"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <NotebookPen className="h-4 w-4 text-blue-600" />
                Ghi chú cá nhân cho bài này
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Đóng khung ghi chú"
                onClick={() => setMobileDrawerOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {panelBody}
          </div>
        </div>
      )}

      {/* Large Note Detail Modal */}
      {viewingNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết ghi chú: ${viewingNote.title}`}
        >
          <div
            className="fixed inset-0"
            onClick={() => setViewingNote(null)}
          />
          <Card className="relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
            <CardHeader className="border-b border-slate-100 pb-4 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">Chi tiết ghi chú</Badge>
                    <span className="text-xs text-slate-400">
                      Cập nhật: {formatDateTime(viewingNote.updatedAt)}
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-snug text-slate-900">
                    {viewingNote.title}
                  </CardTitle>
                  <p className="text-xs text-slate-500">Bài học: {lessonTitle}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Đóng chi tiết ghi chú"
                  onClick={() => setViewingNote(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 overflow-y-auto flex-1">
              <div className="whitespace-pre-wrap text-base leading-relaxed text-slate-800">
                {viewingNote.content}
              </div>
            </CardContent>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => startEdit(viewingNote)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Chỉnh sửa ghi chú
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setViewingNote(null)}
              >
                Đóng
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

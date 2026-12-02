"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Eye, NotebookPen, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { formatDateTime } from "@/lib/utils";

interface SubjectRow {
  id: string;
  code: string;
  name: string;
}

interface NoteRow {
  id: string;
  subjectId: string | null;
  lessonId: string | null;
  title: string;
  content: string;
  updatedAt: string | Date;
}

interface BookmarkRow {
  id: string;
  lessonId: string;
  subjectId: string | null;
  note: string;
  lessonTitle: string | null;
  createdAt: string | Date;
}

export function NotesBookmarksManager({
  subjects,
  initialNotes,
  initialBookmarks,
}: {
  subjects: SubjectRow[];
  initialNotes: NoteRow[];
  initialBookmarks: BookmarkRow[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingNote, setViewingNote] = useState<NoteRow | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function startEditNote(n: NoteRow) {
    setEditingId(n.id);
    setSubjectId(n.subjectId ?? "");
    setTitle(n.title);
    setContent(n.content);
    setErrorMsg(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setSubjectId("");
    setTitle("");
    setContent("");
    setErrorMsg(null);
  }

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        editingId ? `/api/personal/notes/${editingId}` : "/api/personal/notes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subjectId: subjectId || null,
            title,
            content,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error || "Không thể lưu ghi chú. Dữ liệu bạn nhập vẫn được giữ."
        );
        return;
      }
      if (editingId) {
        setNotes((prev) =>
          prev.map((n) => (n.id === editingId ? data.note : n))
        );
        cancelEdit();
      } else {
        setNotes((prev) => [data.note, ...prev]);
        setTitle("");
        setContent("");
      }
      router.refresh();
    } catch {
      setErrorMsg(
        "Mất kết nối mạng khi lưu ghi chú. Vui lòng thử lại — nội dung vẫn được giữ nguyên."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(id: string) {
    if (!window.confirm("Bạn có chắc muốn xóa ghi chú cá nhân này?")) {
      return;
    }
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/personal/notes/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Không thể xóa ghi chú.");
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (editingId === id) cancelEdit();
      router.refresh();
    } catch {
      setErrorMsg("Lỗi kết nối khi xóa ghi chú.");
    }
  }

  async function removeBookmark(id: string) {
    if (!window.confirm("Xóa bookmark khỏi danh sách của bạn?")) {
      return;
    }
    const res = await fetch(`/api/personal/bookmarks?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      router.refresh();
    }
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const visibleNotes = notes.filter((n) => {
    if (filterSubject !== "ALL" && n.subjectId !== filterSubject) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>
                {editingId ? "Chỉnh sửa ghi chú" : "Thêm ghi chú học tập mới"}
              </CardTitle>
              {editingId && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={cancelEdit}
                >
                  <X className="h-4 w-4" />
                  Hủy sửa
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveNote} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="note-title">Tiêu đề</Label>
                  <Input
                    id="note-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Tóm tắt kiến thức..."
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="note-subject">Gắn môn học</Label>
                  <Select
                    id="note-subject"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                  >
                    <option value="">-- Ghi chú chung --</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="note-content">Nội dung</Label>
                <Textarea
                  id="note-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  placeholder="Viết ghi chú cá nhân của bạn..."
                />
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <Button type="submit" disabled={saving}>
                {editingId ? (
                  <Save className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {saving
                  ? "Đang lưu..."
                  : editingId
                  ? "Cập nhật ghi chú"
                  : "Lưu ghi chú"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Ghi chú của bạn ({visibleNotes.length})</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Input
                  className="w-44"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm ghi chú..."
                  aria-label="Tìm ghi chú"
                />
                <Select
                  className="w-40"
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
                  aria-label="Lọc theo môn học"
                >
                  <option value="ALL">Tất cả môn</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {visibleNotes.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="Chưa có ghi chú nào"
                description="Tạo ghi chú ở biểu mẫu phía trên hoặc ngay khi đọc một bài học để lưu lại ý chính và công thức cần nhớ."
              />
            ) : (
              <div className="space-y-3">
                {visibleNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900">
                            {n.title}
                          </span>
                          {n.subjectId && (
                            <Badge variant="secondary">
                              {subjectMap.get(n.subjectId)?.code}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          {formatDateTime(n.updatedAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Xem chi tiết ghi chú ${n.title}`}
                          title="Xem chi tiết"
                          onClick={() => setViewingNote(n)}
                        >
                          <Eye className="h-4 w-4 text-blue-600" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Sửa ghi chú ${n.title}`}
                          title="Sửa ghi chú"
                          onClick={() => startEditNote(n)}
                        >
                          <Pencil className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Xóa ghi chú ${n.title}`}
                          title="Xóa ghi chú"
                          onClick={() => deleteNote(n.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {n.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bookmarks Column */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-blue-600" />
            Bookmark bài học ({bookmarks.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {bookmarks.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="Chưa có bookmark"
              description="Mở một bài học trong 5 môn học và nhấn Bookmark bài học để lưu lối tắt xem lại."
              actionLabel="Khám phá 5 môn học"
              actionHref="/subjects"
            />
          ) : (
            <ul className="space-y-2.5">
              {bookmarks.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <Link
                    href={`/lessons/${b.lessonId}`}
                    className="min-w-0 flex-1 text-sm font-medium text-blue-700 hover:underline truncate"
                  >
                    {b.lessonTitle || b.note || b.lessonId}
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Xóa bookmark ${b.lessonTitle || b.note || b.lessonId}`}
                    title="Xóa bookmark"
                    onClick={() => removeBookmark(b.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-slate-500" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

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
                    {viewingNote.subjectId && (
                      <Badge variant="secondary">
                        {subjectMap.get(viewingNote.subjectId)?.code}
                      </Badge>
                    )}
                    <span className="text-xs text-slate-400">
                      {formatDateTime(viewingNote.updatedAt)}
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-snug text-slate-900">
                    {viewingNote.title}
                  </CardTitle>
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
                onClick={() => {
                  const target = viewingNote;
                  setViewingNote(null);
                  startEditNote(target);
                }}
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
    </div>
  );
}

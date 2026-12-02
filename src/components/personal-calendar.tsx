"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  color: string;
}

interface ScheduleEventRow {
  id: string;
  subjectId: string | null;
  title: string;
  eventType: "SCHOOL_CLASS" | "EXAM" | "SELF_STUDY" | "OTHER";
  startAt: string | Date;
  endAt: string | Date;
  allDay: boolean;
  location: string;
  description: string;
}

const EVENT_TYPE_META: Record<
  ScheduleEventRow["eventType"],
  { label: string; color: string }
> = {
  SCHOOL_CLASS: { label: "Lịch học trường", color: "#2563eb" },
  EXAM: { label: "Lịch thi", color: "#dc2626" },
  SELF_STUDY: { label: "Tự học / Ôn tập", color: "#059669" },
  OTHER: { label: "Sự kiện khác", color: "#7c3aed" },
};

function toLocalInputValue(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function PersonalCalendar({
  subjects,
  initialEvents,
}: {
  subjects: SubjectRow[];
  initialEvents: ScheduleEventRow[];
}) {
  const router = useRouter();
  const calendarRef = useRef<FullCalendar | null>(null);
  const [events, setEvents] = useState<ScheduleEventRow[]>(initialEvents);
  const [filterType, setFilterType] = useState<string>("ALL");

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      calendarRef.current?.getApi().changeView("listWeek");
    }
  }, []);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [eventType, setEventType] =
    useState<ScheduleEventRow["eventType"]>("SELF_STUDY");
  const [startAt, setStartAt] = useState(() => toLocalInputValue(new Date()));
  const [endAt, setEndAt] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 90 * 60 * 1000))
  );
  const [allDay, setAllDay] = useState(false);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function openNewModal(startDate?: Date, endDate?: Date) {
    setEditingId(null);
    setTitle("");
    setSubjectId("");
    setEventType("SELF_STUDY");
    const start = startDate ?? new Date();
    const end = endDate ?? new Date(start.getTime() + 90 * 60 * 1000);
    setStartAt(toLocalInputValue(start));
    setEndAt(toLocalInputValue(end));
    setAllDay(false);
    setLocation("");
    setDescription("");
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(ev: ScheduleEventRow) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setSubjectId(ev.subjectId ?? "");
    setEventType(ev.eventType);
    setStartAt(toLocalInputValue(ev.startAt));
    setEndAt(toLocalInputValue(ev.endAt));
    setAllDay(ev.allDay);
    setLocation(ev.location);
    setDescription(ev.description);
    setError(null);
    setModalOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        subjectId: subjectId || null,
        title,
        eventType,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        allDay,
        location,
        description,
      };

      const res = await fetch(
        editingId
          ? `/api/personal/schedule/${editingId}`
          : "/api/personal/schedule",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.issues?.[0]?.message || data.error || "Không thể lưu sự kiện.");
        return;
      }

      if (editingId) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingId ? data.event : ev))
        );
      } else {
        setEvents((prev) => [...prev, data.event]);
      }
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent() {
    if (!editingId) return;
    const res = await fetch(`/api/personal/schedule/${editingId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setEvents((prev) => prev.filter((ev) => ev.id !== editingId));
      setModalOpen(false);
      router.refresh();
    }
  }

  const visibleEvents = useMemo(() => {
    const filtered =
      filterType === "ALL"
        ? events
        : events.filter((ev) => ev.eventType === filterType);

    return filtered.map((ev) => ({
      id: ev.id,
      title: ev.title,
      start: ev.startAt,
      end: ev.endAt,
      allDay: ev.allDay,
      backgroundColor: EVENT_TYPE_META[ev.eventType].color,
      borderColor: EVENT_TYPE_META[ev.eventType].color,
    }));
  }, [events, filterType]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterType("ALL")}
            className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer ${
              filterType === "ALL"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Tất cả ({events.length})
          </button>
          {(
            Object.keys(EVENT_TYPE_META) as Array<ScheduleEventRow["eventType"]>
          ).map((typeKey) => {
            const meta = EVENT_TYPE_META[typeKey];
            const active = filterType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => setFilterType(typeKey)}
                className="rounded-full px-3 py-1 text-xs font-medium border cursor-pointer"
                style={{
                  backgroundColor: active ? meta.color : "#ffffff",
                  color: active ? "#ffffff" : meta.color,
                  borderColor: meta.color,
                }}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        <Button onClick={() => openNewModal()}>
          <Plus className="h-4 w-4" />
          Thêm lịch cá nhân
        </Button>
      </div>

      {events.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title="Chưa có lịch học hoặc sự kiện nào"
          description="Bạn có thể tự nhập lịch học trên trường, lịch thi hoặc phiên tự học. Nhấn nút bên dưới hoặc chọn trực tiếp một ngày trên lịch."
          actionLabel="Thêm sự kiện đầu tiên"
          onAction={() => openNewModal()}
        />
      )}

      <Card>
        <CardContent className="pt-5 overflow-x-auto">
          <FullCalendar
            ref={calendarRef}
            plugins={[
              dayGridPlugin,
              timeGridPlugin,
              interactionPlugin,
              listPlugin,
            ]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
            }}
            locale="vi"
            selectable
            events={visibleEvents}
            height="auto"
            select={(info) => openNewModal(info.start, info.end)}
            eventClick={(info) => {
              const found = events.find((ev) => ev.id === info.event.id);
              if (found) openEditModal(found);
            }}
          />
        </CardContent>
      </Card>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {editingId ? "Cập nhật sự kiện" : "Thêm sự kiện cá nhân"}
                </CardTitle>
                <Badge variant="outline">Dữ liệu riêng tư</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveEvent} className="space-y-3">
                <div className="space-y-1">
                  <Label>Tiêu đề sự kiện</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Ví dụ: Học trên trường, Ôn thi giữa kỳ..."
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Loại sự kiện</Label>
                    <Select
                      value={eventType}
                      onChange={(e) =>
                        setEventType(
                          e.target.value as ScheduleEventRow["eventType"]
                        )
                      }
                    >
                      <option value="SCHOOL_CLASS">Lịch học trường</option>
                      <option value="EXAM">Lịch thi</option>
                      <option value="SELF_STUDY">Tự học / Ôn tập</option>
                      <option value="OTHER">Sự kiện khác</option>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label>Gắn môn học (tùy chọn)</Label>
                    <Select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                    >
                      <option value="">-- Không gắn môn --</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Bắt đầu</Label>
                    <Input
                      type="datetime-local"
                      value={startAt}
                      onChange={(e) => setStartAt(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Kết thúc</Label>
                    <Input
                      type="datetime-local"
                      value={endAt}
                      onChange={(e) => setEndAt(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                  />
                  Sự kiện cả ngày
                </label>

                <div className="space-y-1">
                  <Label>Địa điểm / Phòng học</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Phòng B1-202, Thư viện..."
                  />
                </div>

                <div className="space-y-1">
                  <Label>Ghi chú</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Nội dung cần chuẩn bị..."
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <div>
                    {editingId && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={deleteEvent}
                      >
                        <Trash2 className="h-4 w-4" />
                        Xóa
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setModalOpen(false)}
                    >
                      Hủy
                    </Button>
                    <Button type="submit" disabled={saving}>
                      {saving ? "Đang lưu..." : "Lưu sự kiện"}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

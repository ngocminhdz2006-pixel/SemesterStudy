"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LessonReaderActions({
  lessonId,
  subjectId,
  chapterId,
  lessonTitle,
  initialCompleted,
  initialBookmarked,
}: {
  lessonId: string;
  subjectId: string;
  chapterId: string;
  lessonTitle: string;
  initialCompleted: boolean;
  initialBookmarked: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  async function toggleCompleted() {
    if (busy) return;
    setBusy(true);
    const next = !completed;
    setCompleted(next);
    try {
      const res = await fetch("/api/personal/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, completed: next }),
      });
      if (!res.ok) {
        setCompleted(!next);
      } else {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleBookmark() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/personal/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          subjectId,
          chapterId,
          note: lessonTitle,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookmarked(Boolean(data.bookmarked));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={completed ? "default" : "outline"}
        disabled={busy}
        onClick={toggleCompleted}
      >
        <CheckCircle2 className="h-4 w-4" />
        {completed ? "Đã hoàn thành bài học" : "Đánh dấu hoàn thành"}
      </Button>

      <Button
        type="button"
        variant={bookmarked ? "secondary" : "outline"}
        disabled={busy}
        onClick={toggleBookmark}
      >
        <Bookmark className="h-4 w-4" />
        {bookmarked ? "Đã Bookmark" : "Bookmark bài học"}
      </Button>
    </div>
  );
}

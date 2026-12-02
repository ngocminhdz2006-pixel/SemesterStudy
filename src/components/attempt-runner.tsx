"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock, XCircle } from "lucide-react";
import type { AttemptDetailView } from "@/services/quiz-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn, formatDateTime } from "@/lib/utils";

export function AttemptRunner({ initialAttempt }: { initialAttempt: AttemptDetailView }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptDetailView>(initialAttempt);
  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const q of initialAttempt.questions) {
      map[q.snapshotId] = q.selectedOptionKeys;
    }
    return map;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSubmitted = attempt.status === "SUBMITTED";

  function handleSelect(snapshotId: string, optionKey: string, questionType: string) {
    if (isSubmitted) return;
    setSelections((prev) => {
      const current = prev[snapshotId] ?? [];
      if (questionType === "SINGLE_CHOICE") {
        return { ...prev, [snapshotId]: [optionKey] };
      }
      const next = current.includes(optionKey)
        ? current.filter((k) => k !== optionKey)
        : [...current, optionKey];
      return { ...prev, [snapshotId]: next };
    });
  }

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const answers = attempt.questions.map((q) => ({
        snapshotId: q.snapshotId,
        selectedOptionKeys: selections[q.snapshotId] ?? [],
      }));

      const res = await fetch(`/api/attempts/${attempt.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể nộp bài.");
        return;
      }
      setAttempt(data.attempt);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/quizzes"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại Quiz & Luyện tập
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{attempt.title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Bắt đầu: {formatDateTime(attempt.startedAt)}</span>
            {attempt.submittedAt && (
              <span>• Nộp bài: {formatDateTime(attempt.submittedAt)}</span>
            )}
            <Badge variant="outline">
              <Lock className="mr-1 h-3 w-3" />
              Snapshot bất biến
            </Badge>
          </div>
        </div>

        {isSubmitted ? (
          <Card className="border-emerald-200 bg-emerald-50/70">
            <CardContent className="px-5 py-3 text-right">
              <div className="text-xs font-medium text-emerald-700">
                Kết quả đã chấm
              </div>
              <div className="text-2xl font-bold text-emerald-900">
                {attempt.score}/{attempt.maxScore} điểm
              </div>
              <div className="text-xs text-emerald-700">
                Đúng {attempt.correctCount}/{attempt.totalQuestions} câu
              </div>
            </CardContent>
          </Card>
        ) : (
          <Button size="lg" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Đang chấm bài..." : "Nộp bài & Chấm điểm"}
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {isSubmitted && attempt.showAnswersMode === "SCORE_ONLY" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Bài kiểm tra này áp dụng chế độ chỉ hiển thị điểm số sau khi nộp.
        </div>
      )}

      <div className="space-y-4">
        {attempt.questions.map((q) => {
          const selected = selections[q.snapshotId] ?? [];
          const correctSet = new Set(q.correctOptionKeys ?? []);

          return (
            <Card key={q.snapshotId}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Câu {q.sortOrder}</Badge>
                    <Badge variant="outline">
                      {q.questionType === "MULTI_CHOICE"
                        ? "Chọn nhiều đáp án"
                        : "Chọn 1 đáp án"}
                    </Badge>
                    <Badge variant="outline">
                      {q.sourceType === "OFFICIAL" ? "Chính thức" : "Cá nhân"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500">{q.points} điểm</span>
                    {isSubmitted &&
                      (q.isCorrect ? (
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Đúng (+{q.pointsEarned})
                        </Badge>
                      ) : (
                        <Badge variant="danger">
                          <XCircle className="mr-1 h-3 w-3" />
                          Sai (0)
                        </Badge>
                      ))}
                  </div>
                </div>
                <CardTitle className="pt-2 text-base font-medium leading-relaxed">
                  {q.prompt}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {q.options.map((opt) => {
                  const isSelected = selected.includes(opt.key);
                  const isCorrectOpt = correctSet.has(opt.key);
                  const showReveal =
                    isSubmitted && attempt.showAnswersMode === "AFTER_SUBMIT";

                  return (
                    <label
                      key={opt.key}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-3 text-sm transition-colors",
                        !isSubmitted && "cursor-pointer hover:bg-slate-50",
                        isSelected && !showReveal && "border-blue-400 bg-blue-50/50",
                        showReveal && isCorrectOpt && "border-emerald-400 bg-emerald-50/70",
                        showReveal &&
                          isSelected &&
                          !isCorrectOpt &&
                          "border-red-300 bg-red-50/70"
                      )}
                    >
                      <input
                        type={q.questionType === "MULTI_CHOICE" ? "checkbox" : "radio"}
                        name={`q_${q.snapshotId}`}
                        checked={isSelected}
                        disabled={isSubmitted}
                        onChange={() =>
                          handleSelect(q.snapshotId, opt.key, q.questionType)
                        }
                      />
                      <span className="flex-1 text-slate-800">{opt.label}</span>
                      {showReveal && isCorrectOpt && (
                        <span className="text-xs font-medium text-emerald-700">
                          Đáp án đúng
                        </span>
                      )}
                    </label>
                  );
                })}

                {isSubmitted &&
                  attempt.showAnswersMode === "AFTER_SUBMIT" &&
                  q.explanation && (
                    <CardDescription className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <strong>Giải thích:</strong> {q.explanation}
                    </CardDescription>
                  )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!isSubmitted && (
        <div className="flex justify-end">
          <Button size="lg" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Đang chấm bài..." : "Nộp bài & Chấm điểm"}
          </Button>
        </div>
      )}
    </div>
  );
}

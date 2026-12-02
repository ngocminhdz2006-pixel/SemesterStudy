"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Layers, Play, Sparkles, UserCheck } from "lucide-react";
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
import { cn } from "@/lib/utils";

type PracticeMode = "OFFICIAL" | "PERSONAL" | "ALL";

export interface QuizPageQuestionSummary {
  id: string;
  questionType: "SINGLE_CHOICE" | "MULTI_CHOICE";
  prompt: string;
  difficulty?: string;
  points: number;
  scopeLabel?: string;
}

export interface QuizPageOfficialQuiz {
  id: string;
  title: string;
  description: string;
  timeLimitMinutes: number | null;
}

export function LessonQuizSelector({
  lessonId,
  subjectId,
  lessonTitle,
  officialQuestions,
  personalQuestions,
  officialQuizzes,
}: {
  lessonId: string;
  subjectId: string;
  lessonTitle: string;
  officialQuestions: QuizPageQuestionSummary[];
  personalQuestions: QuizPageQuestionSummary[];
  officialQuizzes: QuizPageOfficialQuiz[];
}) {
  const router = useRouter();
  const defaultMode: PracticeMode =
    officialQuestions.length > 0 && personalQuestions.length > 0
      ? "ALL"
      : officialQuestions.length > 0
      ? "OFFICIAL"
      : "PERSONAL";

  const [mode, setMode] = useState<PracticeMode>(defaultMode);
  const [starting, setStarting] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const modeOptions: Array<{
    key: PracticeMode;
    title: string;
    description: string;
    count: number;
    icon: typeof Sparkles;
  }> = [
    {
      key: "OFFICIAL",
      title: "Câu hỏi có sẵn",
      description: "Chỉ luyện tập câu hỏi chính thức do Admin xuất bản.",
      count: officialQuestions.length,
      icon: Sparkles,
    },
    {
      key: "PERSONAL",
      title: "Câu hỏi của chính mình tạo",
      description: "Chỉ luyện tập các câu hỏi cá nhân bạn đã tạo cho bài này.",
      count: personalQuestions.length,
      icon: UserCheck,
    },
    {
      key: "ALL",
      title: "Tất cả",
      description: "Kết hợp cả câu hỏi có sẵn và câu hỏi của chính mình tạo.",
      count: officialQuestions.length + personalQuestions.length,
      icon: Layers,
    },
  ];

  const activeItems =
    mode === "OFFICIAL"
      ? officialQuestions.map((q) => ({
          sourceType: "OFFICIAL" as const,
          questionId: q.id,
          meta: q,
        }))
      : mode === "PERSONAL"
      ? personalQuestions.map((q) => ({
          sourceType: "PERSONAL" as const,
          questionId: q.id,
          meta: q,
        }))
      : [
          ...officialQuestions.map((q) => ({
            sourceType: "OFFICIAL" as const,
            questionId: q.id,
            meta: q,
          })),
          ...personalQuestions.map((q) => ({
            sourceType: "PERSONAL" as const,
            questionId: q.id,
            meta: q,
          })),
        ];

  async function startModeAttempt() {
    if (activeItems.length === 0) return;
    setErrorMsg(null);
    setStarting("mode");
    const modeLabel =
      mode === "OFFICIAL"
        ? "Câu hỏi có sẵn"
        : mode === "PERSONAL"
        ? "Câu hỏi cá nhân"
        : "Tất cả câu hỏi";
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKind: "PRACTICE_CUSTOM",
          subjectId,
          title: `${lessonTitle} (${modeLabel})`,
          items: activeItems.map((i) => ({
            sourceType: i.sourceType,
            questionId: i.questionId,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Không thể bắt đầu bài làm.");
        return;
      }
      router.push(`/attempts/${data.attempt.id}`);
    } catch {
      setErrorMsg("Lỗi kết nối khi tạo phiên làm bài.");
    } finally {
      setStarting(null);
    }
  }

  async function startOfficialQuiz(quizId: string) {
    setErrorMsg(null);
    setStarting(quizId);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKind: "OFFICIAL_QUIZ",
          officialQuizId: quizId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Không thể bắt đầu bài quiz.");
        return;
      }
      router.push(`/attempts/${data.attempt.id}`);
    } catch {
      setErrorMsg("Lỗi kết nối khi mở quiz.");
    } finally {
      setStarting(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href={`/lessons/${lessonId}`}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại bài học: {lessonTitle}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">
          Chọn chế độ làm Quiz — {lessonTitle}
        </h1>
        <p className="text-sm text-slate-500">
          Chọn một trong 3 dạng luyện tập bên dưới. Hệ thống sẽ tạo snapshot bất
          biến và lưu kết quả vào lịch sử làm bài của bạn.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* 3 Mode Selector Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {modeOptions.map((opt) => {
          const Icon = opt.icon;
          const isSelected = mode === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMode(opt.key)}
              className={cn(
                "rounded-xl border p-4 text-left transition cursor-pointer flex flex-col justify-between gap-3",
                isSelected
                  ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      isSelected ? "text-blue-600" : "text-slate-500"
                    )}
                  />
                  <Badge variant={opt.count > 0 ? "default" : "secondary"}>
                    {opt.count} câu
                  </Badge>
                </div>
                <div className="font-semibold text-sm text-slate-900">
                  {opt.title}
                </div>
                <p className="text-xs text-slate-600">{opt.description}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Mode Preview & Start Button */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>
                Danh sách câu hỏi theo chế độ đã chọn ({activeItems.length} câu)
              </CardTitle>
              <CardDescription>
                Đáp án và giải thích chỉ được mở sau khi bạn nộp bài.
              </CardDescription>
            </div>
            <Button
              size="lg"
              disabled={activeItems.length === 0 || starting === "mode"}
              onClick={startModeAttempt}
            >
              <Play className="h-4 w-4" />
              {starting === "mode"
                ? "Đang khởi tạo..."
                : `Bắt đầu làm bài (${activeItems.length} câu)`}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {activeItems.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Chưa có câu hỏi ở chế độ này"
              description="Hãy chọn chế độ khác hoặc quay lại trang bài học để thêm câu hỏi cá nhân của riêng bạn."
              actionLabel="Quay lại trang bài học"
              actionHref={`/lessons/${lessonId}`}
            />
          ) : (
            <ul className="space-y-2">
              {activeItems.map((item, idx) => (
                <li
                  key={`${item.sourceType}_${item.questionId}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">Câu {idx + 1}</Badge>
                    <Badge
                      variant={
                        item.sourceType === "OFFICIAL" ? "default" : "outline"
                      }
                    >
                      {item.sourceType === "OFFICIAL"
                        ? "Câu hỏi có sẵn"
                        : "Của chính mình tạo"}
                    </Badge>
                    <Badge variant="outline">
                      {item.meta.questionType === "MULTI_CHOICE"
                        ? "Nhiều đáp án"
                        : "1 đáp án"}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {item.meta.points} điểm
                    </span>
                  </div>
                  <p className="text-sm text-slate-800">{item.meta.prompt}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Linked Official Quizzes */}
      {officialQuizzes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Quiz chính thức gắn với bài / chương này</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {officialQuizzes.map((qz) => (
              <div
                key={qz.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {qz.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {qz.timeLimitMinutes
                      ? `${qz.timeLimitMinutes} phút`
                      : "Không giới hạn thời gian"}
                    {qz.description ? ` • ${qz.description}` : ""}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={starting === qz.id}
                  onClick={() => startOfficialQuiz(qz.id)}
                >
                  <Play className="h-3.5 w-3.5" />
                  {starting === qz.id ? "Đang mở..." : "Làm Quiz chính thức"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

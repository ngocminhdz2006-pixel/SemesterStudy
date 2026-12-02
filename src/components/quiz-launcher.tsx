"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckSquare, Play, Sparkles, Trophy } from "lucide-react";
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
import { Input, Label, Select } from "@/components/ui/form-controls";
import { formatDateTime } from "@/lib/utils";

interface SubjectRow {
  id: string;
  code: string;
  name: string;
}

interface OfficialQuizRow {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  timeLimitMinutes: number | null;
  showAnswersMode: string;
}

interface PersonalSetRow {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  mode: string;
}

interface QuestionSummary {
  id: string;
  subjectId: string;
  questionType: string;
  prompt: string;
  points: number;
}

interface AttemptRow {
  id: string;
  title: string;
  sourceKind: string;
  status: string;
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  startedAt: string | Date;
}

export function QuizLauncher({
  subjects,
  officialQuizzes,
  personalSets,
  officialQuestions,
  personalQuestions,
  attempts,
  autoStartOfficialId,
}: {
  subjects: SubjectRow[];
  officialQuizzes: OfficialQuizRow[];
  personalSets: PersonalSetRow[];
  officialQuestions: QuestionSummary[];
  personalQuestions: QuestionSummary[];
  attempts: AttemptRow[];
  autoStartOfficialId?: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [customSubjectId, setCustomSubjectId] = useState(subjects[0]?.id ?? "");
  const [customMode, setCustomMode] = useState<"OFFICIAL" | "PERSONAL" | "ALL">(
    "ALL"
  );
  const [customTitle, setCustomTitle] = useState("Luyện tập kết hợp");
  const [selectedOfficialIds, setSelectedOfficialIds] = useState<string[]>([]);
  const [selectedPersonalIds, setSelectedPersonalIds] = useState<string[]>([]);

  async function startOfficialQuiz(officialQuizId: string) {
    setError(null);
    setBusyId(officialQuizId);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKind: "OFFICIAL_QUIZ",
          officialQuizId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể bắt đầu bài làm.");
        return;
      }
      router.push(`/attempts/${data.attempt.id}`);
    } finally {
      setBusyId(null);
    }
  }

  async function startPersonalSet(personalQuizSetId: string) {
    setError(null);
    setBusyId(personalQuizSetId);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKind: "PERSONAL_SET",
          personalQuizSetId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể bắt đầu bộ đề.");
        return;
      }
      router.push(`/attempts/${data.attempt.id}`);
    } finally {
      setBusyId(null);
    }
  }

  async function startCustomPractice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const items = [
      ...(customMode !== "PERSONAL"
        ? selectedOfficialIds.map((questionId) => ({
            sourceType: "OFFICIAL" as const,
            questionId,
          }))
        : []),
      ...(customMode !== "OFFICIAL"
        ? selectedPersonalIds.map((questionId) => ({
            sourceType: "PERSONAL" as const,
            questionId,
          }))
        : []),
    ];
    if (items.length === 0) {
      setError("Hãy chọn ít nhất 1 câu hỏi chính thức hoặc cá nhân.");
      return;
    }

    setBusyId("custom");
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKind: "PRACTICE_CUSTOM",
          subjectId: customSubjectId,
          title: customTitle,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tạo lượt luyện tập.");
        return;
      }
      router.push(`/attempts/${data.attempt.id}`);
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    if (autoStartOfficialId) {
      startOfficialQuiz(autoStartOfficialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartOfficialId]);

  const filteredOfficial = officialQuestions.filter(
    (q) => q.subjectId === customSubjectId
  );
  const filteredPersonal = personalQuestions.filter(
    (q) => q.subjectId === customSubjectId
  );

  function toggleSelection(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Official Quizzes */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Quiz chính thức (Admin xuất bản)
        </h2>
        {officialQuizzes.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-slate-500">
              Chưa có quiz chính thức nào được xuất bản.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {officialQuizzes.map((qz) => {
              const subj = subjectMap.get(qz.subjectId);
              return (
                <Card
                  key={qz.id}
                  className="overflow-hidden border-slate-300/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03] transition hover:border-blue-400 hover:shadow-md"
                >
                  <CardHeader className="border-b border-slate-200 bg-slate-100/75 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{subj?.code || "Môn học"}</Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {qz.timeLimitMinutes
                          ? `${qz.timeLimitMinutes} phút`
                          : "Không giới hạn"}
                      </span>
                    </div>
                    <CardTitle className="pt-1 text-base font-bold text-slate-900">
                      {qz.title}
                    </CardTitle>
                    {qz.description && (
                      <CardDescription>{qz.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="p-4 sm:p-5">
                    <Button
                      onClick={() => startOfficialQuiz(qz.id)}
                      disabled={busyId === qz.id}
                    >
                      <Play className="h-4 w-4" />
                      {busyId === qz.id ? "Đang tạo snapshot..." : "Bắt đầu làm bài"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Quiz Sets */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Bộ đề luyện tập cá nhân
          </h2>
          <Link
            href="/personal-questions"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Quản lý bộ đề & câu hỏi cá nhân
          </Link>
        </div>
        {personalSets.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-slate-500">
              Bạn chưa tạo bộ đề cá nhân nào. Tạo bộ đề mới ở mục{" "}
              <Link href="/personal-questions" className="text-blue-600 underline">
                Câu hỏi cá nhân
              </Link>{" "}
              hoặc dùng trình tạo luyện tập nhanh bên dưới.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {personalSets.map((ps) => {
              const subj = subjectMap.get(ps.subjectId);
              return (
                <Card
                  key={ps.id}
                  className="overflow-hidden border-slate-300/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03] transition hover:border-blue-400 hover:shadow-md"
                >
                  <CardHeader className="border-b border-slate-200 bg-slate-100/75 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{subj?.code || "Môn học"}</Badge>
                      <Badge variant="outline" className="bg-white">
                        {ps.mode}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1 text-base font-bold text-slate-900">
                      {ps.title}
                    </CardTitle>
                    {ps.description && (
                      <CardDescription>{ps.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="p-4 sm:p-5">
                    <Button
                      variant="secondary"
                      onClick={() => startPersonalSet(ps.id)}
                      disabled={busyId === ps.id}
                    >
                      <Play className="h-4 w-4" />
                      {busyId === ps.id ? "Đang tạo snapshot..." : "Luyện tập bộ đề"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Custom Practice Builder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Tạo lượt luyện tập tự chọn (Kết hợp Chính thức + Cá nhân)
          </CardTitle>
          <CardDescription>
            Hệ thống sẽ chụp snapshot bất biến ngay khi bạn bắt đầu làm bài.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={startCustomPractice} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Môn học</Label>
                <Select
                  value={customSubjectId}
                  onChange={(e) => {
                    setCustomSubjectId(e.target.value);
                    setSelectedOfficialIds([]);
                    setSelectedPersonalIds([]);
                  }}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tên phiên luyện tập</Label>
                <Input
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Chế độ luyện tập</Label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "OFFICIAL", label: "Câu hỏi có sẵn" },
                    { key: "PERSONAL", label: "Câu hỏi của chính mình tạo" },
                    { key: "ALL", label: "Tất cả" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setCustomMode(m.key)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      customMode === m.key
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {customMode !== "PERSONAL" && (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Câu hỏi có sẵn ({filteredOfficial.length})
                  </div>
                  {filteredOfficial.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Không có câu hỏi có sẵn cho môn này.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-1.5 overflow-y-auto">
                      {filteredOfficial.map((q) => (
                        <label
                          key={q.id}
                          className="flex items-start gap-2 rounded-md p-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedOfficialIds.includes(q.id)}
                            onChange={() =>
                              toggleSelection(
                                selectedOfficialIds,
                                setSelectedOfficialIds,
                                q.id
                              )
                            }
                            className="mt-0.5"
                          />
                          <span className="line-clamp-2 text-slate-700">
                            {q.prompt}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {customMode !== "OFFICIAL" && (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Câu hỏi của chính mình tạo ({filteredPersonal.length})
                  </div>
                  {filteredPersonal.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Bạn chưa có câu hỏi cá nhân cho môn này.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-1.5 overflow-y-auto">
                      {filteredPersonal.map((q) => (
                        <label
                          key={q.id}
                          className="flex items-start gap-2 rounded-md p-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPersonalIds.includes(q.id)}
                            onChange={() =>
                              toggleSelection(
                                selectedPersonalIds,
                                setSelectedPersonalIds,
                                q.id
                              )
                            }
                            className="mt-0.5"
                          />
                          <span className="line-clamp-2 text-slate-700">
                            {q.prompt}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {(() => {
                const activeCount =
                  (customMode !== "PERSONAL" ? selectedOfficialIds.length : 0) +
                  (customMode !== "OFFICIAL" ? selectedPersonalIds.length : 0);
                return (
                  <>
                    <Button
                      type="submit"
                      disabled={busyId === "custom" || activeCount === 0}
                    >
                      <Play className="h-4 w-4" />
                      {busyId === "custom"
                        ? "Đang khởi tạo..."
                        : `Bắt đầu luyện tập (${activeCount} câu)`}
                    </Button>
                    {activeCount === 0 && (
                      <span className="text-xs text-slate-500">
                        Chọn ít nhất 1 câu hỏi ở danh sách trên để bắt đầu.
                      </span>
                    )}
                  </>
                );
              })()}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Attempt History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-600" />
            Lịch sử các lượt làm bài của bạn
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attempts.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="Chưa có lượt làm bài nào"
              description="Chọn một quiz chính thức, bộ đề cá nhân hoặc tạo phiên luyện tập tự chọn ở phía trên để bắt đầu làm bài."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {attempts.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {att.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatDateTime(att.startedAt)} • {att.totalQuestions} câu
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {att.status === "SUBMITTED" ? (
                      <Badge variant="success">
                        {att.score}/{att.maxScore} điểm ({att.correctCount}/
                        {att.totalQuestions} đúng)
                      </Badge>
                    ) : (
                      <Badge variant="warning">Đang làm</Badge>
                    )}
                    <Link
                      href={`/attempts/${att.id}`}
                      className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {att.status === "SUBMITTED" ? "Xem lại" : "Tiếp tục"}
                    </Link>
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

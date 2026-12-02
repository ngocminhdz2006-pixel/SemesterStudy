"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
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

interface PersonalQuestionRow {
  id: string;
  subjectId: string;
  questionType: string;
  prompt: string;
  explanation: string;
  points: number;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
}

interface OfficialQuestionSummary {
  id: string;
  subjectId: string;
  prompt: string;
}

interface PersonalQuizSetRow {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  mode: string;
  itemsCount: number;
}

export function PersonalQuestionsManager({
  subjects,
  initialQuestions,
  officialQuestions,
  initialQuizSets,
}: {
  subjects: SubjectRow[];
  initialQuestions: PersonalQuestionRow[];
  officialQuestions: OfficialQuestionSummary[];
  initialQuizSets: PersonalQuizSetRow[];
}) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initialQuestions);
  const [quizSets, setQuizSets] = useState(initialQuizSets);

  // Create question state
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [questionType, setQuestionType] = useState<"SINGLE_CHOICE" | "MULTI_CHOICE">(
    "SINGLE_CHOICE"
  );
  const [prompt, setPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [points, setPoints] = useState(1);
  const [options, setOptions] = useState([
    { label: "", isCorrect: true },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
    { label: "", isCorrect: false },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Create quiz set state
  const [quizSetSubjectId, setQuizSetSubjectId] = useState(subjects[0]?.id ?? "");
  const [setTitle, setSetTitle] = useState("");
  const [setDesc, setSetDesc] = useState("");
  const [selectedOfficialIds, setSelectedOfficialIds] = useState<string[]>([]);
  const [selectedPersonalIds, setSelectedPersonalIds] = useState<string[]>([]);
  const [quizSetError, setQuizSetError] = useState<string | null>(null);
  const [savingSet, setSavingSet] = useState(false);

  async function createQuestion(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const cleanedOptions = options.filter((o) => o.label.trim().length > 0);
      const res = await fetch("/api/personal/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          questionType,
          prompt,
          explanation,
          points,
          options: cleanedOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.issues?.[0]?.message || data.error || "Không thể lưu câu hỏi.");
        return;
      }
      setQuestions((prev) => [data.question, ...prev]);
      setPrompt("");
      setExplanation("");
      setOptions([
        { label: "", isCorrect: true },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
        { label: "", isCorrect: false },
      ]);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function deleteQuestion(id: string) {
    const res = await fetch(`/api/personal/questions/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      router.refresh();
    }
  }

  async function createQuizSet(e: React.FormEvent) {
    e.preventDefault();
    setQuizSetError(null);
    const items = [
      ...selectedOfficialIds.map((questionId) => ({
        sourceType: "OFFICIAL" as const,
        questionId,
      })),
      ...selectedPersonalIds.map((questionId) => ({
        sourceType: "PERSONAL" as const,
        questionId,
      })),
    ];
    if (items.length === 0) {
      setQuizSetError("Chọn ít nhất 1 câu hỏi cho bộ đề.");
      return;
    }

    const mode =
      selectedOfficialIds.length > 0 && selectedPersonalIds.length > 0
        ? "MIXED"
        : selectedOfficialIds.length > 0
        ? "OFFICIAL"
        : "PERSONAL";

    setSavingSet(true);
    try {
      const res = await fetch("/api/personal/quiz-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: quizSetSubjectId,
          title: setTitle,
          description: setDesc,
          mode,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizSetError(data.error || "Không thể tạo bộ đề.");
        return;
      }
      setQuizSets((prev) => [
        { ...data.quizSet, itemsCount: items.length },
        ...prev,
      ]);
      setSetTitle("");
      setSetDesc("");
      setSelectedOfficialIds([]);
      setSelectedPersonalIds([]);
      router.refresh();
    } finally {
      setSavingSet(false);
    }
  }

  async function deleteQuizSet(id: string) {
    const res = await fetch(`/api/personal/quiz-sets/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setQuizSets((prev) => prev.filter((s) => s.id !== id));
      router.refresh();
    }
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const setFilteredOfficial = officialQuestions.filter(
    (q) => q.subjectId === quizSetSubjectId
  );
  const setFilteredPersonal = questions.filter(
    (q) => q.subjectId === quizSetSubjectId
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Personal Question */}
        <Card>
          <CardHeader>
            <CardTitle>Tạo câu hỏi cá nhân mới</CardTitle>
            <CardDescription>
              Chỉ bạn xem và sử dụng câu hỏi này; không làm thay đổi ngân hàng
              chính thức.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createQuestion} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2 space-y-1">
                  <Label>Môn học</Label>
                  <Select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Điểm</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </div>
              </div>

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
                  <option value="SINGLE_CHOICE">Trắc nghiệm 1 đáp án</option>
                  <option value="MULTI_CHOICE">Trắc nghiệm nhiều đáp án</option>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Nội dung câu hỏi</Label>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  required
                  placeholder="Nhập câu hỏi ôn tập của bạn..."
                />
              </div>

              <div className="space-y-2">
                <Label>Các lựa chọn (đánh dấu đáp án đúng)</Label>
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type={questionType === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                      name="personal_correct"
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
                      placeholder={`Đáp án ${idx + 1}`}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <Label>Giải thích (tùy chọn)</Label>
                <Input
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Gợi ý/giải thích đáp án đúng..."
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <Button type="submit" disabled={saving}>
                <Plus className="h-4 w-4" />
                {saving ? "Đang lưu..." : "Lưu câu hỏi cá nhân"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Create Personal Quiz Set */}
        <Card>
          <CardHeader>
            <CardTitle>Tạo bộ đề luyện tập cá nhân</CardTitle>
            <CardDescription>
              Lưu lại bộ đề gồm câu hỏi chính thức và/hoặc câu hỏi của riêng
              bạn để luyện tập lại nhiều lần.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createQuizSet} className="space-y-3">
              <div className="space-y-1">
                <Label>Môn học</Label>
                <Select
                  value={quizSetSubjectId}
                  onChange={(e) => {
                    setQuizSetSubjectId(e.target.value);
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
              <div className="space-y-1">
                <Label>Tên bộ đề</Label>
                <Input
                  value={setTitle}
                  onChange={(e) => setSetTitle(e.target.value)}
                  required
                  placeholder="Ví dụ: Bộ ôn tập giữa kỳ"
                />
              </div>
              <div className="space-y-1">
                <Label>Mô tả</Label>
                <Input
                  value={setDesc}
                  onChange={(e) => setSetDesc(e.target.value)}
                  placeholder="Ghi chú ngắn cho bộ đề"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="mb-1.5 text-xs font-semibold text-slate-500">
                    Chính thức ({setFilteredOfficial.length})
                  </div>
                  <div className="max-h-36 space-y-1 overflow-y-auto">
                    {setFilteredOfficial.map((q) => (
                      <label
                        key={q.id}
                        className="flex items-start gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedOfficialIds.includes(q.id)}
                          onChange={() =>
                            setSelectedOfficialIds((prev) =>
                              prev.includes(q.id)
                                ? prev.filter((x) => x !== q.id)
                                : [...prev, q.id]
                            )
                          }
                        />
                        <span className="line-clamp-2">{q.prompt}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="mb-1.5 text-xs font-semibold text-slate-500">
                    Cá nhân ({setFilteredPersonal.length})
                  </div>
                  <div className="max-h-36 space-y-1 overflow-y-auto">
                    {setFilteredPersonal.map((q) => (
                      <label
                        key={q.id}
                        className="flex items-start gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPersonalIds.includes(q.id)}
                          onChange={() =>
                            setSelectedPersonalIds((prev) =>
                              prev.includes(q.id)
                                ? prev.filter((x) => x !== q.id)
                                : [...prev, q.id]
                            )
                          }
                        />
                        <span className="line-clamp-2">{q.prompt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {quizSetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {quizSetError}
                </div>
              )}

              <Button type="submit" variant="secondary" disabled={savingSet}>
                <Plus className="h-4 w-4" />
                {savingSet ? "Đang tạo..." : "Lưu bộ đề cá nhân"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Saved Personal Quiz Sets */}
      <Card>
        <CardHeader>
          <CardTitle>Bộ đề cá nhân đã lưu ({quizSets.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {quizSets.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có bộ đề cá nhân nào.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {quizSets.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {s.title}
                      </span>
                      <Badge variant="outline">{s.mode}</Badge>
                      <Badge variant="secondary">
                        {subjectMap.get(s.subjectId)?.code}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-500">
                      {s.itemsCount} câu hỏi {s.description ? `• ${s.description}` : ""}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteQuizSet(s.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Personal Question List */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách câu hỏi cá nhân ({questions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {questions.length === 0 ? (
            <p className="text-sm text-slate-500">
              Bạn chưa tạo câu hỏi cá nhân nào.
            </p>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {subjectMap.get(q.subjectId)?.code}
                        </Badge>
                        <Badge variant="outline">{q.questionType}</Badge>
                        <span className="text-xs text-slate-500">
                          {q.points} điểm
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">
                        {q.prompt}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteQuestion(q.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {q.options.map((o) => (
                      <li
                        key={o.id}
                        className={`rounded px-2 py-1 text-xs ${
                          o.isCorrect
                            ? "bg-emerald-100 text-emerald-800 font-medium"
                            : "bg-white text-slate-600"
                        }`}
                      >
                        {o.label}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  AlertTriangle,
  Bold,
  Code,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

interface TiptapEditorProps {
  initialJson?: Record<string, unknown>;
  initialHtml?: string;
  importedHtml?: string | null;
  importNonce?: number;
  onChange: (payload: { json: Record<string, unknown>; html: string }) => void;
  onReadyChange?: (ready: boolean) => void;
  placeholder?: string;
}

class EditorErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function textToDocJson(text: string): Record<string, unknown> {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
  return {
    type: "doc",
    content: lines.map((line) => ({
      type: "paragraph",
      content: [{ type: "text", text: line }],
    })),
  };
}

function TiptapEditorInner({
  initialJson,
  importedHtml,
  importNonce,
  onChange,
  onReadyChange,
  placeholder,
}: {
  initialJson?: Record<string, unknown>;
  importedHtml?: string | null;
  importNonce?: number;
  onChange: (payload: { json: Record<string, unknown>; html: string }) => void;
  onReadyChange?: (ready: boolean) => void;
  placeholder: string;
}) {
  const lastAppliedImportRef = useRef<number>(0);
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        link: { openOnClick: false },
      }),
      Placeholder.configure({ placeholder }),
    ],
    [placeholder]
  );

  // Immediately render on client once mounted so we never stall on hydration
  const editor = useEditor({
    immediatelyRender: true,
    shouldRerenderOnTransaction: true,
    extensions,
    editorProps: {
      attributes: {
        class: "min-h-[200px] p-3 text-sm focus:outline-none",
      },
    },
    content: initialJson ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
    onUpdate: ({ editor: ed }) => {
      onChange({
        json: ed.getJSON() as Record<string, unknown>,
        html: ed.getHTML(),
      });
    },
  });

  useEffect(() => {
    onReadyChange?.(Boolean(editor));
    return () => {
      onReadyChange?.(false);
    };
  }, [editor, onReadyChange]);

  useEffect(() => {
    if (editor && initialJson) {
      const current = JSON.stringify(editor.getJSON());
      const next = JSON.stringify(initialJson);
      if (current !== next) {
        editor.commands.setContent(initialJson);
      }
    }
  }, [editor, initialJson]);

  useEffect(() => {
    if (
      editor &&
      importNonce &&
      importNonce !== lastAppliedImportRef.current &&
      importedHtml !== undefined &&
      importedHtml !== null
    ) {
      lastAppliedImportRef.current = importNonce;
      editor.commands.setContent(importedHtml);
      onChange({
        json: editor.getJSON() as Record<string, unknown>,
        html: editor.getHTML(),
      });
    }
  }, [editor, importedHtml, importNonce, onChange]);

  if (!editor) {
    return null;
  }

  const tools = [
    {
      label: "Đậm",
      icon: Bold,
      active: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Nghiêng",
      icon: Italic,
      active: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Tiêu đề H2",
      icon: Heading2,
      active: editor.isActive("heading", { level: 2 }),
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Danh sách",
      icon: List,
      active: editor.isActive("bulletList"),
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Đánh số",
      icon: ListOrdered,
      active: editor.isActive("orderedList"),
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Trích dẫn",
      icon: Quote,
      active: editor.isActive("blockquote"),
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Code",
      icon: Code,
      active: editor.isActive("codeBlock"),
      action: () => editor.chain().focus().toggleCodeBlock().run(),
    },
  ];

  return (
    <div
      className="rounded-lg border border-slate-200 bg-white overflow-hidden"
      data-testid="tiptap-ready"
    >
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onClick={tool.action}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-200/70 cursor-pointer",
                tool.active && "bg-blue-100 text-blue-700"
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
      <EditorContent
        editor={editor}
        className="max-h-[420px] overflow-y-auto"
      />
    </div>
  );
}

export function TiptapEditor({
  initialJson,
  initialHtml = "",
  importedHtml = null,
  importNonce = 0,
  onChange,
  onReadyChange,
  placeholder = "Soạn nội dung bài học...",
}: TiptapEditorProps) {
  const [mounted, setMounted] = useState(false);
  const [editorReady, setEditorReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [errored, setErrored] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [fallbackText, setFallbackText] = useState(() =>
    initialHtml.replace(/<[^>]+>/g, " ").trim()
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (editorReady || errored || fallbackMode) return;
    const timer = setTimeout(() => {
      if (!editorReady) {
        setTimedOut(true);
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [editorReady, errored, fallbackMode, retryKey]);

  useEffect(() => {
    if (!fallbackMode || !importNonce || importedHtml == null) return;
    const plain = importedHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    setFallbackText(plain);
    onChange({ json: textToDocJson(plain), html: importedHtml });
  }, [fallbackMode, importNonce, importedHtml, onChange]);

  function handleRetry() {
    setErrored(false);
    setTimedOut(false);
    setFallbackMode(false);
    setRetryKey((k) => k + 1);
  }

  function enableFallback() {
    setFallbackMode(true);
    onReadyChange?.(true);
  }

  if (fallbackMode) {
    return (
      <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
          <span>Đang dùng trình soạn thảo văn bản dự phòng.</span>
          <Button type="button" size="sm" variant="outline" onClick={handleRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Thử tải lại Rich Text
          </Button>
        </div>
        <Textarea
          value={fallbackText}
          onChange={(e) => {
            const val = e.target.value;
            setFallbackText(val);
            const escaped = val
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .split(/\r?\n/)
              .map((line) => `<p>${line}</p>`)
              .join("");
            onChange({ json: textToDocJson(val), html: escaped });
          }}
          className="min-h-[200px] bg-white"
          placeholder={placeholder}
        />
      </div>
    );
  }

  if (errored || timedOut) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3">
        <div className="flex items-start gap-2.5 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">
              Không thể khởi tạo trình soạn thảo Rich Text.
            </div>
            <p className="text-xs text-red-700 mt-0.5">
              Bạn có thể thử tải lại trình soạn thảo hoặc chuyển sang chế độ văn
              bản dự phòng để tiếp tục soạn bài.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={handleRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={enableFallback}
          >
            Dùng trình soạn thảo dự phòng
          </Button>
        </div>
      </div>
    );
  }

  if (!mounted) {
    return (
      <div className="min-h-[220px] rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 animate-pulse">
        <div className="h-7 w-48 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="text-xs text-slate-500">Đang khởi tạo trình soạn thảo...</div>
      </div>
    );
  }

  return (
    <EditorErrorBoundary onError={() => setErrored(true)}>
      <TiptapEditorInner
        key={retryKey}
        initialJson={initialJson}
        importedHtml={importedHtml}
        importNonce={importNonce}
        onChange={onChange}
        onReadyChange={(ready) => {
          setEditorReady(ready);
          onReadyChange?.(ready);
        }}
        placeholder={placeholder}
      />
    </EditorErrorBoundary>
  );
}

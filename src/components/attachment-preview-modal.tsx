"use client";

import { useEffect, useState } from "react";
import { Download, Eye, FileText, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/utils";

export interface PreviewableAttachment {
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
}

export function AttachmentPreviewModal({
  item,
  onClose,
}: {
  item: PreviewableAttachment | null;
  onClose: () => void;
}) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  const isText =
    item?.mimeType === "text/plain" || item?.mimeType === "text/markdown";
  const isImage = item?.mimeType.startsWith("image/") ?? false;
  const isPdf = item?.mimeType === "application/pdf";
  const inlineUrl = item ? `${item.downloadUrl}?inline=1` : "";

  useEffect(() => {
    if (!item) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  useEffect(() => {
    if (!item || !isText) {
      setTextContent(null);
      setTextError(null);
      return;
    }
    let active = true;
    setLoadingText(true);
    setTextError(null);
    fetch(`${item.downloadUrl}?inline=1`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Không thể tải nội dung xem trước.");
        return res.text();
      })
      .then((txt) => {
        if (active) setTextContent(txt);
      })
      .catch((err) => {
        if (active) {
          setTextError(
            err instanceof Error ? err.message : "Không thể xem trước tệp."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingText(false);
      });
    return () => {
      active = false;
    };
  }, [item, isText]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem trước tài liệu: ${item.title}`}
    >
      <div className="fixed inset-0" onClick={onClose} />
      <Card className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
        <CardHeader className="border-b border-slate-100 pb-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Xem trước tài liệu</Badge>
                <span className="text-xs text-slate-500">
                  {item.fileName} • {formatBytes(item.sizeBytes)}
                </span>
              </div>
              <CardTitle className="truncate text-lg text-slate-900">
                {item.title}
              </CardTitle>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={item.downloadUrl}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                Tải về
              </a>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Đóng xem trước"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 overflow-y-auto flex-1">
          {isPdf && (
            <iframe
              src={inlineUrl}
              title={item.title}
              className="h-[70vh] w-full rounded-lg border border-slate-200 bg-slate-100"
            />
          )}

          {isImage && (
            <div className="flex items-center justify-center rounded-lg bg-slate-100 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={inlineUrl}
                alt={item.title}
                className="max-h-[70vh] w-auto rounded object-contain"
              />
            </div>
          )}

          {isText && (
            <div>
              {loadingText ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Đang tải nội dung xem trước...
                </p>
              ) : textError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {textError}
                </div>
              ) : (
                <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 font-mono">
                  {textContent}
                </pre>
              )}
            </div>
          )}

          {!isPdf && !isImage && !isText && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center space-y-3">
              <FileText className="h-10 w-10 text-slate-400" />
              <div className="space-y-1 max-w-md">
                <div className="text-sm font-semibold text-slate-900">
                  Không hỗ trợ xem trước trực tiếp định dạng này
                </div>
                <p className="text-xs text-slate-500">
                  Các tệp Word / PowerPoint (DOCX, PPTX) được bảo vệ bằng phiên
                  đăng nhập nên cần tải về máy để mở xem đầy đủ.
                </p>
              </div>
              <a
                href={item.downloadUrl}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" />
                Tải xuống ngay
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AttachmentPreviewButton({
  item,
}: {
  item: PreviewableAttachment;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 px-2.5 text-xs"
        onClick={() => setOpen(true)}
      >
        <Eye className="h-3.5 w-3.5" />
        Xem trước
      </Button>
      {open && (
        <AttachmentPreviewModal item={item} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

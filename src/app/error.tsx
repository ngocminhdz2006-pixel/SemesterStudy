"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Không thể tải dữ liệu trang này
          </h2>
          <p className="text-sm text-slate-600">
            Đã xảy ra sự cố tạm thời khi xử lý yêu cầu. Bạn có thể thử tải lại
            mà không mất dữ liệu đã lưu.
          </p>
          {error.digest && (
            <p className="text-xs text-slate-400">
              Mã tham chiếu: {error.digest}
            </p>
          )}
        </div>
        <Button onClick={reset}>
          <RefreshCw className="h-4 w-4" />
          Thử lại
        </Button>
      </div>
    </div>
  );
}

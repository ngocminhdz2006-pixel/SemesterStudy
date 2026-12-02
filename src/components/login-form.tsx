"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form-controls";

export function LoginForm({ showDemoButtons }: { showDemoButtons: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.email({
        email,
        password,
      });
      if (res.error) {
        // Generic error message so we do not leak whether an email exists
        setError("Email hoặc mật khẩu không đúng.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Không thể đăng nhập. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(type: "admin" | "student") {
    if (!showDemoButtons) return;
    if (type === "admin") {
      setEmail("admin@learninghub.local");
      setPassword("Admin123456!");
    } else {
      setEmail("student@learninghub.local");
      setPassword("Student123456!");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">
            My Learning Hub
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Đăng nhập</CardTitle>
            <CardDescription>
              Đăng nhập bằng tài khoản cá nhân để truy cập môn học, quiz và lịch
              học riêng.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Mật khẩu</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </Button>
            </form>

            {showDemoButtons && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                <div className="text-xs font-medium text-amber-900">
                  Chế độ phát triển (Development): Điền nhanh tài khoản mẫu
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fillDemo("student")}
                  >
                    Điền Student mẫu
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fillDemo("admin")}
                  >
                    Điền Admin mẫu
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-1 text-center text-sm text-slate-600">
              <div>
                Chưa có tài khoản học viên?{" "}
                <Link
                  href="/register"
                  className="font-medium text-blue-600 hover:underline"
                >
                  Đăng ký tài khoản USER
                </Link>
              </div>
              <p className="text-xs text-slate-400">
                Tài khoản đăng ký mới có vai trò USER. Quyền ADMIN do quản trị
                viên cấp.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

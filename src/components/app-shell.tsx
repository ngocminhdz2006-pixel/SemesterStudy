"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Eye,
  FileQuestion,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const isAdmin = user.role === "ADMIN";

  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.notifications) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, isAdmin]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  const userNav = [
    { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { href: "/subjects", label: "5 Môn học", icon: BookOpen },
    { href: "/quizzes", label: "Quiz & Luyện tập", icon: CheckSquare },
    {
      href: "/personal-questions",
      label: "Câu hỏi cá nhân",
      icon: FileQuestion,
    },
    { href: "/schedule", label: "Lịch học cá nhân", icon: CalendarDays },
    { href: "/notes", label: "Ghi chú & Bookmark", icon: NotebookPen },
  ];

  const adminNav = [
    { href: "/admin", label: "Tổng quan quản trị", icon: LayoutDashboard },
    { href: "/admin/content", label: "Quản trị Nội dung", icon: ShieldCheck },
    {
      href: "/admin/questions",
      label: "Ngân hàng & Quiz",
      icon: FileQuestion,
    },
    { href: "/admin/users", label: "Tài khoản", icon: Users },
    { href: "/subjects", label: "Xem trước 5 Môn học", icon: Eye },
  ];

  const navItems = isAdmin ? adminNav : userNav;
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 p-4">
      <div className="space-y-6">
        <Link
          href={isAdmin ? "/admin" : "/dashboard"}
          className="flex items-center gap-2.5 px-2"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              My Learning Hub
            </div>
            <div className="text-[11px] text-slate-500">
              {isAdmin ? "Khu vực quản trị" : "Không gian học tập cá nhân"}
            </div>
          </div>
        </Link>

        <nav className="space-y-1">
          <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isAdmin ? "Quản trị (Admin)" : "Học tập"}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? isAdmin
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="px-2">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-slate-900">
              {user.name}
            </span>
            <Badge variant={isAdmin ? "default" : "secondary"}>
              {user.role}
            </Badge>
          </div>
          <div className="truncate text-xs text-slate-500">{user.email}</div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden cursor-pointer"
              aria-label="Mở menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <span className="text-sm font-semibold text-slate-700 lg:hidden">
              My Learning Hub
            </span>
          </div>

          {!isAdmin && (
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Nhắc nhở</span>
                {unreadCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Sự kiện & Nhắc nhở sắp tới
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      Không có sự kiện sắp diễn ra trong 48 giờ tới.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                        >
                          <div className="text-xs font-semibold text-slate-900">
                            {n.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {n.body}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        <main className="flex-1 p-4 lg:p-8 min-w-0">
          <div className="mx-auto max-w-6xl min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}

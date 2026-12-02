import { desc } from "drizzle-orm";
import { AdminUsersManager } from "@/components/admin-users-manager";
import { AppShell } from "@/components/app-shell";
import { db, ensureDbReady } from "@/db";
import { user } from "@/db/schema";
import { requireAdminPage } from "@/lib/session";

export default async function AdminUsersPage() {
  const admin = await requireAdminPage();
  await ensureDbReady();

  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));

  return (
    <AppShell user={admin}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản trị tài khoản
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý vai trò ADMIN/USER và trạng thái hoạt động. Admin không xem
            lịch, ghi chú hay dữ liệu học tập cá nhân của User.
          </p>
        </div>

        <AdminUsersManager currentAdminId={admin.id} initialUsers={users} />
      </div>
    </AppShell>
  );
}

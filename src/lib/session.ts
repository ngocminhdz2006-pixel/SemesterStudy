import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { user as userTable, type UserRole } from "@/db/schema";
import { auth } from "@/lib/auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  banned: boolean;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const reqHeaders = await headers();
  await ensureDbReady();
  const session = await auth.api.getSession({
    headers: reqHeaders,
  });
  if (!session?.user) {
    return null;
  }

  // Always read authoritative role & banned state from PostgreSQL
  const [dbUser] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      role: userTable.role,
      banned: userTable.banned,
    })
    .from(userTable)
    .where(eq(userTable.id, session.user.id))
    .limit(1);

  if (!dbUser || dbUser.banned) {
    return null;
  }

  return dbUser;
}

export async function requireUserPage(): Promise<SessionUser> {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }
  return current;
}

export async function requireAdminPage(): Promise<SessionUser> {
  const current = await requireUserPage();
  if (current.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return current;
}

export async function requireUserApi(): Promise<SessionUser> {
  const current = await getCurrentUser();
  if (!current) {
    throw new HttpAuthError(401, "Vui lòng đăng nhập để tiếp tục.");
  }
  return current;
}

export async function requireAdminApi(): Promise<SessionUser> {
  const current = await requireUserApi();
  if (current.role !== "ADMIN") {
    throw new HttpAuthError(403, "Bạn không có quyền quản trị viên.");
  }
  return current;
}

export class HttpAuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

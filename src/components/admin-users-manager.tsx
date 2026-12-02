"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";

interface AccountRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  banned: boolean;
  createdAt: string | Date;
}

export function AdminUsersManager({
  currentAdminId,
  initialUsers,
}: {
  currentAdminId: string;
  initialUsers: AccountRow[];
}) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [error, setError] = useState<string | null>(null);

  async function updateUser(
    id: string,
    patch: { role?: "ADMIN" | "USER"; banned?: boolean }
  ) {
    setError(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Không thể cập nhật tài khoản.");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === id ? data.user : u)));
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Danh sách tài khoản ({users.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        <div className="divide-y divide-slate-100">
          {users.map((u) => {
            const isSelf = u.id === currentAdminId;
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {u.name}
                    </span>
                    <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                      {u.role}
                    </Badge>
                    {u.banned && <Badge variant="danger">Đã khóa</Badge>}
                    {isSelf && <Badge variant="outline">Bạn</Badge>}
                  </div>
                  <div className="text-xs text-slate-500">
                    {u.email} • Tạo lúc {formatDateTime(u.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isSelf}
                    onClick={() =>
                      updateUser(u.id, {
                        role: u.role === "ADMIN" ? "USER" : "ADMIN",
                      })
                    }
                  >
                    Đổi thành {u.role === "ADMIN" ? "USER" : "ADMIN"}
                  </Button>
                  <Button
                    size="sm"
                    variant={u.banned ? "secondary" : "destructive"}
                    disabled={isSelf}
                    onClick={() => updateUser(u.id, { banned: !u.banned })}
                  >
                    {u.banned ? "Mở khóa" : "Khóa tài khoản"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

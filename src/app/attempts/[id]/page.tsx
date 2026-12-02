import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AttemptRunner } from "@/components/attempt-runner";
import { db, ensureDbReady } from "@/db";
import { DomainError } from "@/lib/api-helpers";
import { requireUserPage } from "@/lib/session";
import { getAttemptDetailForUser } from "@/services/quiz-service";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage();
  await ensureDbReady();
  const { id } = await params;

  try {
    const attempt = await getAttemptDetailForUser(db, user.id, id);
    return (
      <AppShell user={user}>
        <AttemptRunner initialAttempt={attempt} />
      </AppShell>
    );
  } catch (err) {
    if (err instanceof DomainError && err.status === 404) {
      notFound();
    }
    throw err;
  }
}

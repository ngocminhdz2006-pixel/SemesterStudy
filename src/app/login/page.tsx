import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  // Strictly hide demo quick-fill controls in production builds
  const showDemoButtons =
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEMO_LOGIN !== "false";

  return <LoginForm showDemoButtons={showDemoButtons} />;
}

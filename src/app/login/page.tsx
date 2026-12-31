import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/AuthShell";
import { googleConfigured } from "@/lib/google";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ google?: string; next?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const { google, next } = await searchParams;
  return (
    <AuthShell
      title="Welcome back."
      subtitle="Your shelf, your drafts and your reading are exactly where you left them."
      footer={
        <>
          New to BookVerse?{" "}
          <Link href="/register" style={{ color: "var(--clay)", fontWeight: 600 }}>Create an account</Link>
        </>
      }
    >
      <LoginForm googleConfigured={googleConfigured()} googleStatus={google} next={next} />
    </AuthShell>
  );
}

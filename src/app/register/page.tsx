import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/AuthShell";
import { googleConfigured } from "@/lib/google";
import { RegisterForm } from "./RegisterForm";

export const metadata = { title: "Join BookVerse" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const { role } = await searchParams;
  return (
    <AuthShell
      title="Take your seat."
      subtitle="One account for reading, publishing, editing, designing and promoting. Choose what fits you today — you can add more roles later."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--clay)", fontWeight: 600 }}>Sign in</Link>
        </>
      }
    >
      <RegisterForm initialRole={role} googleConfigured={googleConfigured()} />
    </AuthShell>
  );
}

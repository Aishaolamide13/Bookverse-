import Link from "next/link";
import { Logo } from "@/components/Logo";
import { VerifyEmailClient } from "./VerifyEmailClient";

export const metadata = { title: "Confirm your email" };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "30px 18px" }}>
      <div className="card card-lg stack" style={{ gap: 16, width: "100%", maxWidth: 460 }}>
        <Logo />
        <h1 style={{ fontSize: 34 }}>Confirm your email</h1>
        {token ? (
          <VerifyEmailClient token={token} />
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            <p className="small muted">This page needs a confirmation link. Open the link from your email, or ask for a new one from your dashboard.</p>
            <Link href="/dashboard" className="btn btn-block">Go to my dashboard</Link>
          </div>
        )}
        <p className="tiny muted">
          Trouble? <Link href="/login" style={{ textDecoration: "underline" }}>Sign in</Link> and press “Send a new link”.
        </p>
      </div>
    </div>
  );
}

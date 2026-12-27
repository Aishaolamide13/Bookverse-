"use client";

import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card card-lg center" style={{ maxWidth: 520 }}>
        <div className="row" style={{ justifyContent: "center", marginBottom: 8 }}><Mascot size={92} mood="think" /></div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>A small interruption</div>
        <h1 style={{ fontSize: 34 }}>That page lost its place.</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          Something on our side did not load. Your data is safe. Try again, or go back to the shelf.
        </p>
        <div className="row" style={{ justifyContent: "center", gap: 8, marginTop: 22 }}>
          <button className="btn" onClick={reset}>Try again</button>
          <Link href="/" className="btn btn-ghost">Back home</Link>
        </div>
      </div>
    </main>
  );
}

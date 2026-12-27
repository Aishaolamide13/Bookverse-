import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Mascot } from "@/components/Mascot";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card card-lg center" style={{ maxWidth: 520 }}>
        <div className="row" style={{ justifyContent: "center", marginBottom: 8 }}><Mascot size={92} mood="think" /></div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>404</div>
        <h1 style={{ fontSize: 36 }}>This page is a closed book.</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          The link may be old, or the book may be private. Drafts belong only to their author.
        </p>
        <div className="row" style={{ justifyContent: "center", gap: 8, marginTop: 22 }}>
          <Link href="/" className="btn">Back home</Link>
          <Link href="/discover" className="btn btn-ghost">Browse the shelf</Link>
        </div>
        <div style={{ marginTop: 26 }}><Logo /></div>
      </div>
    </main>
  );
}

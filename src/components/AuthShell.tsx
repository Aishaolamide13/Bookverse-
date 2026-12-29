import Link from "next/link";
import { Logo } from "./Logo";
import { Mascot } from "./Mascot";
import { MimoGreeter } from "./MimoGreeter";

export function AuthShell({
  children,
  title,
  subtitle,
  footer,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  footer: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "1.05fr 1fr" }} className="auth-grid">
      <div style={{ padding: "34px 40px", display: "flex", flexDirection: "column" }}>
        <Logo />
        <div style={{ margin: "auto 0", padding: "40px 0", maxWidth: 440, width: "100%" }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Welcome to BookVerse</div>
          <h1 style={{ fontSize: 40, marginBottom: 8 }}>{title}</h1>
          <p className="muted" style={{ marginBottom: 26 }}>{subtitle}</p>
          {children}
          <div className="small muted" style={{ marginTop: 22 }}>{footer}</div>
        </div>
        <div className="row" style={{ gap: 8, color: "var(--muted)" }}>
          <Mascot size={40} mood="idle" />
          <span className="tiny">Mimo keeps your place while you are away.</span>
        </div>
      </div>
      <div className="auth-art" style={{ position: "relative", margin: 16, borderRadius: 28, overflow: "hidden", minHeight: 520 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/desk-typewriter.jpg" alt="A typewriter and fountain pen on a warm wooden desk" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(44,33,24,0.05) 30%, rgba(44,33,24,0.72))" }} />
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 30, color: "#fbf4e7" }}>
          <div className="serif" style={{ fontSize: 28, lineHeight: 1.2, maxWidth: 420 }}>
            “A book is a quiet place where someone else has already been brave for you.”
          </div>
          <div className="row" style={{ marginTop: 16, gap: 8, opacity: 0.8 }}>
            <span className="tiny">The BookVerse house note</span>
            <span className="tiny">·</span>
            <span className="tiny">For readers everywhere</span>
          </div>
        </div>
      </div>
      <MimoGreeter />
      <style>{`
        @media (max-width: 880px) {
          .auth-grid { grid-template-columns: 1fr !important; }
          .auth-art { display: none !important; }
        }
      `}</style>
    </div>
  );
}

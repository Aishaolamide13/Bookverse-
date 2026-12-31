import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "./Logo";
import { Avatar } from "./Ui";
import { Icon } from "./Icon";
import { TabBar } from "./TabBar";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <>
    <header className="site-header">
      <div className="inner page-wide">
        <Logo />
        <nav className="nav-links" aria-label="Main">
          <Link href="/discover">Discover</Link>
          <Link href="/clubs">Reading rooms</Link>
          <Link href="/services">Book services</Link>
          <Link href="/dashboard/studio">Studio</Link>
        </nav>
        <div className="row" style={{ gap: 10 }}>
          <Link href="/discover" className="icon-btn hide-mobile" aria-label="Search books">
            <Icon name="search" size={17} />
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className="btn btn-sm hide-mobile">
                Dashboard
              </Link>
              <Link href="/dashboard/profile" aria-label="Your profile">
                <Avatar name={user.name} size={36} src={user.avatar_file_id ? `/api/files/${user.avatar_file_id}` : null} />
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-sm">
                <span className="hide-mobile">Join BookVerse</span>
                <span className="only-mobile">Join</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
    <TabBar />
    </>
  );
}

export function AfterHoursFooter() {
  return (
    <>
      <footer className="ah-foot">
        <div className="ah-wrap">
          <Link href="/" className="ah-foot-brand">
            <span className="ah-seal ah-seal--sm ah-seal--gold" aria-hidden="true">B</span> BookVerse
          </Link>
          <p>Stories from Nigeria and everywhere. Read here, publish here.</p>
          <div className="ah-foot-links">
            <Link href="/discover">Discover</Link>
            <Link href="/clubs">Reading rooms</Link>
            <Link href="/services">Book services</Link>
            <Link href="/welcome">How it works</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
          <div className="ah-foot-cols">
            <div>
              <b>Read</b>
              <Link href="/discover">Discover books</Link>
              <Link href="/clubs">Reading rooms</Link>
              <Link href="/dashboard/library">My library</Link>
              <Link href="/dashboard/chat">Ask Mimo</Link>
            </div>
            <div>
              <b>Create</b>
              <Link href="/dashboard/books/new">Publish a book</Link>
              <Link href="/dashboard/studio">Creative Studio</Link>
              <Link href="/dashboard/studio/planner">Marketing planner</Link>
              <Link href="/services">Offer a service</Link>
            </div>
            <div>
              <b>Trust</b>
              <span>Secure hosted checkout</span>
              <span>Private manuscripts</span>
              <span>No card details stored</span>
              <a href="mailto:hello@aao-techsol.com">hello@aao-techsol.com</a>
            </div>
          </div>
          <p className="ah-foot-fine">© {new Date().getFullYear()} BookVerse · Public beta. Made for readers, writers and everyone in between.</p>
        </div>
      </footer>
    </>
  );
}

export function SiteFooter({ greeter = true }: { greeter?: boolean }) {
  void greeter; // The floating Mimo assistant now lives in the root layout.
  const base = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const shareUrl = encodeURIComponent(base || "https://bookverse.app");
  const shareText = encodeURIComponent("BookVerse — a beautiful home for stories, readers and the people who write them.");
  return (
    <>
      <footer style={{ borderTop: "1px solid var(--line)", background: "rgba(255,251,244,0.5)", marginTop: 20 }}>
        <div className="page" style={{ padding: "54px 0 34px" }}>
          <div className="grid" style={{ gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 30 }}>
            <div>
              <Logo />
              <p className="muted small" style={{ maxWidth: 290, marginTop: 12 }}>
                A calm, beautiful home for stories — from first draft to first reader. Open to writers and readers everywhere.
              </p>
              <div className="tag" style={{ marginTop: 14 }}>
                <Icon name="compass" size={13} /> Stories without borders
              </div>
              <div className="row wrap" style={{ gap: 6, marginTop: 14 }}>
                <span className="tiny muted" style={{ marginRight: 2 }}>Share</span>
                <a className="tag tag-plain" href={`https://x.com/intent/post?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noreferrer">X</a>
                <a className="tag tag-plain" href={`https://wa.me/?text=${shareText}%20${shareUrl}`} target="_blank" rel="noreferrer">WhatsApp</a>
                <a className="tag tag-plain" href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} target="_blank" rel="noreferrer">Facebook</a>
              </div>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Read</div>
              <Link href="/discover" className="small muted">Discover books</Link>
              <Link href="/clubs" className="small muted">Reading rooms</Link>
              <Link href="/dashboard/library" className="small muted">My library</Link>
              <Link href="/dashboard/chat" className="small muted">Ask Mimo</Link>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Create</div>
              <Link href="/dashboard/books/new" className="small muted">Publish a book</Link>
              <Link href="/dashboard/studio" className="small muted">Creative Studio</Link>
              <Link href="/dashboard/studio/planner" className="small muted">Marketing planner</Link>
              <Link href="/services" className="small muted">Offer a service</Link>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="eyebrow" style={{ marginBottom: 4 }}>Trust</div>
              <span className="small muted">Secure hosted checkout</span>
              <span className="small muted">Private manuscripts</span>
              <span className="small muted">No card details stored</span>
              <a href="mailto:hello@aao-techsol.com" className="small muted">hello@aao-techsol.com</a>
            </div>
          </div>
          <div className="spread wrap" style={{ marginTop: 36, borderTop: "1px solid var(--line)", paddingTop: 18 }}>
            <span className="tiny muted">© {new Date().getFullYear()} BookVerse · Public beta.</span>
            <span className="tiny muted">Made for readers, writers and everyone in between.</span>
          </div>
        </div>
      </footer>
    </>
  );
}

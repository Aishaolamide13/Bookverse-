import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Terms of Use" };

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. Who we are",
    body: [
      "BookVerse is a place to read, publish, edit, design and promote books. These terms apply to everyone who uses the service.",
      "By creating an account you accept these terms. If you do not accept them, please do not use BookVerse.",
    ],
  },
  {
    heading: "2. Your account",
    body: [
      "Give true information when you sign up, keep your password private, and confirm your email address.",
      "You are responsible for what happens under your account. Tell us at once if you think someone else has access to it.",
    ],
  },
  {
    heading: "3. Your work stays yours",
    body: [
      "You keep all rights to the books, covers, manuscripts and designs you upload. You give BookVerse permission to store and show them only so the service can work.",
      "You must have the right to upload everything you post. Do not upload work that belongs to someone else without permission.",
    ],
  },
  {
    heading: "4. Paid books and free books",
    body: [
      "Free books have free sample chapters for everyone and a full manuscript for signed-in readers. Paid books have free sample chapters for everyone; the full manuscript is only for readers who have paid.",
      "When a reader pays for a paid book, the author receives 85% of the sale price and BookVerse keeps 15%.",
      "Payments are processed by Paystack. BookVerse does not store card details.",
    ],
  },
  {
    heading: "5. Test money",
    body: [
      "While the payment system is in demo mode, balances in your wallet are simulated and cannot be withdrawn. We will say clearly when real payments begin.",
    ],
  },
  {
    heading: "6. Fair use",
    body: [
      "Do not post unlawful, hateful, misleading or harmful content. Do not copy other people’s books, send spam, or attack the service.",
      "We may remove content that breaks these terms, and we may close accounts that keep breaking them.",
    ],
  },
  {
    heading: "7. Copyright complaints",
    body: [
      "If someone published your work without permission, use the report button on the book page or message us through the contact details on this site. We will review the report and act on it.",
    ],
  },
  {
    heading: "8. Changes",
    body: [
      "We may update these terms. When we do, we will change the date on this page and tell signed-in users.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div style={{ minHeight: "100vh", padding: "28px 18px 60px" }}>
      <div className="stack" style={{ gap: 24, maxWidth: 760, margin: "0 auto" }}>
        <Logo />
        <div>
          <div className="eyebrow">Legal</div>
          <h1 style={{ fontSize: "clamp(32px, 7vw, 46px)", marginTop: 8 }}>Terms of Use</h1>
          <p className="muted small" style={{ marginTop: 8 }}>Last updated: 30 December 2026</p>
        </div>
        <div className="card card-pad stack" style={{ gap: 20 }}>
          {SECTIONS.map((section) => (
            <section key={section.heading}>
              <h2 style={{ fontSize: 22, marginBottom: 8 }}>{section.heading}</h2>
              {section.body.map((para, i) => (
                <p key={i} className="small" style={{ color: "var(--ink-soft)", marginBottom: 8, lineHeight: 1.7 }}>{para}</p>
              ))}
            </section>
          ))}
          <div className="soft" style={{ padding: 16 }}>
            <b className="small">Support</b>
            <p className="small muted" style={{ marginTop: 4 }}>
              Need help with your account, a book or a payment? Use the Mimo assistant in your dashboard, or ask for help from the dashboard home page. We answer every real message.
            </p>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 10 }}>
          <Link href="/privacy" className="btn btn-ghost btn-sm">Privacy Policy</Link>
          <Link href="/" className="btn btn-ghost btn-sm">Back to home</Link>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Privacy Policy" };

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "1. What we collect",
    body: [
      "Your name, email address, photo and the profile details you choose to add, such as your pen name, city and website.",
      "The books, manuscripts, samples, designs, messages, club posts and reviews you create.",
      "Basic usage records such as when you sign in and what you read, so your place is saved.",
    ],
  },
  {
    heading: "2. Why we collect it",
    body: [
      "To run your account, show your books to readers, save your reading progress, and process payments with Paystack.",
      "To keep BookVerse safe: we use records to spot abuse and to answer reports.",
      "We do not sell your personal data. We do not show your email address publicly.",
    ],
  },
  {
    heading: "3. Who sees your data",
    body: [
      "Other readers see your public profile, published books and anything you post in clubs, reviews or messages.",
      "Service providers that host the app, database, files and payments see only what they need to do their job.",
      "The writing assistant sends the messages you type there to the AI provider so it can reply.",
    ],
  },
  {
    heading: "4. Your choices",
    body: [
      "You can change your profile details and password at any time in your profile.",
      "You can ask for your account and data to be deleted. We will remove your account and personal details, except records we must keep for payments and tax.",
    ],
  },
  {
    heading: "5. Cookies",
    body: [
      "We use one necessary cookie to keep you signed in. Your theme and font choices stay on your device and are not sent to us.",
    ],
  },
  {
    heading: "6. How long we keep data",
    body: [
      "We keep your account data while your account is open. Payment records are kept as long as the law requires.",
    ],
  },
  {
    heading: "7. Children",
    body: [
      "BookVerse is not meant for children under 13. If you think a child has an account, tell us and we will remove it.",
    ],
  },
  {
    heading: "8. Contact",
    body: [
      "For privacy questions or to delete your account, use the Mimo assistant in your dashboard or the help options on your dashboard home page.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: "100vh", padding: "28px 18px 60px" }}>
      <div className="stack" style={{ gap: 24, maxWidth: 760, margin: "0 auto" }}>
        <Logo />
        <div>
          <div className="eyebrow">Legal</div>
          <h1 style={{ fontSize: "clamp(32px, 7vw, 46px)", marginTop: 8 }}>Privacy Policy</h1>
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
        </div>
        <div className="row wrap" style={{ gap: 10 }}>
          <Link href="/terms" className="btn btn-ghost btn-sm">Terms of Use</Link>
          <Link href="/" className="btn btn-ghost btn-sm">Back to home</Link>
        </div>
      </div>
    </div>
  );
}

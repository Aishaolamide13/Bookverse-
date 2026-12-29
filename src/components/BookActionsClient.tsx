"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

export function BuyButton({ bookId, price, alreadyOwned }: { bookId: string; price: string; alreadyOwned: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function buy() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start the purchase.");
      if (data.alreadyOwned) {
        router.push("/dashboard/library");
        return;
      }
      router.push(`/checkout/${data.orderId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the purchase.");
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <button className="btn btn-lg btn-block" onClick={buy} disabled={busy}>
        {busy ? "Opening checkout…" : alreadyOwned ? "Go to my library" : `Buy for ${price}`}
        <Icon name="arrow" size={16} />
      </button>
      {error && <span className="error-text">{error}</span>}
      <span className="tiny muted center">Secure hosted checkout · card details never touch BookVerse</span>
    </div>
  );
}

export function ReadingListButton({ bookId, initial }: { bookId: string; initial: boolean }) {
  const [inList, setInList] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update your list.");
      setInList(Boolean(data.inList));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your list.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="btn btn-ghost btn-block" onClick={toggle} disabled={busy} aria-pressed={inList}>
        <Icon name="bookmark" size={15} filled={inList} /> {inList ? "On your reading list" : "Add to reading list"}
      </button>
      {error && <span className="error-text tiny">{error}</span>}
    </div>
  );
}

export function ReviewForm({ bookId, existing }: { bookId: string; existing?: { rating: number; body: string } }) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 5);
  const [body, setBody] = useState(existing?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId, rating, body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save your review.");
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your review.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="notice notice-good">Thank you. Your review is on the book page.</div>;

  return (
    <form onSubmit={submit} className="soft" style={{ padding: 16, display: "grid", gap: 10 }}>
      <div className="row" style={{ gap: 4 }} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            style={{ border: 0, background: "transparent", fontSize: 25, color: n <= rating ? "#b07d3e" : "#d9c7ad", lineHeight: 1 }}
          >
            ★
          </button>
        ))}
      </div>
      <textarea className="textarea" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What stayed with you? Be honest and kind." maxLength={2000} />
      {error && <span className="error-text">{error}</span>}
      <div className="spread">
        <span className="tiny muted">Reviews are public with your name.</span>
        <button className="btn btn-sm" disabled={busy}>{busy ? "Saving…" : existing ? "Update review" : "Post review"}</button>
      </div>
    </form>
  );
}

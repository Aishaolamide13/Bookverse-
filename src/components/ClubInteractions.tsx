"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

export function JoinClubButton({ clubId, initialJoined, signedIn }: { clubId: string; initialJoined: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [joined, setJoined] = useState(initialJoined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/clubs/${clubId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update membership.");
      setJoined(Boolean(data.joined));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update membership.");
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) {
    return (
      <a href="/login" className="btn">
        Sign in to join
      </a>
    );
  }
  return (
    <div className="stack" style={{ gap: 6 }}>
      <button className={`btn ${joined ? "btn-ghost" : ""}`} onClick={toggle} disabled={busy}>
        {busy ? "Working…" : joined ? <><Icon name="check" size={15} /> Member — leave club</> : "Join this club"}
      </button>
      {error && <span className="error-text tiny">{error}</span>}
    </div>
  );
}

export function RsvpButton({ eventId, initialGoing, signedIn }: { eventId: string; initialGoing: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [going, setGoing] = useState(initialGoing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save your RSVP.");
      setGoing(Boolean(data.going));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your RSVP.");
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) return <a href="/login" className="btn btn-sm btn-ghost">Sign in to RSVP</a>;
  return (
    <div>
      <button className={`btn btn-sm ${going ? "btn-ghost" : ""}`} onClick={toggle} disabled={busy} aria-pressed={going}>
        {busy ? "Saving…" : going ? "Going ✓" : "RSVP"}
      </button>
      {error && <span className="error-text tiny">{error}</span>}
    </div>
  );
}

export function ClubPostComposer({ clubId, canPost, signedIn }: { clubId: string; canPost: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !body.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/clubs/${clubId}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not post.");
      setBody("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post.");
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) return <p className="small muted">Sign in and join the club to join the conversation.</p>;
  if (!canPost) return <p className="small muted">Join this club to post and reply.</p>;
  return (
    <form onSubmit={submit} className="stack" style={{ gap: 8 }}>
      <textarea className="textarea" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Share a line, a question or a book you cannot stop thinking about…" maxLength={2000} />
      {error && <span className="error-text">{error}</span>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn btn-sm" disabled={busy || !body.trim()}>{busy ? "Posting…" : "Post to club"}</button>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { emitMimoEvent } from "@/components/mimo/MimoContext";

export function ProposalForm({ listingId, suggested, signedIn }: { listingId: string; suggested: number; signedIn: boolean }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(Math.round(suggested / 100)));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, message, amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the proposal.");
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the proposal.");
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) {
    return <a href={`/login?next=/services/${listingId}`} className="btn btn-block">Sign in to send a proposal</a>;
  }
  if (done) {
    return <div className="notice notice-good"><Icon name="check" size={15} /> Proposal sent. The provider will reply in your marketplace desk.</div>;
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 12 }}>
      <div className="field">
        <label className="label" htmlFor="offer">Your budget (₦)</label>
        <input id="offer" className="input" type="number" min={100} step="100" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div className="field">
        <label className="label" htmlFor="brief">The brief</label>
        <textarea id="brief" className="textarea" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell the provider about your book, word count, deadline and what you need." maxLength={2000} />
      </div>
      {error && <span className="error-text">{error}</span>}
      <button className="btn btn-block" disabled={busy}>{busy ? "Sending…" : "Send proposal"}</button>
      <span className="tiny muted center">No payment is collected in the beta. Service earnings are recorded as test funds when an order completes.</span>
    </form>
  );
}

export function ContactProvider({ providerId, signedIn }: { providerId: string; signedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/messages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: providerId, body, subject: "Question about a service" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the message.");
      router.push(`/dashboard/messages/${data.threadId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
      setBusy(false);
    }
  }

  if (!signedIn) return null;
  if (!open) return <button className="btn btn-ghost btn-block btn-sm" onClick={() => setOpen(true)}><Icon name="mail" size={14} /> Ask a question first</button>;
  return (
    <form onSubmit={submit} className="soft stack" style={{ padding: 12, gap: 8 }}>
      <textarea className="textarea" rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ask about scope, timing or samples…" maxLength={4000} />
      {error && <span className="error-text tiny">{error}</span>}
      <div className="row" style={{ justifyContent: "flex-end", gap: 6 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn btn-sm" disabled={busy || !body.trim()}>{busy ? "Sending…" : "Send"}</button>
      </div>
    </form>
  );
}

export function ProposalActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  if (status !== "pending") return <span className="tag tag-plain">{status}</span>;

  async function act(action: "accept" | "decline") {
    if (busy) return;
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/proposals/${id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not answer the proposal.");
      if (action === "accept") emitMimoEvent("new_order");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not answer the proposal.");
      emitMimoEvent("error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="stack" style={{ gap: 5, alignItems: "flex-end" }}>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => act("decline")} disabled={Boolean(busy)}>{busy === "decline" ? "…" : "Decline"}</button>
        <button className="btn btn-sm" onClick={() => act("accept")} disabled={Boolean(busy)}>{busy === "accept" ? "…" : "Accept"}</button>
      </div>
      {error && <span className="error-text tiny">{error}</span>}
    </div>
  );
}

export function ServiceOrderActions({ id, status, role }: { id: string; status: string; role: "client" | "provider" }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function act(action: "deliver" | "complete" | "cancel") {
    if (busy) return;
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/service-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update the order.");
      if (action === "complete") emitMimoEvent("order_completed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the order.");
      emitMimoEvent("error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="stack" style={{ gap: 5 }}>
      <div className="row wrap" style={{ gap: 6, justifyContent: "flex-end" }}>
        {role === "provider" && status === "active" && <button className="btn btn-sm" onClick={() => act("deliver")} disabled={Boolean(busy)}>{busy === "deliver" ? "…" : "Mark delivered"}</button>}
        {role === "client" && status === "delivered" && <button className="btn btn-sm" onClick={() => act("complete")} disabled={Boolean(busy)}>{busy === "complete" ? "…" : "Accept & complete"}</button>}
        {(status === "active" || status === "delivered") && <button className="btn btn-ghost btn-sm" onClick={() => act("cancel")} disabled={Boolean(busy)}>{busy === "cancel" ? "…" : "Cancel"}</button>}
        {status === "completed" && <span className="tag tag-good"><Icon name="check" size={12} /> Completed</span>}
      </div>
      {error && <span className="error-text tiny">{error}</span>}
    </div>
  );
}

export function ListingForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [days, setDays] = useState("7");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, description, amount: price, delivery_days: Number(days) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create the listing.");
      setTitle("");
      setDescription("");
      setPrice("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the listing.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return <button className="btn btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> Offer a service</button>;
  }
  return (
    <form onSubmit={submit} className="card card-pad stack" style={{ gap: 12, width: "100%", marginTop: 10 }}>
      <div className="spread"><h3 style={{ fontSize: 20 }}>New service listing</h3><button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" size={15} /></button></div>
      <div className="field"><label className="label">Title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} placeholder="Developmental edit for a 70k-word novel" /></div>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="field"><label className="label">Category</label><select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>{SERVICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="field"><label className="label">Price (₦)</label><input className="input" type="number" min={500} step="500" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
      </div>
      <div className="field"><label className="label">Delivery days</label><input className="input" type="number" min={1} max={120} value={days} onChange={(e) => setDays(e.target.value)} /></div>
      <div className="field"><label className="label">What you deliver</label><textarea className="textarea" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="Scope, process, what the author receives, and what you need from them." maxLength={4000} /></div>
      {error && <span className="error-text">{error}</span>}
      <button className="btn" disabled={busy}>{busy ? "Creating…" : "Publish listing"}</button>
    </form>
  );
}

export function ListingToggle({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost btn-sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/services", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status: status === "active" ? "paused" : "active" }),
        }).catch(() => {});
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "…" : status === "active" ? "Pause" : "Activate"}
    </button>
  );
}

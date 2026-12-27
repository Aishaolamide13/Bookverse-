"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { relativeTime } from "@/lib/money";

type Message = { id: string; sender_id: string; body: string; created_at: string; sender_name: string; is_mine: boolean };

export function MessageThread({ threadId, initialMessages, meId, canSend }: { threadId: string; initialMessages: Message[]; meId: string; canSend: boolean }) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !body.trim()) return;
    const text = body.trim();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, body: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the message.");
      setMessages((current) => [
        ...current,
        { id: `local_${Date.now()}`, sender_id: meId, body: text, created_at: new Date().toISOString(), sender_name: "You", is_mine: true },
      ]);
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 12 }}>
      <div style={{ maxHeight: "calc(100vh - 330px)", minHeight: 300, overflowY: "auto", padding: "18px 4px" }}>
        {messages.map((message) => (
          <div key={message.id} style={{ display: "flex", justifyContent: message.is_mine ? "flex-end" : "flex-start", marginBottom: 12 }}>
            <div style={{ maxWidth: "78%" }}>
              <div className={`chat-msg ${message.is_mine ? "chat-user" : "chat-ai"}`} style={{ marginBottom: 4 }}>{message.body}</div>
              <div className="tiny muted" style={{ textAlign: message.is_mine ? "right" : "left" }}>
                {message.is_mine ? "You" : message.sender_name} · {relativeTime(message.created_at)}
              </div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {canSend ? (
        <form onSubmit={send} className="stack" style={{ gap: 7 }}>
          <div className="row" style={{ gap: 8, alignItems: "flex-end" }}>
            <textarea
              className="chat-input"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your message…"
              maxLength={4000}
              rows={2}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(e);
                }
              }}
            />
            <button className="btn" disabled={busy || !body.trim()} aria-label="Send message" style={{ height: 46, width: 46, padding: 0 }}>
              <Icon name="send" size={17} />
            </button>
          </div>
          {error && <span className="error-text">{error}</span>}
          <span className="tiny muted">Enter sends · Shift + Enter adds a line</span>
        </form>
      ) : (
        <div className="notice"><Icon name="lock" size={15} /> This thread is read-only for you.</div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { relativeTime } from "@/lib/money";
import { emitMimoEvent } from "@/components/mimo/MimoContext";

type Conversation = { id: string; title: string; created_at: string; updated_at: string; count?: number };
type Message = { id: string; role: "user" | "assistant"; content: string; created_at: string };

const SUGGESTIONS = [
  { icon: "sparkles" as const, label: "Book idea", prompt: "Give me five original book ideas for a literary novel. Each idea needs a premise, a central conflict and a one-line hook." },
  { icon: "text" as const, label: "Blurb", prompt: "Write a back-cover blurb for my novel about a family fighting over a house. Give me three versions: warm, tense and spare." },
  { icon: "users" as const, label: "Characters", prompt: "Help me build a cast of five characters for a family drama. Give each a want, a wound, a secret and a voice tic." },
  { icon: "trend" as const, label: "Launch plan", prompt: "Make a 14-day launch plan for my new novel, with hooks, captions, hashtags and posting times for my readers." },
];

function renderInline(text: string, key: number) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <span key={key}>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}

function Markdownish({ text }: { text: string }) {
  const lines = text.split(/\n/);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} style={{ height: 5 }} />;
        if (/^#{1,3}\s/.test(trimmed)) {
          return <div key={i} style={{ fontWeight: 700, marginTop: 6, fontSize: 15 }}>{trimmed.replace(/^#{1,3}\s/, "")}</div>;
        }
        if (/^[-•*]\s/.test(trimmed)) {
          return (
            <div key={i} className="row" style={{ gap: 8, alignItems: "flex-start" }}>
              <span style={{ color: "var(--clay)", lineHeight: 1.6 }}>•</span>
              <span>{renderInline(trimmed.replace(/^[-•*]\s/, ""), i)}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          return (
            <div key={i} className="row" style={{ gap: 8, alignItems: "flex-start" }}>
              <span style={{ color: "var(--clay)", fontWeight: 700 }}>{trimmed.match(/^\d+/)?.[0]}.</span>
              <span>{renderInline(trimmed.replace(/^\d+\.\s/, ""), i)}</span>
            </div>
          );
        }
        return <div key={i}>{renderInline(trimmed, i)}</div>;
      })}
    </div>
  );
}

export function ChatClient({ configured, userName }: { configured: boolean; userName: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string; retryable?: boolean } | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [copied, setCopied] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const seq = useRef(0);

  const active = conversations.find((c) => c.id === activeId) || null;

  const scrollBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/conversations");
      const data = await res.json();
      if (res.ok) setConversations(data.conversations);
    } catch {
      // The list re-tries on next action.
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  // Grow the message box with the text, like a chat app.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  const openConversation = useCallback(async (id: string) => {
    const token = ++seq.current;
    setActiveId(id);
    setHistoryOpen(false);
    setMessages([]);
    setHasMore(false);
    setError(null);
    setRenaming(false);
    setConfirmDelete(false);
    setLoadingThread(true);
    try {
      const res = await fetch(`/api/chat/conversations/${id}`);
      const data = await res.json();
      if (token !== seq.current) return;
      if (!res.ok) throw new Error(data.error || "Could not open that chat.");
      setMessages(data.messages);
      setHasMore(Boolean(data.hasMore));
      requestAnimationFrame(() => scrollBottom(false));
    } catch (err) {
      if (token === seq.current) setError({ message: err instanceof Error ? err.message : "Could not open that chat." });
    } finally {
      if (token === seq.current) setLoadingThread(false);
    }
  }, [scrollBottom]);

  async function newChat() {
    if (sending) return;
    setError(null);
    try {
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New chat" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start a new chat.");
      seq.current++;
      setActiveId(data.conversation.id);
      setMessages([]);
      setDraft("");
      setHasMore(false);
      setHistoryOpen(false);
      setConfirmDelete(false);
      setRenaming(false);
      await loadConversations();
      inputRef.current?.focus();
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "Could not start a new chat." });
    }
  }

  async function send(override?: string) {
    const content = (override ?? draft).trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    emitMimoEvent("thinking");
    let hadError = false;
    let conversationId = activeId;
    try {
      if (!conversationId) {
        const created = await fetch("/api/chat/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "New chat" }),
        });
        const createdData = await created.json();
        if (!created.ok) throw new Error(createdData.error || "Could not start a chat.");
        conversationId = createdData.conversation.id;
        setActiveId(conversationId);
        setMessages([]);
      }
      setDraft("");
      const optimistic: Message = { id: `temp_${Date.now()}`, role: "user", content, created_at: new Date().toISOString() };
      setMessages((current) => [...current, optimistic]);
      requestAnimationFrame(() => scrollBottom());

      const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) {
        hadError = true;
        setError({ message: data.error || "Mimo could not answer.", code: data.code, retryable: data.retryable });
        if (data.userMessage) {
          setMessages((current) => current.map((m) => (m.id === optimistic.id ? data.userMessage : m)));
        }
        if (conversationId) void openConversation(conversationId);
      } else {
        setMessages((current) => [
          ...current.filter((m) => m.id !== optimistic.id),
          data.userMessage ?? optimistic,
          data.assistant,
        ]);
        requestAnimationFrame(() => scrollBottom());
      }
      void loadConversations();
    } catch (err) {
      hadError = true;
      setError({ message: err instanceof Error ? err.message : "Mimo could not answer.", retryable: true });
    } finally {
      setSending(false);
      emitMimoEvent(hadError ? "error" : "idle");
    }
  }

  async function regenerate() {
    if (!activeId || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/chat/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error || "Could not regenerate the reply.", retryable: data.retryable });
      } else {
        setMessages((current) => {
          const cleaned = [...current];
          while (cleaned.length && cleaned[cleaned.length - 1].role === "assistant") cleaned.pop();
          return [...cleaned, data.assistant];
        });
        requestAnimationFrame(() => scrollBottom());
      }
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "Could not regenerate the reply.", retryable: true });
    } finally {
      setSending(false);
    }
  }

  async function loadEarlier() {
    if (!activeId || !messages.length || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/chat/conversations/${activeId}?before=${encodeURIComponent(messages[0].created_at)}`);
      const data = await res.json();
      if (res.ok) {
        setMessages((current) => [...data.messages, ...current]);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  async function saveTitle() {
    if (!activeId || !titleDraft.trim()) return;
    const title = titleDraft.trim();
    const res = await fetch(`/api/chat/conversations/${activeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (res.ok) {
      setConversations((current) => current.map((c) => (c.id === activeId ? { ...c, title } : c)));
      setRenaming(false);
    }
  }

  async function removeConversation() {
    if (!activeId) return;
    const res = await fetch(`/api/chat/conversations/${activeId}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = conversations.filter((c) => c.id !== activeId);
      setConversations(remaining);
      setActiveId(remaining[0]?.id ?? null);
      setMessages([]);
      setConfirmDelete(false);
      if (remaining[0]) void openConversation(remaining[0].id);
      void loadConversations();
    }
  }

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      setError({ message: "Your browser blocked clipboard access. Select the text and copy it manually." });
    }
  }

  const lastMessage = messages[messages.length - 1];
  const canRegenerate = Boolean(activeId) && lastMessage?.role === "assistant" && !sending;

  return (
    <div className="chat-layout">
      <aside className={`chat-side ${historyOpen ? "open" : ""}`}>
        <div className="chat-side-head">
          <button className="btn btn-sm btn-block" onClick={newChat} disabled={sending}>
            <Icon name="plus" size={14} /> New chat
          </button>
          <div className="spread" style={{ marginTop: 10 }}>
            <span className="tiny muted">Your conversations</span>
            <button className="icon-btn only-mobile" aria-label="Close history" onClick={() => setHistoryOpen(false)} style={{ width: 28, height: 28 }}>
              <Icon name="close" size={13} />
            </button>
          </div>
        </div>
        <div className="chat-list">
          {loadingList ? (
            <div className="stack" style={{ gap: 8, padding: 6 }}>
              {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 34 }} />)}
            </div>
          ) : conversations.length === 0 ? (
            <div style={{ padding: 12 }}>
              <Mascot size={46} mood="idle" />
              <p className="tiny muted" style={{ marginTop: 8 }}>No chats yet. Start one — it gets its own saved history.</p>
            </div>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`chat-item ${conversation.id === activeId ? "active" : ""}`}
                onClick={() => void openConversation(conversation.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") void openConversation(conversation.id); }}
              >
                <Icon name="chat" size={14} style={{ flex: "none", opacity: 0.6 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{conversation.title}</div>
                  <div className="tiny muted" style={{ fontSize: 10.5 }}>{relativeTime(conversation.updated_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
        <div style={{ padding: 12, borderTop: "1px solid var(--line)" }}>
          <div className="row" style={{ gap: 7 }}>
            <Mascot size={28} mood="happy" />
            <span className="tiny muted">Saved automatically.</span>
          </div>
        </div>
      </aside>

      <div className="chat-main">
        <div className="spread" style={{ padding: "12px 18px", borderBottom: "1px solid var(--line)", gap: 10 }}>
          <div className="row" style={{ gap: 8, minWidth: 0 }}>
            <Link href="/dashboard" className="icon-btn only-mobile chat-back" aria-label="Back to dashboard" style={{ width: 34, height: 34, flex: "none" }}>
              <Icon name="back" size={16} />
            </Link>
            <button className="icon-btn only-mobile" aria-label="Open conversations" onClick={() => setHistoryOpen(true)} style={{ width: 34, height: 34, flex: "none" }}>
              <Icon name="menu" size={15} />
            </button>
            <Mascot size={30} mood={sending ? "think" : "happy"} />
            {renaming ? (
              <div className="row" style={{ gap: 5 }}>
                <input className="input" value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} maxLength={80} style={{ padding: "5px 9px", fontSize: 13, width: 190 }} autoFocus onKeyDown={(e) => { if (e.key === "Enter") void saveTitle(); }} />
                <button className="btn btn-sm" onClick={() => void saveTitle()}>Save</button>
                <button className="icon-btn" onClick={() => setRenaming(false)} style={{ width: 30, height: 30 }} aria-label="Cancel rename"><Icon name="close" size={13} /></button>
              </div>
            ) : (
              <div style={{ minWidth: 0 }}>
                <div className="serif" style={{ fontSize: 17, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {active?.title ?? "New chat"}
                </div>
                <div className="tiny muted">Mimo · writing assistant · saved to your account</div>
              </div>
            )}
          </div>
          {activeId && !renaming && (
            <div className="row" style={{ gap: 4, flex: "none" }}>
              <button className="icon-btn" title="Rename chat" aria-label="Rename chat" onClick={() => { setRenaming(true); setTitleDraft(active?.title ?? ""); }} style={{ width: 32, height: 32 }}>
                <Icon name="edit" size={14} />
              </button>
              {confirmDelete ? (
                <>
                  <button className="btn btn-danger btn-sm" onClick={() => void removeConversation()}>Delete</button>
                  <button className="icon-btn" onClick={() => setConfirmDelete(false)} style={{ width: 32, height: 32 }} aria-label="Keep chat"><Icon name="close" size={13} /></button>
                </>
              ) : (
                <button className="icon-btn" title="Delete chat" aria-label="Delete chat" onClick={() => setConfirmDelete(true)} style={{ width: 32, height: 32 }}>
                  <Icon name="trash" size={14} />
                </button>
              )}
            </div>
          )}
        </div>

        {!configured && (
          <div style={{ padding: "12px 18px 0" }}>
            <div className="notice notice-bad" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <b>The AI key is not set on this server.</b>
              <span className="tiny" style={{ lineHeight: 1.7 }}>
                Add one key to the server environment: <code>GEMINI_API_KEY</code> (free at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>aistudio.google.com/app/apikey</a>), or an OpenAI-compatible key such as <code>OPENROUTER_API_KEY</code>, <code>GROQ_API_KEY</code> or <code>DEEPSEEK_API_KEY</code>. For Vercel: Project → Settings → Environment Variables. Then restart the app.
                No replies are invented while the key is missing.
              </span>
            </div>
          </div>
        )}

        <div className="chat-scroll" ref={scrollRef}>
          {loadingThread ? (
            <div className="stack" style={{ gap: 12 }}>
              <div className="skeleton" style={{ height: 62, width: "60%" }} />
              <div className="skeleton" style={{ height: 90, width: "78%", marginLeft: "auto" }} />
              <div className="skeleton" style={{ height: 70, width: "55%" }} />
            </div>
          ) : messages.length === 0 ? (
            <div style={{ maxWidth: 640, margin: "20px auto 0" }}>
              <Mascot size={72} mood="wave" />
              <h2 style={{ fontSize: 30, marginTop: 10 }}>Hello {userName}. What are we writing?</h2>
              <p className="muted" style={{ marginTop: 8 }}>
                I can shape an idea, break a plot, critique a chapter, write a blurb, plan a launch or tell you which professional to hire.
                Each chat keeps its own history, so start a new one for a new book.
              </p>
              <div className="grid grid-2" style={{ gap: 10, marginTop: 20 }}>
                {SUGGESTIONS.map((s) => (
                  <button key={s.label} className="card card-pad card-hover" style={{ textAlign: "left", border: "1px solid var(--line)" }} onClick={() => void send(s.prompt)} disabled={sending}>
                    <div className="row" style={{ gap: 8, marginBottom: 4 }}>
                      <Icon name={s.icon} size={15} style={{ color: "var(--clay)" }} />
                      <b style={{ fontSize: 13.5 }}>{s.label}</b>
                    </div>
                    <span className="tiny muted" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{s.prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {hasMore && (
                <div style={{ textAlign: "center", marginBottom: 18 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => void loadEarlier()} disabled={loadingMore}>
                    {loadingMore ? "Loading…" : "Load earlier messages"}
                  </button>
                </div>
              )}
              {messages.map((message) => (
                <div key={message.id}>
                  <div className={`chat-msg ${message.role === "user" ? "chat-user" : "chat-ai"}`}>
                    {message.role === "assistant" ? (
                      <div className="row" style={{ gap: 7, marginBottom: 6 }}>
                        <Mascot size={22} mood="happy" />
                        <span className="tiny" style={{ fontWeight: 700, opacity: 0.7 }}>Mimo</span>
                      </div>
                    ) : null}
                    {message.role === "assistant" ? <Markdownish text={message.content} /> : message.content}
                  </div>
                  <div className="chat-actions" style={{ justifyContent: message.role === "user" ? "flex-end" : "flex-start", paddingRight: message.role === "user" ? 8 : 0 }}>
                    <button className="btn btn-ghost btn-sm" style={{ padding: "4px 9px", fontSize: 11 }} onClick={() => void copy(message.content, message.id)}>
                      <Icon name="copy" size={12} /> {copied === message.id ? "Copied" : "Copy"}
                    </button>
                    {message.role === "user" && (
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ padding: "4px 9px", fontSize: 11 }}
                        onClick={() => { setDraft(message.content); inputRef.current?.focus(); }}
                        disabled={sending}
                      >
                        <Icon name="edit" size={12} /> Edit & resend
                      </button>
                    )}
                    {message.role === "assistant" && message.id === lastMessage?.id && (
                      <button className="btn btn-ghost btn-sm" style={{ padding: "4px 9px", fontSize: 11 }} onClick={() => void regenerate()} disabled={!canRegenerate}>
                        <Icon name="refresh" size={12} /> Regenerate
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="chat-msg chat-ai row" style={{ gap: 10, alignItems: "center" }}>
                  <Mascot size={26} mood="think" />
                  <span className="small muted">Mimo is thinking…</span>
                </div>
              )}
            </>
          )}
        </div>

        {error && (
          <div style={{ padding: "0 18px 8px" }}>
            <div className="notice notice-bad" style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
              <span>{error.message}</span>
              <div className="row" style={{ gap: 8 }}>
                {error.retryable && activeId && messages.some((m) => m.role === "user") && (
                  <button className="btn btn-sm" onClick={() => void regenerate()} disabled={sending}><Icon name="refresh" size={13} /> Retry</button>
                )}
                <button className="btn btn-ghost btn-sm" onClick={() => setError(null)}>Dismiss</button>
              </div>
            </div>
          </div>
        )}

        <div className="chat-input-wrap">
          <div className="row" style={{ alignItems: "flex-end", gap: 8 }}>
            <textarea
              ref={inputRef}
              className="chat-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={configured ? "Ask about plot, characters, blurbs, publishing or marketing…" : "The assistant is not switched on yet. Please try again later."}
              maxLength={8000}
              rows={1}
              disabled={sending}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <button className="btn" style={{ height: 46, width: 46, padding: 0, flex: "none" }} onClick={() => void send()} disabled={sending || !draft.trim()} aria-label="Send message">
              <Icon name="send" size={17} />
            </button>
          </div>
          <div className="spread" style={{ marginTop: 6 }}>
            <span className="tiny muted chat-hint">Enter sends · Shift+Enter adds a line · Saved automatically</span>
            <span className="tiny muted hide-mobile"><Link href="/dashboard/studio" style={{ textDecoration: "underline" }}>Open the Studio</Link></span>
          </div>
        </div>
      </div>
    </div>
  );
}

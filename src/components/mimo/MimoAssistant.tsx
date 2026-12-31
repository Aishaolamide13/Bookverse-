"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { localHelp, LOCAL_HELP_NOTE, quickActions } from "@/lib/mimoHelp";
import { roleGreeting } from "@/lib/mimoShared";
import { listVoices, speak, speechSupported, stopSpeaking } from "@/lib/speech";
import { useMimo } from "./MimoContext";
import { MimoCharacter } from "./MimoCharacter";

type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  failed?: boolean;
};

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

const uid = () => `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

function MimoRichText({ text }: { text: string }) {
  const lines = text.split(/\n/);
  const inline = (line: string, key: number) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
    return (
      <span key={key}>
        {parts.map((part, i) =>
          part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
        )}
      </span>
    );
  };
  return (
    <div className="mimo-msg-text">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} style={{ height: 6 }} />;
        if (/^#{1,3}\s/.test(trimmed)) {
          return <div key={i} className="mimo-msg-h">{inline(trimmed.replace(/^#{1,3}\s/, ""), i)}</div>;
        }
        if (/^[-•*]\s/.test(trimmed)) {
          return (
            <div key={i} className="mimo-msg-li">
              <span aria-hidden="true">•</span>
              <span>{inline(trimmed.replace(/^[-•*]\s/, ""), i)}</span>
            </div>
          );
        }
        return <div key={i}>{inline(trimmed, i)}</div>;
      })}
    </div>
  );
}

export function MimoAssistant() {
  const router = useRouter();
  const {
    config,
    user,
    state,
    voiceOn,
    bubble,
    roleGroup,
    setOpen,
    open,
    setVoiceOn,
    savePrefs,
    dismissBubble,
    hideMimo,
    playState,
    react,
  } = useMimo();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState("");
  const [canSpeak, setCanSpeak] = useState(false);
  const [voices, setVoices] = useState<{ uri: string; name: string; lang: string }[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>("");
  const [micSupported, setMicSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  const firstName = user?.firstName || "";
  const actions = useMemo(() => quickActions(roleGroup, Boolean(user)), [roleGroup, user]);

  const startGreeting = useCallback(() => {
    const text = roleGreeting(config, {
      firstName,
      role: user?.primaryRole,
      hour: new Date().getHours(),
      seed: Math.floor(Math.random() * 1000),
    });
    setMessages([{ id: uid(), role: "assistant", content: text }]);
  }, [config, firstName, user?.primaryRole]);

  const scrollToEnd = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Grow the input with the text.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  // Detect speech and microphone support on the client only.
  useEffect(() => {
    setCanSpeak(speechSupported());
    const w = window as unknown as {
      SpeechRecognition?: new () => RecognitionLike;
      webkitSpeechRecognition?: new () => RecognitionLike;
    };
    setMicSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    try {
      setVoiceURI(window.localStorage.getItem("mimo:voiceURI") || "");
    } catch {
      setVoiceURI("");
    }
  }, []);

  // Load browser voices when the panel opens.
  useEffect(() => {
    if (!open || !canSpeak) return;
    const refresh = () => {
      setVoices(listVoices().map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang })));
    };
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, [open, canSpeak]);

  const speakMessage = useCallback(
    (msg: ChatMsg) => {
      if (!speechSupported()) {
        setSpeechError("This browser does not support voice. The text is shown in the chat.");
        return;
      }
      setSpeechError("");
      const ok = speak(msg.content, {
        voiceURI: voiceURI || null,
        onStart: () => setSpeakingId(msg.id),
        onEnd: () => setSpeakingId((current) => (current === msg.id ? null : current)),
        onError: () => {
          setSpeakingId(null);
          setSpeechError("Speech could not play on this device.");
        },
      });
      if (!ok) setSpeechError("Speech could not play on this device.");
      else setSpeakingId(msg.id);
    },
    [voiceURI],
  );

  const lastAssistant = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant") return messages[i];
    }
    return null;
  }, [messages]);

  // Opening logic: dismiss the bubble, greet, focus.
  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeakingId(null);
      setListening(false);
      recognitionRef.current?.stop();
      return;
    }
    dismissBubble();
    setSpeechError("");
    if (messagesRef.current.length === 0) startGreeting();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 240);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the newest message in view and read it aloud only when the user turned voice on.
  const lastMessageId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => scrollToEnd(true));
    const last = messages[messages.length - 1];
    if (!last || last.role !== "assistant" || last.failed) return;
    if (last.id.startsWith("greet_")) return;
    if (voiceOnRef.current) speakMessage(last);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastMessageId, open]);

  useEffect(() => () => {
    stopSpeaking();
    recognitionRef.current?.stop();
  }, []);

  function toggleVoice() {
    const next = !voiceOn;
    setVoiceOn(next);
    setSpeechError("");
    if (next) {
      if (!speechSupported()) {
        setSpeechError("This browser does not support voice. The text is always shown.");
        return;
      }
      const target = lastAssistant;
      const line = target ? target.content : "Hello, I'm Mimo. Voice is on.";
      const ok = speak(line, {
        voiceURI: voiceURI || null,
        onStart: () => setSpeakingId(target?.id ?? "confirm"),
        onEnd: () => setSpeakingId(null),
        onError: () => {
          setSpeakingId(null);
          setSpeechError("Speech could not play on this device.");
        },
      });
      if (!ok) setSpeakingId(null);
      else setSpeakingId(target?.id ?? "confirm");
    } else {
      stopSpeaking();
      setSpeakingId(null);
    }
  }

  function replay() {
    if (!lastAssistant) return;
    speakMessage(lastAssistant);
  }

  function changeVoice(uri: string) {
    setVoiceURI(uri);
    try {
      window.localStorage.setItem("mimo:voiceURI", uri);
    } catch {
      // Local storage is optional.
    }
    savePrefs({ voiceURI: uri });
    setSpeechError("");
    speak("Hello, I'm Mimo, your BookVerse assistant.", {
      voiceURI: uri || null,
      onStart: () => setSpeakingId("preview"),
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeechError("Speech could not play on this device."),
    });
    setSpeakingId("preview");
  }

  function addAssistant(msg: ChatMsg, speakIt: boolean) {
    setMessages((prev) => [...prev, msg]);
    if (speakIt && voiceOnRef.current) speakMessage(msg);
  }

  function localAnswer(content: string, note: string, failed = false): ChatMsg {
    const help = localHelp(content, roleGroup);
    const fallback =
      roleGroup === "author"
        ? "I can still help with publishing, uploads, pricing, blurbs, earnings, marketing and finding an editor. Pick a quick action below or ask about one of them."
        : roleGroup === "provider"
          ? "I can still help with service listings, orders, proposals and earnings. Pick a quick action below or ask about one of them."
          : roleGroup === "publisher"
            ? "I can still help with submissions, authors and the publishing workflow. Pick a quick action below."
            : "I can still help you discover books, open your library, understand previews and find reviews. Pick a quick action below.";
    return {
      id: uid(),
      role: "assistant",
      content: help ? help.text : fallback,
      note,
      href: help?.href,
      linkLabel: help?.label,
      failed,
    };
  }

  async function send(override?: string) {
    const content = (override ?? draft).trim();
    if (!content || sending) return;
    setDraft("");
    setMicError("");
    setSpeakingId(null);
    stopSpeaking();
    const userMsg: ChatMsg = { id: uid(), role: "user", content };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    playState("thinking", 60000);
    requestAnimationFrame(() => scrollToEnd(true));

    try {
      if (!config.configured) {
        addAssistant(localAnswer(content, LOCAL_HELP_NOTE), false);
        return;
      }
      if (!user) {
        addAssistant(
          localAnswer(content, "Sign in to use the full Mimo AI assistant and keep your chats. This answer is a ready-made guide from BookVerse."),
          false,
        );
        return;
      }

      let cid = conversationId;
      if (!cid) {
        const created = await fetch("/api/chat/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: `Mimo: ${content.replace(/\s+/g, " ").slice(0, 48)}` }),
        });
        const createdData = await created.json().catch(() => ({}));
        if (!created.ok || !createdData?.conversation?.id) {
          throw new Error(createdData?.error || "Could not start a chat.");
        }
        cid = createdData.conversation.id as string;
        setConversationId(cid);
      }

      const res = await fetch(`/api/chat/conversations/${cid}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const reason = data?.error || `The assistant returned an error (${res.status}).`;
        const help = localHelp(content, roleGroup);
        addAssistant(
          localAnswer(
            content,
            `The AI assistant did not answer: ${reason}${help ? ` ${LOCAL_HELP_NOTE}` : " Please try again in a moment."}`,
            true,
          ),
          false,
        );
        return;
      }
      const reply = typeof data?.assistant?.content === "string" ? data.assistant.content.trim() : "";
      if (!reply) {
        addAssistant(localAnswer(content, "The AI assistant returned an empty reply. Please try again.", true), false);
        return;
      }
      addAssistant({ id: data.assistant.id || uid(), role: "assistant", content: reply }, true);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Could not reach the assistant.";
      addAssistant(
        localAnswer(content, `The AI assistant did not answer: ${reason}${localHelp(content, roleGroup) ? ` ${LOCAL_HELP_NOTE}` : " Check your connection and try again."}`, true),
        false,
      );
    } finally {
      setSending(false);
      react("idle");
    }
  }

  function clearConversation() {
    stopSpeaking();
    setSpeakingId(null);
    setDraft("");
    setSending(false);
    setMicError("");
    setSpeechError("");
    setConversationId(null);
    const text = roleGreeting(config, {
      firstName,
      role: user?.primaryRole,
      hour: new Date().getHours(),
      seed: Math.floor(Math.random() * 1000),
    });
    setMessages([{ id: uid(), role: "assistant", content: text }]);
  }

  function closePanel(stopAudio = true) {
    if (stopAudio) {
      stopSpeaking();
      setSpeakingId(null);
    }
    setOpen(false);
  }

  function toggleMic() {
    if (!micSupported || sending) return;
    setMicError("");
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => RecognitionLike;
      webkitSpeechRecognition?: new () => RecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i += 1) {
          text += event.results[i][0]?.transcript ?? "";
        }
        setDraft(text);
      };
      recognition.onerror = (event) => {
        const code = event.error || "";
        setMicError(
          code === "not-allowed" || code === "service-not-allowed"
            ? "Microphone access was not allowed. You can type your message instead."
            : "The microphone did not catch that. Try again or type your message.",
        );
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setMicError("The microphone could not start. You can type your message instead.");
      setListening(false);
    }
  }

  function handleQuick(action: { href?: string; prompt?: string; label: string }) {
    if (action.href) {
      closePanel(false);
      router.push(action.href);
      return;
    }
    if (action.prompt) void send(action.prompt);
  }

  const fabState = state;
  const headerState = sending ? "thinking" : speakingId ? "explaining" : "idle";

  return (
    <div className="mimo-root" data-mimo-state={state}>
      {!open && bubble && (
        <div className="mimo-bubble" role="status" aria-live="polite">
          <button type="button" className="mimo-bubble-main" onClick={() => setOpen(true)}>
            <span className="mimo-bubble-name">Mimo</span>
            <span className="mimo-bubble-text">{bubble.text}</span>
          </button>
          <button type="button" className="mimo-bubble-x" onClick={dismissBubble} aria-label="Dismiss message">
            <Icon name="close" size={12} />
          </button>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="mimo-fab"
          onClick={() => setOpen(true)}
          aria-label={`Open Mimo assistant${bubble ? `: ${bubble.text}` : ""}`}
          aria-expanded={false}
          title="Ask Mimo"
        >
          <MimoCharacter state={fabState} size={64} eager />
        </button>
      )}

      {open && (
        <section className="mimo-panel" role="dialog" aria-label="Chat with Mimo, your BookVerse Assistant" aria-modal="false">
          <div className="mimo-head">
            <div className="mimo-head-id">
              <span className={`mimo-head-portrait ${speakingId ? "is-speaking" : ""}`}>
                <MimoCharacter state={headerState} size={44} eager />
              </span>
              <span className="mimo-head-text">
                <b>Mimo</b>
                <span>Your BookVerse Assistant</span>
              </span>
            </div>
            <div className="mimo-head-actions">
              <button
                type="button"
                className={`mimo-iconbtn ${voiceOn ? "is-on" : ""}`}
                onClick={toggleVoice}
                aria-pressed={voiceOn}
                aria-label={voiceOn ? "Turn Mimo's voice off" : "Turn Mimo's voice on"}
                title={voiceOn ? "Voice is on" : "Voice is off"}
              >
                <Icon name={voiceOn ? "volume" : "volumeOff"} size={17} />
              </button>
              <button
                type="button"
                className="mimo-iconbtn"
                onClick={replay}
                disabled={!lastAssistant}
                aria-label="Replay the last reply"
                title="Replay last reply"
              >
                <Icon name="refresh" size={16} />
              </button>
              <button
                type="button"
                className="mimo-iconbtn"
                onClick={clearConversation}
                aria-label="Clear conversation"
                title="Clear conversation"
              >
                <Icon name="trash" size={16} />
              </button>
              <button
                type="button"
                className="mimo-iconbtn mimo-head-min"
                onClick={() => closePanel(false)}
                aria-label="Minimize Mimo"
                title="Minimize"
              >
                <Icon name="minimize" size={17} />
              </button>
              <button
                type="button"
                className="mimo-iconbtn"
                onClick={() => closePanel(true)}
                aria-label="Close Mimo"
                title="Close"
              >
                <Icon name="close" size={17} />
              </button>
            </div>
          </div>

          {speakingId && (
            <div className="mimo-speaking" role="status">
              <span className="mimo-bars" aria-hidden="true"><i /><i /><i /></span>
              Mimo is speaking
              <button type="button" className="mimo-speaking-stop" onClick={() => { stopSpeaking(); setSpeakingId(null); }}>
                Stop
              </button>
            </div>
          )}
          {!config.configured && (
            <div className="mimo-offline">
              <Icon name="sparkles" size={14} />
              <span>Advanced AI assistance is unavailable right now. Mimo still gives ready-made help below.</span>
            </div>
          )}

          <div className="mimo-body" ref={scrollRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`mimo-row mimo-row--${msg.role} mimo-row-in`}>
                {msg.role === "assistant" && (
                  <MimoCharacter state={sending ? "thinking" : "idle"} size={28} paused={false} />
                )}
                <div className={`mimo-msg mimo-msg--${msg.role} ${msg.failed ? "is-failed" : ""}`}>
                  {msg.role === "assistant" ? <MimoRichText text={msg.content} /> : <span className="mimo-msg-text">{msg.content}</span>}
                  {msg.note && (
                    <div className="mimo-note">
                      <Icon name={msg.failed ? "shield" : "sparkles"} size={12} />
                      <span>{msg.note}</span>
                    </div>
                  )}
                  {msg.role === "assistant" && msg.href && (
                    <button
                      type="button"
                      className="mimo-link"
                      onClick={() => {
                        closePanel(false);
                        router.push(msg.href!);
                      }}
                    >
                      {msg.linkLabel || "Open"} <Icon name="arrow" size={13} />
                    </button>
                  )}
                  {msg.role === "assistant" && canSpeak && !msg.failed && (
                    <div className="mimo-msg-actions">
                      <button
                        type="button"
                        className="mimo-mini"
                        onClick={() => (speakingId === msg.id ? (stopSpeaking(), setSpeakingId(null)) : speakMessage(msg))}
                        aria-label={speakingId === msg.id ? "Stop reading this reply" : "Read this reply aloud"}
                      >
                        <Icon name={speakingId === msg.id ? "volumeOff" : "volume"} size={13} />
                        {speakingId === msg.id ? "Stop" : "Speak"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="mimo-row mimo-row--assistant mimo-row-in" aria-live="polite">
                <MimoCharacter state="thinking" size={28} />
                <div className="mimo-msg mimo-msg--assistant mimo-typing">
                  <span className="mimo-dots" aria-hidden="true"><i /><i /><i /></span>
                  <span>Mimo is thinking...</span>
                </div>
              </div>
            )}
          </div>

          <div className="mimo-quick" aria-label="Quick actions">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                className="mimo-chip"
                onClick={() => handleQuick(action)}
                disabled={sending}
              >
                {action.href && <Icon name="arrow" size={12} />}
                {action.label}
              </button>
            ))}
          </div>

          {voiceOn && voices.length > 1 && (
            <div className="mimo-voicepick">
              <label htmlFor="mimo-voice">Voice</label>
              <select id="mimo-voice" value={voiceURI} onChange={(e) => changeVoice(e.target.value)}>
                <option value="">Automatic (warmest voice)</option>
                {voices.map((v) => (
                  <option key={v.uri} value={v.uri}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}

          {micError && <div className="mimo-sys" role="alert">{micError}</div>}
          {speechError && <div className="mimo-sys" role="alert">{speechError}</div>}

          <div className="mimo-inputwrap">
            <textarea
              ref={inputRef}
              className="mimo-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={4000}
              placeholder="Ask Mimo anything about BookVerse..."
              aria-label="Message Mimo"
              disabled={sending}
            />
            {micSupported && (
              <button
                type="button"
                className={`mimo-mic ${listening ? "is-on" : ""}`}
                onClick={toggleMic}
                aria-label={listening ? "Stop listening" : "Speak your message"}
                aria-pressed={listening}
                title={listening ? "Listening..." : "Speak your message"}
                disabled={sending}
              >
                <Icon name="mic" size={17} />
              </button>
            )}
            <button
              type="button"
              className="mimo-send"
              onClick={() => void send()}
              disabled={sending || !draft.trim()}
              aria-label="Send message"
            >
              <Icon name="send" size={17} />
            </button>
          </div>
          <div className="mimo-foot">
            <span>Enter sends, Shift+Enter adds a line</span>
            <button type="button" className="mimo-hide" onClick={hideMimo}>
              Hide Mimo
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

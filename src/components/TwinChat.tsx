"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowUp, Bell, RotateCcw, Send, Square, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { NotifyLaserOverlay, type BeamGeometry } from "./NotifyLaserOverlay";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface TwinChatProps {
  starterPrompts: string[];
  compact?: boolean;
}

const STORAGE_KEY = "dhruv_twin_session_v1";

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sess_${crypto.randomUUID()}`;
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm **Dhruv's AI Digital Twin**. Ask me about his career journey, Power BI & reconciliation work, WMS UAT experience, what he's learning right now, or ask me to **notify Dhruv directly** with your message.",
};

export function TwinChat({ starterPrompts, compact = false }: TwinChatProps) {
  const [sessionId, setSessionId] = React.useState<string>("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [hydrated, setHydrated] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [remainingRequests, setRemainingRequests] = React.useState<number | null>(null);
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [composerPhase, setComposerPhase] = React.useState<"idle" | "dissolving" | "typing">(
    "idle",
  );
  const [beamGeometry, setBeamGeometry] = React.useState<BeamGeometry | null>(null);
  const [notifyName, setNotifyName] = React.useState("");
  const [notifyContact, setNotifyContact] = React.useState("");
  const [notifyMessage, setNotifyMessage] = React.useState("");
  const [notifyError, setNotifyError] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const composerCardRef = React.useRef<HTMLDivElement | null>(null);
  const bellButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const pendingPromptRef = React.useRef<string>("");
  const timersRef = React.useRef<number[]>([]);
  const scrambleRafRef = React.useRef<number>(0);
  const sendMessageRef = React.useRef<(rawText: string) => Promise<void>>(async () => {});

  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { sessionId?: string; messages?: ChatMessage[] };
        if (parsed.sessionId) setSessionId(parsed.sessionId);
        else setSessionId(createSessionId());
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
      } else {
        setSessionId(createSessionId());
      }
    } catch {
      setSessionId(createSessionId());
    } finally {
      setHydrated(true);
    }
  }, []);

  React.useEffect(() => {
    if (!hydrated || !sessionId) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, messages }));
    } catch {
      // ignore storage quota errors
    }
  }, [hydrated, sessionId, messages]);

  React.useEffect(() => {
    const onOpenComposer = () => {
      setComposerOpen(true);
      setNotifyError(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setComposerOpen(false);
    };
    window.addEventListener("dhruv:open-notify-composer", onOpenComposer);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("dhruv:open-notify-composer", onOpenComposer);
      window.removeEventListener("keydown", onKeyDown);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (scrambleRafRef.current) cancelAnimationFrame(scrambleRafRef.current);
    };
  }, []);

  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || isStreaming) return;

    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const assistantId = `assistant-${Date.now()}`;
    const placeholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, placeholder]);
    setIsStreaming(true);

    const payloadMessages = nextHistory
      .filter((m) => m.id !== "welcome")
      .map(({ role, content }) => ({ role, content }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let visitorRole: string | undefined;
      try {
        const rawCtx = sessionStorage.getItem("dhruv_visitor_context_v1");
        if (rawCtx) {
          const parsedCtx = JSON.parse(rawCtx) as { role?: string };
          if (parsedCtx.role) visitorRole = parsedCtx.role;
        }
      } catch {
        // ignore
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId || createSessionId(),
          messages: payloadMessages,
          visitorRole,
        }),
        signal: controller.signal,
      });

      const remainingHeader = response.headers.get("X-RateLimit-Remaining");
      if (remainingHeader !== null) {
        const parsed = Number.parseInt(remainingHeader, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
          setRemainingRequests(parsed);
        }
      }

      if (!response.ok) {
        let errMessage = "Something went wrong reaching Dhruv's Digital Twin.";
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) errMessage = data.error;
        } catch {
          // keep fallback error message
        }
        setError(errMessage);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response body was empty.");
      }

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m)),
        );
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError("Connection interrupted. Please try sending your question again.");
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && m.content.trim() === "")),
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  sendMessageRef.current = sendMessage;

  const handleCometImpact = React.useCallback(() => {
    const prompt = pendingPromptRef.current;
    if (!prompt) return;

    setComposerPhase("typing");
    const typeDuration = 820;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / typeDuration);
      setInput(prompt.slice(0, Math.floor(prompt.length * progress)));

      if (progress < 1) {
        scrambleRafRef.current = requestAnimationFrame(step);
      } else {
        setInput(prompt);
        const dispatchTimer = window.setTimeout(() => {
          setComposerPhase("idle");
          setBeamGeometry(null);
          setNotifyName("");
          setNotifyContact("");
          setNotifyMessage("");
          pendingPromptRef.current = "";
          void sendMessageRef.current(prompt);
        }, 200);
        timersRef.current.push(dispatchTimer);
      }
    };

    scrambleRafRef.current = requestAnimationFrame(step);
  }, []);

  function handleNotifySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isStreaming || composerPhase !== "idle") return;

    const cleanName = notifyName.trim();
    const cleanContact = notifyContact.trim();
    const cleanMsg = notifyMessage.trim();

    if (!cleanName || !cleanContact || !cleanMsg) {
      setNotifyError("Please fill in your name, email or LinkedIn, and message.");
      return;
    }

    setNotifyError(null);
    const composedPrompt = `Please notify Dhruv directly — Name: ${cleanName} | Contact: ${cleanContact} | Message: ${cleanMsg}`;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const secRect = sectionRef.current?.getBoundingClientRect();
    const cardRect = composerCardRef.current?.getBoundingClientRect();
    const bellRect = bellButtonRef.current?.getBoundingClientRect();

    if (reducedMotion || !secRect || !cardRect || !bellRect) {
      setComposerOpen(false);
      setNotifyName("");
      setNotifyContact("");
      setNotifyMessage("");
      void sendMessage(composedPrompt);
      return;
    }

    pendingPromptRef.current = composedPrompt;
    setBeamGeometry({
      width: secRect.width,
      height: secRect.height,
      cardBox: {
        left: cardRect.left - secRect.left,
        top: cardRect.top - secRect.top,
        width: cardRect.width,
        height: cardRect.height,
      },
      startX: cardRect.left - secRect.left + cardRect.width / 2,
      startY: cardRect.top - secRect.top + cardRect.height / 2,
      bellX: bellRect.left - secRect.left + bellRect.width / 2,
      bellY: bellRect.top - secRect.top + bellRect.height / 2,
    });

    setComposerPhase("dissolving");

    const hideCardTimer = window.setTimeout(() => {
      setComposerOpen(false);
    }, 360);
    timersRef.current.push(hideCardTimer);
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleReset() {
    abortRef.current?.abort();
    const freshId = createSessionId();
    setSessionId(freshId);
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setInput("");
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sessionId: freshId, messages: [WELCOME_MESSAGE] }),
      );
    } catch {
      // ignore
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  const visiblePrompts = compact ? starterPrompts.slice(0, 3) : starterPrompts;

  return (
    <section
      ref={sectionRef}
      aria-label="Chat with Dhruv's AI Digital Twin"
      className="relative flex flex-col overflow-hidden rounded-3xl"
      style={{
        backgroundColor: "var(--surface-container)",
        border: "1px solid var(--line)",
      }}
    >
      <NotifyLaserOverlay
        geometry={beamGeometry}
        bellButtonRef={bellButtonRef}
        onImpact={handleCometImpact}
      />
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0">
            <div
              className="relative h-10 w-10 overflow-hidden rounded-full shadow-md"
              style={{
                border: "2px solid color-mix(in srgb, var(--emerald) 50%, transparent)",
                backgroundColor: "var(--surface-high)",
              }}
            >
              <Image
                src="/images/dhruv-twin-avatar.jpg"
                alt="Dhruv's AI Digital Twin avatar"
                fill
                sizes="40px"
                priority
                className="object-cover"
              />
            </div>
            <span
              className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2"
              style={{
                backgroundColor: "var(--emerald)",
                boxShadow: "0 0 8px color-mix(in srgb, var(--emerald) 80%, transparent)",
              }}
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Dhruv&apos;s AI Digital Twin</h2>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Grounded in verified bio, projects &amp; blog posts
            </p>
          </div>
        </div>

        {messages.length > 1 && (
          <button
            type="button"
            onClick={handleReset}
            className="m3-ease inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium hover:opacity-80"
            style={{
              backgroundColor: "var(--surface-high)",
              color: "var(--ink-muted)",
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <div
        ref={scrollContainerRef}
        aria-live="polite"
        className={`space-y-4 overflow-y-auto px-5 py-5 ${
          compact ? "max-h-[340px] min-h-[220px]" : "min-h-[440px] max-h-[62vh]"
        }`}
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div
                  className="relative mb-0.5 h-7 w-7 shrink-0 overflow-hidden rounded-full"
                  style={{
                    border: "1.5px solid color-mix(in srgb, var(--emerald) 45%, transparent)",
                    backgroundColor: "var(--surface-high)",
                  }}
                >
                  <Image
                    src="/images/dhruv-twin-avatar.jpg"
                    alt=""
                    fill
                    sizes="28px"
                    className="object-cover"
                    aria-hidden="true"
                  />
                </div>
              )}
              <div
                className="max-w-[84%] rounded-3xl px-4 py-3 text-sm leading-relaxed"
                style={
                  isUser
                    ? {
                        backgroundColor: "var(--emerald)",
                        color: "var(--on-emerald)",
                      }
                    : {
                        backgroundColor: "var(--surface-high)",
                        color: "var(--ink)",
                        border: "1px solid var(--line)",
                      }
                }
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                ) : msg.content ? (
                  <div className="prose prose-sm prose-zinc max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-a:text-accent">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <span
                    className="inline-flex items-center gap-2 text-xs"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    <span
                      className="h-2 w-2 animate-pulse rounded-full"
                      style={{ backgroundColor: "var(--emerald)" }}
                    />
                    Thinking...
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {visiblePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="m3-ease rounded-full px-3.5 py-1.5 text-left text-xs font-medium hover:opacity-85"
                style={{
                  backgroundColor: "var(--surface-high)",
                  color: "var(--ink-muted)",
                  border: "1px solid var(--line)",
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mb-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs"
        >
          {error}
        </div>
      )}

      <div className="relative p-3 sm:p-4" style={{ borderTop: "1px solid var(--line)" }}>
        {composerOpen && (
          <div
            ref={composerCardRef}
            role="dialog"
            aria-label="Notify Dhruv directly"
            className={`liquid-glass absolute right-3 bottom-full left-3 z-30 mb-3 rounded-3xl p-4 shadow-2xl transition-all duration-300 sm:right-4 sm:left-4 sm:p-5 ${
              composerPhase === "dissolving"
                ? "pointer-events-none scale-[1.03] opacity-0 blur-[6px]"
                : "scale-100 opacity-100"
            }`}
            style={{
              backgroundColor: "color-mix(in srgb, var(--surface-container) 90%, transparent)",
              borderColor: "color-mix(in srgb, var(--emerald) 38%, transparent)",
            }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--emerald)" }}
                >
                  <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full"
                    style={{ backgroundColor: "var(--emerald)" }}
                    aria-hidden="true"
                  />
                  Direct Notification · Discord &amp; Email
                </div>
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                  Send Dhruv a direct message via his AI Twin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close message composer"
                className="rounded-full p-1 transition-opacity hover:opacity-75"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleNotifySubmit} className="space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="notify-name"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Your Name
                  </label>
                  <input
                    id="notify-name"
                    type="text"
                    value={notifyName}
                    onChange={(e) => setNotifyName(e.target.value)}
                    placeholder="Alex Chen"
                    maxLength={100}
                    className="w-full select-text rounded-xl px-3 py-2 text-xs outline-none transition-shadow focus:ring-2 focus:ring-accent/50"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink)",
                      border: "1px solid var(--line)",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="notify-contact"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Email or LinkedIn
                  </label>
                  <input
                    id="notify-contact"
                    type="text"
                    value={notifyContact}
                    onChange={(e) => setNotifyContact(e.target.value)}
                    placeholder="alex@company.com or linkedin.com/in/alex"
                    maxLength={160}
                    className="w-full select-text rounded-xl px-3 py-2 text-xs outline-none transition-shadow focus:ring-2 focus:ring-accent/50"
                    style={{
                      backgroundColor: "var(--surface-high)",
                      color: "var(--ink)",
                      border: "1px solid var(--line)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="notify-message"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Message
                </label>
                <textarea
                  id="notify-message"
                  rows={2}
                  value={notifyMessage}
                  onChange={(e) => setNotifyMessage(e.target.value)}
                  placeholder="Loved your Power BI & reconciliation work — would love to connect about a role."
                  maxLength={700}
                  className="w-full resize-none select-text rounded-xl px-3 py-2 text-xs outline-none transition-shadow focus:ring-2 focus:ring-accent/50"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    color: "var(--ink)",
                    border: "1px solid var(--line)",
                  }}
                />
              </div>

              {notifyError && (
                <p className="text-[11px] font-medium text-amber-400">{notifyError}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                  Encodes into Twin chat → triggers live tool
                </span>
                <button
                  type="submit"
                  disabled={isStreaming || composerPhase !== "idle"}
                  className="m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--emerald)",
                    color: "var(--on-emerald)",
                  }}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Send via AI Twin
                </button>
              </div>
            </form>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={`liquid-glass flex items-center gap-1.5 rounded-full p-1.5 transition-all focus-within:ring-2 focus-within:ring-accent/50 ${
            composerPhase === "typing"
              ? "ring-2 ring-accent shadow-[0_0_24px_rgba(52,211,153,0.34)]"
              : ""
          }`}
        >
          <button
            ref={bellButtonRef}
            type="button"
            onClick={() => {
              if (composerPhase !== "idle") return;
              setComposerOpen((prev) => !prev);
              setNotifyError(null);
            }}
            disabled={isStreaming}
            aria-label="Send Dhruv a direct notification"
            aria-expanded={composerOpen}
            title="Send Dhruv a direct message (Discord & Email)"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40"
            style={
              composerOpen
                ? {
                    backgroundColor: "var(--emerald)",
                    color: "var(--on-emerald)",
                    transformOrigin: "50% 25%",
                    willChange: "transform, box-shadow",
                  }
                : {
                    backgroundColor: "var(--emerald-container)",
                    color: "var(--on-emerald-container)",
                    transformOrigin: "50% 25%",
                    willChange: "transform, box-shadow",
                  }
            }
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>

          <label htmlFor={compact ? "twin-input-home" : "twin-input-full"} className="sr-only">
            Ask Dhruv&apos;s AI Digital Twin a question
          </label>
          <input
            id={compact ? "twin-input-home" : "twin-input-full"}
            type="text"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Dhruv's experience, or tap the bell to message him directly..."
            maxLength={1200}
            disabled={isStreaming || composerPhase !== "idle"}
            className="w-full select-text bg-transparent px-2 py-2 text-sm outline-none focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            style={{ color: "var(--ink)" }}
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Stop generating response"
              className="m3-ease inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--surface-high)",
                color: "var(--ink)",
              }}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="m3-ease inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: "var(--emerald)",
                color: "var(--on-emerald)",
              }}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </form>
        <p
          className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-center font-mono text-[10px]"
          style={{ color: "var(--ink-muted)" }}
        >
          <span>
            Session persists across pages · Conversations may be logged anonymously to improve
            responses
          </span>
          {remainingRequests !== null && remainingRequests <= 5 && (
            <span
              className="rounded-full px-2 py-0.5 font-semibold"
              style={{
                backgroundColor:
                  remainingRequests === 0 ? "rgba(245, 158, 11, 0.16)" : "var(--emerald-container)",
                color:
                  remainingRequests === 0 ? "#f59e0b" : "var(--on-emerald-container)",
              }}
            >
              {remainingRequests === 0
                ? "Hourly limit reached"
                : `${remainingRequests} ${remainingRequests === 1 ? "msg" : "msgs"} left this hour`}
            </span>
          )}
        </p>
      </div>
    </section>
  );
}

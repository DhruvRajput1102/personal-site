"use client";

import * as React from "react";
import { ArrowUp, RotateCcw, Sparkles, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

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
  const abortRef = React.useRef<AbortController | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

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
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId || createSessionId(),
          messages: payloadMessages,
        }),
        signal: controller.signal,
      });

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
      aria-label="Chat with Dhruv's AI Digital Twin"
      className="flex flex-col overflow-hidden rounded-3xl"
      style={{
        backgroundColor: "var(--surface-container)",
        border: "1px solid var(--line)",
      }}
    >
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--emerald-container)",
              color: "var(--on-emerald-container)",
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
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
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className="max-w-[86%] rounded-3xl px-4 py-3 text-sm leading-relaxed"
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

      <div className="p-3 sm:p-4" style={{ borderTop: "1px solid var(--line)" }}>
        <form
          onSubmit={handleSubmit}
          className="liquid-glass flex items-center gap-2 rounded-full p-1.5 transition-shadow focus-within:ring-2 focus-within:ring-accent/50"
        >
          <label htmlFor={compact ? "twin-input-home" : "twin-input-full"} className="sr-only">
            Ask Dhruv&apos;s AI Digital Twin a question
          </label>
          <input
            id={compact ? "twin-input-home" : "twin-input-full"}
            type="text"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Dhruv's experience, Power BI work, or say 'notify Dhruv'..."
            maxLength={1200}
            disabled={isStreaming}
            className="w-full bg-transparent px-3.5 py-2 text-sm outline-none focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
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
          className="mt-2 px-2 text-center font-mono text-[10px]"
          style={{ color: "var(--ink-muted)" }}
        >
          Session persists across pages · Conversations may be logged anonymously to improve
          responses
        </p>
      </div>
    </section>
  );
}

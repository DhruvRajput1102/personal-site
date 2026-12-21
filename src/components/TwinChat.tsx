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

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm **Dhruv's AI Digital Twin**. Ask me about his career journey, Power BI & reconciliation work, WMS UAT experience, what he's learning right now, or how to get in touch.",
};

export function TwinChat({ starterPrompts, compact = false }: TwinChatProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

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
        body: JSON.stringify({ messages: payloadMessages }),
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
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setInput("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  const visiblePrompts = compact ? starterPrompts.slice(0, 3) : starterPrompts;

  return (
    <section
      aria-label="Chat with Dhruv's AI Digital Twin"
      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-card shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Dhruv&apos;s AI Digital Twin</h2>
            <p className="text-xs text-ink-muted">
              Grounded in verified bio, projects &amp; blog posts
            </p>
          </div>
        </div>

        {messages.length > 1 && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <div
        ref={scrollContainerRef}
        aria-live="polite"
        className={`space-y-4 overflow-y-auto px-4 py-4 sm:px-5 ${
          compact ? "max-h-[340px] min-h-[220px]" : "min-h-[420px] max-h-[60vh]"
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
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? "bg-ink text-surface"
                    : "border border-line bg-surface-muted/70 text-ink"
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : msg.content ? (
                  <div className="prose prose-sm prose-zinc max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-a:text-accent">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                    Thinking...
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {visiblePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-xs text-ink-muted transition-colors hover:border-accent/60 hover:text-ink"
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
          className="mx-4 mb-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-ink sm:mx-5"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-line bg-surface/60 px-3 py-3 sm:px-4"
      >
        <label htmlFor={compact ? "twin-input-home" : "twin-input-full"} className="sr-only">
          Ask Dhruv&apos;s AI Digital Twin a question
        </label>
        <input
          id={compact ? "twin-input-home" : "twin-input-full"}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Dhruv's experience, Power BI work, or projects..."
          maxLength={1200}
          disabled={isStreaming}
          className="flex-1 rounded-xl border border-line bg-surface-card px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={handleStop}
            aria-label="Stop generating response"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-card text-ink transition-colors hover:bg-surface-muted"
          >
            <Square className="h-4 w-4 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-surface transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </form>
    </section>
  );
}

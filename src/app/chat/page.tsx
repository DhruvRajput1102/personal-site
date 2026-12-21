import type { Metadata } from "next";
import { TwinChat } from "@/components/TwinChat";
import { getStarterPrompts } from "@/lib/content";

export const metadata: Metadata = {
  title: "AI Digital Twin",
  description:
    "Chat with Dhruv's AI Digital Twin — grounded in his verified career history, BI & WMS projects, /now updates, and blog posts.",
};

export default function ChatPage() {
  const starterPrompts = getStarterPrompts();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-wider text-accent">
          Interactive Assistant
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Chat with Dhruv&apos;s AI Digital Twin
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
          Powered by Gemini and grounded strictly in the Markdown files on this site — ask about
          Dhruv&apos;s career, Power BI reporting, WMS UAT experience, current learning projects,
          or how to connect.
        </p>
      </header>

      <TwinChat starterPrompts={starterPrompts} />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Bell, BookOpen, Cpu, FileText, FolderGit2, ShieldCheck } from "lucide-react";
import { LiveTwinStage } from "@/components/LiveTwinStage";
import { NotifyComposerTrigger } from "@/components/NotifyComposerTrigger";
import { TwinChat } from "@/components/TwinChat";
import { getAllBlogPosts, getAllProjects, getStarterPrompts } from "@/lib/content";

export const metadata: Metadata = {
  title: "AI Digital Twin",
  description:
    "Chat with Dhruv's AI Digital Twin — grounded in his verified career history, BI & WMS projects, /now updates, and blog posts.",
};

export default function ChatPage() {
  const starterPrompts = getStarterPrompts();
  const projectCount = getAllProjects().length;
  const postCount = getAllBlogPosts().length;

  return (
    <div className="guide-frame mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Chat Studio */}
        <div className="space-y-6 lg:col-span-8">
          <header className="m3-card space-y-2 rounded-3xl p-6 sm:p-8">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Interactive Assistant
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Chat with Dhruv&apos;s AI Digital Twin
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Powered by Gemini and grounded strictly in the Markdown files on this site — ask
              about Dhruv&apos;s career, Power BI reporting, WMS UAT experience, or ask the Twin to
              pass along a message.
            </p>
          </header>

          <TwinChat starterPrompts={starterPrompts} />
        </div>

        {/* Sticky Right Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          {/* Live 3D Twin Diorama Stage */}
          <LiveTwinStage showNowLink />

          {/* Notify Dhruv Callout */}
          <div
            className="space-y-3 rounded-3xl p-6"
            style={{
              backgroundColor: "var(--banner-bg)",
              color: "var(--banner-ink)",
            }}
          >
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider opacity-90">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Direct Notification
            </div>
            <p className="text-sm font-semibold leading-snug">
              Want to send Dhruv a message?
            </p>
            <p className="text-xs leading-relaxed opacity-85">
              Tap the <strong>bell icon</strong> in the chat bar (or open the composer below) with
              your <strong>name</strong>, <strong>email or LinkedIn</strong>, and{" "}
              <strong>message</strong>—the Twin will notify Dhruv immediately via Discord &amp;
              email.
            </p>
            <div
              className="rounded-2xl px-3 py-2 font-mono text-[11px] leading-relaxed opacity-90"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.16)" }}
            >
              &ldquo;Notify Dhruv — Name: Alex, Email: alex@co.com, Message: Let&apos;s connect
              about an analyst role.&rdquo;
            </div>
            <div className="pt-1">
              <NotifyComposerTrigger />
            </div>
          </div>

          {/* Grounding Sources */}
          <div className="m3-card space-y-3 rounded-3xl p-6">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Grounded Knowledge Base
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/about"
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--surface-high)]"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <FileText className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    Bio &amp; Career Journey
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    bio.md
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/now"
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--surface-high)]"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    Current Focus (/now)
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    now.md
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/projects"
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--surface-high)]"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <FolderGit2 className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    Project Write-Ups
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    {projectCount} files
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--surface-high)]"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    Blog &amp; Notes
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    {postCount} posts
                  </span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Architecture Specs */}
          <div className="m3-card space-y-3 rounded-3xl p-6">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Architecture
            </p>
            <div className="space-y-2 text-xs" style={{ color: "var(--ink-muted)" }}>
              <div className="flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                <span>Gemini Interactions API + automatic model fallback</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--emerald)" }} aria-hidden="true" />
                <span>Strict grounding rules &amp; 20 req/hr rate limit</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

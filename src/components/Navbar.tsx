"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/now", label: "Now" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-ink transition-colors hover:text-accent"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          dhruv.rajput
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                  active
                    ? "bg-surface-muted font-medium text-ink"
                    : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/chat"
            aria-current={pathname === "/chat" ? "page" : undefined}
            className={`ml-1 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors ${
              pathname === "/chat"
                ? "border-accent bg-accent/15 text-ink"
                : "border-line bg-surface-card text-ink hover:border-accent/60"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span className="hidden sm:inline">AI Twin</span>
            <span className="sm:hidden">Twin</span>
          </Link>

          <div className="ml-1">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}

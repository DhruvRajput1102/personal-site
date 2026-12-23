import Link from "next/link";
import { Github, Linkedin, Mail } from "lucide-react";
import { VisitCounter } from "./VisitCounter";

interface FooterProps {
  name: string;
  email?: string;
  linkedin: string;
  github?: string;
}

export function Footer({ name, email, linkedin, github }: FooterProps) {
  return (
    <footer style={{ borderTop: "1px dashed var(--grid-line)" }}>
      <div className="guide-frame mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs sm:flex-row sm:items-center sm:px-6">
        <span style={{ color: "var(--ink-muted)" }}>
          © {new Date().getFullYear()} {name} · Built with Next.js &amp; Gemini on Google Cloud
        </span>

        <div className="flex flex-wrap items-center gap-4" style={{ color: "var(--ink-muted)" }}>
          <Link href="/now" className="transition-colors hover:text-accent">
            /now
          </Link>
          <Link href="/chat" className="transition-colors hover:text-accent">
            AI Twin
          </Link>
          <VisitCounter />
          {github ? (
            <a
              href={github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-accent"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              GitHub
            </a>
          ) : null}
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-accent"
          >
            <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
            LinkedIn
          </a>
          {email ? (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-accent"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Email
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

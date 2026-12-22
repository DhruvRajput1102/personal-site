import Link from "next/link";
import { Mail, Linkedin } from "lucide-react";

interface FooterProps {
  name: string;
  email?: string;
  linkedin: string;
}

export function Footer({ name, email, linkedin }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-line/80">
      <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-4 px-5 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <p>
          © {new Date().getFullYear()} {name}. Built with Next.js &amp; Gemini on Google Cloud.
        </p>

        <div className="flex items-center gap-4">
          <Link href="/now" className="transition-colors hover:text-ink">
            /now
          </Link>
          <Link href="/chat" className="transition-colors hover:text-ink">
            AI Twin
          </Link>
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <Linkedin className="h-4 w-4" aria-hidden="true" />
            LinkedIn
          </a>
          {email ? (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Linkedin, Quote } from "lucide-react";
import { RECOMMENDATIONS, type Recommendation } from "@/lib/recommendations";

interface RecommendationsSectionProps {
  variant: "full" | "teaser";
  linkedinUrl: string;
}

function getLinkedInRecommendationsUrl(profileUrl: string): string {
  return `${profileUrl.replace(/\/+$/, "")}/details/recommendations/`;
}

function RecommendationCard({
  rec,
  variant,
}: {
  rec: Recommendation;
  variant: "full" | "teaser";
}) {
  const isFull = variant === "full";
  const paragraphs = isFull ? rec.quote.split("\n\n") : [rec.highlight];

  return (
    <article
      className={
        isFull
          ? "flex flex-col justify-between gap-5 rounded-2xl p-5"
          : "m3-card flex flex-col justify-between gap-5 rounded-3xl p-6"
      }
      style={
        isFull
          ? {
              backgroundColor: "var(--surface-high)",
              border: "1px solid var(--grid-line)",
            }
          : undefined
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium"
            style={{
              backgroundColor: "var(--emerald-container)",
              color: "var(--on-emerald-container)",
            }}
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            LinkedIn Verified
          </span>
          <Quote
            className="h-4 w-4 shrink-0 opacity-60"
            style={{ color: "var(--emerald)" }}
            aria-hidden="true"
          />
        </div>

        <div
          className={
            isFull
              ? "space-y-2.5 text-xs leading-relaxed sm:text-sm"
              : "text-sm leading-relaxed"
          }
          style={{ color: "var(--ink)" }}
        >
          {paragraphs.map((paragraph, idx) => (
            <p key={idx}>
              {idx === 0 ? `“${paragraph}` : paragraph}
              {idx === paragraphs.length - 1 ? "”" : ""}
            </p>
          ))}
        </div>
      </div>

      <div
        className="flex flex-nowrap items-center justify-between gap-3 border-t pt-4"
        style={{ borderColor: "var(--grid-line)" }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
            style={{
              backgroundColor: isFull ? "var(--surface)" : "var(--surface-high)",
              color: "var(--emerald)",
              border: isFull ? "1px solid var(--grid-line)" : undefined,
            }}
          >
            {rec.initials}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="truncate text-sm font-semibold tracking-tight">{rec.name}</div>
            <div
              className="truncate text-[11px]"
              style={{ color: "var(--ink-muted)" }}
              title={rec.position}
            >
              {rec.position}
            </div>
            <div
              className="truncate font-mono text-[10px]"
              style={{ color: "var(--emerald)" }}
            >
              {rec.company}
            </div>
          </div>
        </div>

        <a
          href={rec.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="liquid-glass m3-ease inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 font-mono text-[11px] font-medium"
          style={{ color: "var(--ink)" }}
        >
          <Linkedin
            className="h-3 w-3"
            style={{ color: "var(--emerald)" }}
            aria-hidden="true"
          />
          {isFull ? "Verify" : "Profile"}
          <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export function RecommendationsSection({
  variant,
  linkedinUrl,
}: RecommendationsSectionProps) {
  const verifyAllUrl = getLinkedInRecommendationsUrl(linkedinUrl);

  if (variant === "teaser") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              Manager &amp; Peer Endorsements
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              What Managers &amp; Colleagues Say
            </h2>
          </div>
          <Link
            href="/about#recommendations"
            className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:text-accent"
            style={{ color: "var(--ink-muted)" }}
          >
            Read full endorsements
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {RECOMMENDATIONS.map((rec) => (
            <RecommendationCard key={rec.id} rec={rec} variant="teaser" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section
      id="recommendations"
      className="m3-card scroll-mt-24 space-y-6 rounded-3xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p
            className="font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            Manager &amp; Peer Endorsements
          </p>
          <h2 className="text-2xl font-bold tracking-tight">Recommendations</h2>
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Direct words from managers, application leads, and colleagues—each anchored to its
            original LinkedIn profile for verification.
          </p>
        </div>

        <a
          href={verifyAllUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="liquid-glass m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
          style={{ color: "var(--ink)" }}
        >
          <Linkedin
            className="h-3.5 w-3.5"
            style={{ color: "var(--emerald)" }}
            aria-hidden="true"
          />
          Verify on LinkedIn
          <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {RECOMMENDATIONS.map((rec) => (
          <RecommendationCard key={rec.id} rec={rec} variant="full" />
        ))}
      </div>
    </section>
  );
}

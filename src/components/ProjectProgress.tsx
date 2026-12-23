import { Check } from "lucide-react";

export function ProjectProgress({
  progress,
  milestone,
}: {
  progress?: number;
  milestone?: string;
}) {
  if (typeof progress !== "number") return null;
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const done = pct >= 100;

  return (
    <div className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
        <span
          className="inline-flex items-center gap-1 truncate"
          style={{ color: done ? "var(--emerald)" : "var(--ink-muted)" }}
        >
          {done ? <Check className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
          {milestone || (done ? "Completed" : "In Progress")}
        </span>
        <span className="shrink-0 font-semibold" style={{ color: "var(--emerald)" }}>
          {pct}%
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--surface-high)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            backgroundColor: "var(--emerald)",
          }}
        />
      </div>
    </div>
  );
}

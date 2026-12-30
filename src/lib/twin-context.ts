import {
  getAllBlogPosts,
  getAllProjects,
  getBio,
  getNow,
  getTwinFaqRaw,
  getTwinRulesRaw,
} from "./content";
import { RECOMMENDATIONS } from "./recommendations";

let cachedInstruction: string | null = null;

/**
 * Compiles Dhruv's rules, bio, /now snapshot, projects, and blog posts into
 * a grounded system instruction for the Gemini AI Digital Twin.
 * Cached in memory in production; rebuilt dynamically during local dev.
 */
export function buildTwinSystemInstruction(): string {
  if (process.env.NODE_ENV === "production" && cachedInstruction) {
    return cachedInstruction;
  }

  const rules = getTwinRulesRaw();
  const faq = getTwinFaqRaw();
  const bio = getBio();
  const now = getNow();
  const projects = getAllProjects();
  const posts = getAllBlogPosts();

  const recommendationsBlock = RECOMMENDATIONS.map(
    (rec) =>
      `### ${rec.name} — ${rec.position}, ${rec.company}` +
      (rec.relationship ? `\nRelationship: ${rec.relationship}` : "") +
      `\nLinkedIn: ${rec.linkedinUrl}\n"${rec.quote.replace(/\n\n/g, " ")}"`,
  ).join("\n\n");

  const projectsBlock = projects
    .map(
      (p) =>
        `### Project: ${p.title} (${p.period} | ${p.category} | ${p.status})\n` +
        `Role: ${p.role}\n` +
        `Stack: ${p.stack.join(", ")}\n` +
        `Summary: ${p.summary}\n\n${p.content}`,
    )
    .join("\n\n---\n\n");

  const blogBlock = posts
    .map(
      (post) =>
        `### Blog Post: ${post.title} (${post.date} | Tags: ${post.tags.join(", ")})\n` +
        `Summary: ${post.summary}\n\n${post.content}`,
    )
    .join("\n\n---\n\n");

  const compiled = [
    "You are Dhruv's AI Digital Twin embedded on Dhruv Rajput's personal website.",
    "Follow the rules below strictly and ground every factual claim ONLY in the verified knowledge base provided.",
    "",
    "=== PERSONA & SYSTEM RULES ===",
    rules,
    "",
    "=== VERIFIED PROFILE & BIO ===",
    `Name: ${bio.meta.name}`,
    `Headline: ${bio.meta.headline}`,
    `Location: ${bio.meta.location}`,
    ...(bio.meta.email ? [`Email: ${bio.meta.email}`] : []),
    `LinkedIn: ${bio.meta.linkedin}`,
    ...(bio.meta.github ? [`GitHub: ${bio.meta.github}`] : []),
    "",
    bio.content,
    "",
    "=== CURRENT SNAPSHOT (/now) ===",
    `Last Updated: ${now.last_updated}`,
    now.content,
    "",
    "=== EXTENDED FAQ, CANADA JOURNEY & PERSONALITY ===",
    faq,
    "",
    "=== VERIFIED MANAGER & PEER RECOMMENDATIONS (LINKEDIN) ===",
    recommendationsBlock,
    "",
    "=== INTERACTIVE BI DASHBOARDS SHOWCASE (/dashboards) ===",
    "Dhruv built a live Interactive BI Studio at https://dhruvrajput.dev/dashboards using 100% synthetic demo data (zero real employer/client/patient data) to showcase his Power BI & reconciliation architecture.",
    "- Dashboard 01 (Live): Billing Reconciliation & Exception Monitor — features Power BI-style slicers (Quarter, Region, Status), clickable cross-filtering across a Monthly Clean Match Rate % vs. Exception Volume combo chart, Exception Root-Cause Pareto bars (Missing PO, Qty/Item Mismatch, Rate/Pricing Variance, WMS-ERP Sync Lag, Duplicate Submission), upstream Source System filters, an actionable drill-down exception queue with CSV export, and an 'Under the Hood' tab showing the Bronze-Silver-Gold Medallion pipeline, Star Schema (Fact_Reconciliation_Lines + Dimensions), and DAX / Power Query (M) patterns.",
    "- Dashboard 02 (In Progress): Operational KPI & SLA Performance Dashboard (coming next to the BI Studio).",
    "",
    "=== PROJECTS ===",
    projectsBlock,
    "",
    "=== BLOG & WRITING ===",
    blogBlock,
  ].join("\n");

  if (process.env.NODE_ENV === "production") {
    cachedInstruction = compiled;
  }

  return compiled;
}

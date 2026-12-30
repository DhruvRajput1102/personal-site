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
    "Dhruv hosts two live, interactive Power BI & Microsoft Fabric showcase dashboards at https://dhruvrajput.dev/dashboards built on 100% synthetic demo data (zero real employer, client, patient, or employee records):",
    "1. PO Billing Reconciliation & Compliance Analytics (/dashboards?tab=billing): 6 interactive views covering Compliance Overview (First-Pass Compliance % vs. Manual Intervention %), Dual-Side Avoidable Labour Hours & Pending Revenue Split, Weekly Trend (W28-W39) & 5-Tier Matching Engine, 7-Category Error Taxonomy & Regional Scorecard with auto-computed Top Actionable Focus Area, Pending Aging (0-3d to 15+d) & Immutable Client ID False-Positive Shield, and Side-by-Side Order Audit + Fabric Medallion / VertiPaq optimization highlights (>90% fewer redundant query paths, -62% columns, -48% visual queries).",
    "2. Operations KPI & Fair Productivity Analytics Platform (/dashboards?tab=kpi): Dual-model Star Schema demo over a 3-month reconciled synthetic dataset (6 agents, 393 daily KPIs, 531 >10m inactivity gaps) featuring Agent Scoreboard (Productive Mins/Net Hr vs. Same-Day Team Benchmark where 100% = Team Avg, Weekday vs. Weekend Index, Shift-Scaled Breaks), Team Leaderboard & Cross-System >10m Inactivity Audit (with Break + Call offset), 3-Month Volume/Telephony/Attendance drill-down (Month -> Week -> Date, PTO-normalized Days Worked = CRM U ERP), and Fairness Math + REMOVEFILTERS DAX patterns.",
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

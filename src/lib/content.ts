import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const CONTENT_ROOT = path.join(process.cwd(), "content");

export interface ProfileMeta {
  name: string;
  headline: string;
  location: string;
  email?: string;
  linkedin: string;
  github?: string;
  website?: string;
  open_to?: string;
  last_updated?: string;
}

export interface ProfileDocument {
  meta: ProfileMeta;
  content: string;
}

export interface NowDocument {
  title: string;
  location: string;
  last_updated: string;
  content: string;
}

export interface ProjectItem {
  slug: string;
  title: string;
  date: string;
  period: string;
  role: string;
  category: string;
  status: string;
  progress?: number;
  milestone?: string;
  featured: boolean;
  summary: string;
  stack: string[];
  tags: string[];
  content: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  readingTime: string;
  content: string;
}

function readRawFile(relativePath: string): string {
  const fullPath = path.join(CONTENT_ROOT, relativePath);
  if (!fs.existsSync(fullPath)) {
    return "";
  }
  return fs.readFileSync(fullPath, "utf8");
}

function listContentFiles(subdir: string): string[] {
  const dir = path.join(CONTENT_ROOT, subdir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx") || file.endsWith(".md"))
    .sort();
}

export function getBio(): ProfileDocument {
  const raw = readRawFile("profile/bio.md");
  const { data, content } = matter(raw);
  return {
    meta: {
      name: String(data.name ?? "Dhruv Rajput"),
      headline: String(
        data.headline ??
          "Billing & Data Specialist | Business Systems, Analytics & Production Support",
      ),
      location: String(data.location ?? "Toronto, Ontario, Canada"),
      email: data.email ? String(data.email) : undefined,
      linkedin: String(data.linkedin ?? "https://www.linkedin.com/in/dhruvrajput07"),
      github: data.github ? String(data.github) : undefined,
      website: data.website ? String(data.website) : undefined,
      open_to: data.open_to ? String(data.open_to) : undefined,
      last_updated: data.last_updated ? String(data.last_updated) : undefined,
    },
    content: content.trim(),
  };
}

export function getNow(): NowDocument {
  const raw = readRawFile("profile/now.md");
  const { data, content } = matter(raw);
  return {
    title: String(data.title ?? "What I'm Up To Now"),
    location: String(data.location ?? "Toronto, Ontario, Canada"),
    last_updated: String(data.last_updated ?? "2026-12-18"),
    content: content.trim(),
  };
}

export function getTwinRulesRaw(): string {
  return readRawFile("profile/twin-rules.md").trim();
}

export function getTwinFaqRaw(): string {
  return readRawFile("profile/twin-faq.md").trim();
}

export function getStarterPrompts(): string[] {
  return [
    "Give me a quick 30-second overview of Dhruv's background.",
    "What's Dhruv working on and learning right now?",
    "Tell me about the Power BI Reconciliation Performance Report.",
    "How did Dhruv earn the 2025 Employee of the Year award?",
    "How can I get in touch with Dhruv?",
  ];
}

export function getAllProjects(): ProjectItem[] {
  const files = listContentFiles("projects");
  const projects = files.map((file) => {
    const raw = readRawFile(path.join("projects", file));
    const { data, content } = matter(raw);
    const fallbackSlug = file.replace(/\.mdx?$/, "");
    return {
      slug: String(data.slug ?? fallbackSlug),
      title: String(data.title ?? fallbackSlug),
      date: String(data.date ?? "2026-01-01"),
      period: String(data.period ?? ""),
      role: String(data.role ?? ""),
      category: String(data.category ?? "General"),
      status: String(data.status ?? "Completed"),
      progress:
        typeof data.progress === "number"
          ? Math.max(0, Math.min(100, data.progress))
          : undefined,
      milestone: data.milestone ? String(data.milestone) : undefined,
      featured: Boolean(data.featured),
      summary: String(data.summary ?? ""),
      stack: Array.isArray(data.stack) ? data.stack.map(String) : [],
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      content: content.trim(),
    };
  });

  return projects.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.date.localeCompare(a.date);
  });
}

export function getProjectBySlug(slug: string): ProjectItem | null {
  return getAllProjects().find((project) => project.slug === slug) ?? null;
}

export function getAllBlogPosts(): BlogPost[] {
  const files = listContentFiles("blog");
  const posts = files.map((file) => {
    const raw = readRawFile(path.join("blog", file));
    const { data, content } = matter(raw);
    const fallbackSlug = file.replace(/\.mdx?$/, "");
    return {
      slug: String(data.slug ?? fallbackSlug),
      title: String(data.title ?? fallbackSlug),
      date: String(data.date ?? "2026-01-01"),
      summary: String(data.summary ?? ""),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      readingTime: String(data.readingTime ?? "3 min read"),
      content: content.trim(),
    };
  });

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export function getBlogPostBySlug(slug: string): BlogPost | null {
  return getAllBlogPosts().find((post) => post.slug === slug) ?? null;
}

export function formatDisplayDate(isoDate: string): string {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
    ? new Date(`${isoDate}T12:00:00Z`)
    : new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

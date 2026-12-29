import type { Firestore, QueryDocumentSnapshot } from "firebase-admin/firestore";
import { sendAuthorDiscordAlert } from "./discord-alerts";
import { getFirestoreDb } from "./firebase-admin";

function topEntries(counts: Record<string, number>, limit = 4): string {
  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
  if (sorted.length === 0) return "None yet";
  return sorted.map(([k, v]) => `${k}: **${v}**`).join(" · ");
}

function toMs(val: unknown): number {
  if (!val) return 0;
  try {
    if (val instanceof Date) return Number.isNaN(val.getTime()) ? 0 : val.getTime();
    if (typeof val === "object" && val !== null) {
      const candidate = val as {
        toMillis?: () => number;
        toDate?: () => Date;
        _seconds?: number;
        seconds?: number;
      };
      if (typeof candidate.toMillis === "function") {
        // Must invoke bound to `candidate` (`Timestamp.prototype.toMillis` reads `this._seconds`).
        return candidate.toMillis();
      }
      if (typeof candidate.toDate === "function") {
        return candidate.toDate().getTime();
      }
      const secs =
        typeof candidate._seconds === "number"
          ? candidate._seconds
          : typeof candidate.seconds === "number"
            ? candidate.seconds
            : null;
      if (secs !== null) return secs * 1000;
    }
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const parsed = Date.parse(val);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
  } catch {
    return 0;
  }
  return 0;
}

async function safeGetCollection(
  db: Firestore,
  name: string,
  orderField: string,
  limitCount: number,
): Promise<QueryDocumentSnapshot[]> {
  try {
    const snap = await db.collection(name).orderBy(orderField, "desc").limit(limitCount).get();
    return snap.docs;
  } catch {
    try {
      const fallback = await db.collection(name).limit(limitCount).get();
      return [...fallback.docs].sort(
        (a, b) => toMs(b.data()[orderField]) - toMs(a.data()[orderField]),
      );
    } catch {
      return [];
    }
  }
}

export interface DigestResult {
  sent: boolean;
  visits24h: number;
  totalVisits: number;
  surveys24h: number;
  twinChats24h: number;
}

export async function sendDailyDigestToDiscord(): Promise<DigestResult> {
  const db = getFirestoreDb();
  if (!db) {
    return { sent: false, visits24h: 0, totalVisits: 0, surveys24h: 0, twinChats24h: 0 };
  }

  const cutoff = Date.now() - 24 * 60 * 60 * 1000;

  const [visitsDoc, recentVisitsDocs, recentSurveysDocs, recentChatsDocs] = await Promise.all([
    db
      .collection("site_stats")
      .doc("visits")
      .get()
      .catch(() => null),
    safeGetCollection(db, "site_visits", "createdAt", 200),
    safeGetCollection(db, "visitor_surveys", "createdAt", 100),
    safeGetCollection(db, "twin_conversations", "updatedAt", 50),
  ]);

  const totalVisits = (visitsDoc?.data()?.count as number | undefined) ?? 0;

  const countries: Record<string, number> = {};
  const referrers: Record<string, number> = {};
  const devices: Record<string, number> = {};
  let visits24h = 0;

  for (const doc of recentVisitsDocs) {
    const d = doc.data();
    if (toMs(d.createdAt) < cutoff) continue;
    visits24h++;
    const country = String(d.country || "Unknown");
    const ref = String(d.utmSource || d.referrerHost || "Direct");
    const dev = String(d.deviceType || "unknown");
    countries[country] = (countries[country] ?? 0) + 1;
    referrers[ref] = (referrers[ref] ?? 0) + 1;
    devices[dev] = (devices[dev] ?? 0) + 1;
  }

  const roles: Record<string, number> = {};
  let surveys24h = 0;
  for (const doc of recentSurveysDocs) {
    const d = doc.data();
    if (toMs(d.createdAt) < cutoff) continue;
    surveys24h++;
    const role = String(d.role || "Unknown");
    roles[role] = (roles[role] ?? 0) + 1;
  }

  let twinChats24h = 0;
  const sampleQuestions: string[] = [];
  for (const doc of recentChatsDocs) {
    const d = doc.data();
    if (toMs(d.updatedAt ?? d.createdAt) < cutoff) continue;
    twinChats24h++;
    const msgs = Array.isArray(d.messages)
      ? (d.messages as Array<{ role?: string; content?: string }>)
      : [];
    const firstQ = msgs.find((m) => m.role === "user")?.content?.trim();
    if (firstQ && sampleQuestions.length < 3) {
      sampleQuestions.push(`• ${firstQ.slice(0, 90)}`);
    }
  }

  const sent = await sendAuthorDiscordAlert({
    title: "📊 Daily Digest — dhruvrajput.dev (Last 24h)",
    color: 0x059669,
    fields: [
      { name: "New Visits (24h)", value: `**${visits24h}**`, inline: true },
      { name: "All-Time Visits", value: `**${totalVisits.toLocaleString()}**`, inline: true },
      { name: "Check-Ins / Twin Chats", value: `**${surveys24h}** / **${twinChats24h}**`, inline: true },
      { name: "Top Locations", value: topEntries(countries), inline: false },
      { name: "Top Sources / UTM", value: topEntries(referrers), inline: false },
      { name: "Devices", value: topEntries(devices), inline: true },
      { name: "Visitor Roles", value: topEntries(roles), inline: true },
      ...(sampleQuestions.length > 0
        ? [{ name: "Recent Twin Questions", value: sampleQuestions.join("\n"), inline: false }]
        : []),
    ],
    footer: "Daily Discord Digest · View full stats at dhruvrajput.dev/admin",
  });

  return { sent, visits24h, totalVisits, surveys24h, twinChats24h };
}

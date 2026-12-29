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
  if (typeof val === "object" && val !== null && "toMillis" in val) {
    const fn = (val as { toMillis?: () => number }).toMillis;
    if (typeof fn === "function") return fn();
  }
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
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

  const [visitsDoc, recentVisitsSnap, recentSurveysSnap, recentChatsSnap] = await Promise.all([
    db.collection("site_stats").doc("visits").get(),
    db.collection("site_visits").orderBy("createdAt", "desc").limit(200).get(),
    db.collection("visitor_surveys").orderBy("createdAt", "desc").limit(100).get(),
    db.collection("twin_conversations").orderBy("updatedAt", "desc").limit(50).get(),
  ]);

  const totalVisits = (visitsDoc.data()?.count as number | undefined) ?? 0;

  const countries: Record<string, number> = {};
  const referrers: Record<string, number> = {};
  const devices: Record<string, number> = {};
  let visits24h = 0;

  for (const doc of recentVisitsSnap.docs) {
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
  for (const doc of recentSurveysSnap.docs) {
    const d = doc.data();
    if (toMs(d.createdAt) < cutoff) continue;
    surveys24h++;
    const role = String(d.role || "Unknown");
    roles[role] = (roles[role] ?? 0) + 1;
  }

  let twinChats24h = 0;
  const sampleQuestions: string[] = [];
  for (const doc of recentChatsSnap.docs) {
    const d = doc.data();
    if (toMs(d.updatedAt) < cutoff) continue;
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

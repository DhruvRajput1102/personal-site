import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getFirestoreDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serializeTimestamp(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "object" && val !== null && "toDate" in val) {
    const fn = (val as { toDate?: () => Date }).toDate;
    if (typeof fn === "function") return fn().toISOString();
  }
  if (typeof val === "number") return new Date(val).toISOString();
  if (typeof val === "string") return val;
  return null;
}

export async function GET(request: NextRequest) {
  if (!isAdminAuthenticated(request)) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ error: "Firestore unavailable." }, { status: 503 });
  }

  try {
    const [visitsDoc, summaryDoc, visitsSnap, surveysSnap, chatsSnap] = await Promise.all([
      db.collection("site_stats").doc("visits").get(),
      db.collection("site_stats").doc("analytics_summary").get(),
      db.collection("site_visits").orderBy("createdAt", "desc").limit(35).get(),
      db.collection("visitor_surveys").orderBy("createdAt", "desc").limit(30).get(),
      db.collection("twin_conversations").orderBy("updatedAt", "desc").limit(20).get(),
    ]);

    const summary = summaryDoc.data() ?? {};

    const recentVisits = visitsSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        path: String(d.path || "/"),
        referrerHost: String(d.referrerHost || "Direct"),
        utmSource: d.utmSource ? String(d.utmSource) : null,
        deviceType: String(d.deviceType || "unknown"),
        country: String(d.country || "Unknown"),
        region: d.region ? String(d.region) : null,
        city: d.city ? String(d.city) : null,
        createdAt: serializeTimestamp(d.createdAt),
      };
    });

    const recentSurveys = surveysSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        role: String(d.role || "Unknown"),
        source: String(d.source || "Unknown"),
        path: String(d.path || "/"),
        country: String(d.country || "Unknown"),
        region: d.region ? String(d.region) : null,
        city: d.city ? String(d.city) : null,
        createdAt: serializeTimestamp(d.createdAt),
      };
    });

    const recentChats = chatsSnap.docs.map((doc) => {
      const d = doc.data();
      const turns = Array.isArray(d.turns)
        ? (d.turns as Array<{ userMessage?: string; assistantMessage?: string }>)
        : [];
      return {
        id: doc.id,
        turnCount: turns.length,
        updatedAt: serializeTimestamp(d.updatedAt),
        turns: turns.slice(0, 6).map((t) => ({
          userMessage: String(t.userMessage || "").slice(0, 260),
          assistantMessage: String(t.assistantMessage || "").slice(0, 320),
        })),
      };
    });

    return NextResponse.json({
      authenticated: true,
      totalVisits: (visitsDoc.data()?.count as number | undefined) ?? 0,
      surveyResponses: (summary.surveyResponses as number | undefined) ?? 0,
      byCountry: (summary.byCountry as Record<string, number> | undefined) ?? {},
      byReferrer: (summary.byReferrer as Record<string, number> | undefined) ?? {},
      byDevice: (summary.byDevice as Record<string, number> | undefined) ?? {},
      byRole: (summary.byRole as Record<string, number> | undefined) ?? {},
      byHeardFrom: (summary.byHeardFrom as Record<string, number> | undefined) ?? {},
      recentVisits,
      recentSurveys,
      recentChats,
    });
  } catch (err) {
    console.error("GET /api/admin/stats failed:", err);
    return NextResponse.json({ error: "Failed to load analytics." }, { status: 500 });
  }
}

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

function toMs(val: unknown): number {
  const iso = serializeTimestamp(val);
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function extractTurnsFromMessages(
  messages: unknown,
): Array<{ userMessage: string; assistantMessage: string }> {
  if (!Array.isArray(messages)) return [];
  const list = messages as Array<{ role?: string; content?: string }>;
  const turns: Array<{ userMessage: string; assistantMessage: string }> = [];
  for (let i = 0; i < list.length; i++) {
    const msg = list[i];
    if (msg?.role === "user") {
      const next = list[i + 1];
      turns.push({
        userMessage: String(msg.content || "").slice(0, 260),
        assistantMessage:
          next?.role === "assistant" ? String(next.content || "").slice(0, 320) : "",
      });
    }
  }
  return turns;
}

async function safeGetCollection(
  db: FirebaseFirestore.Firestore,
  name: string,
  orderField: string,
  limitCount: number,
): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
  try {
    const snap = await db
      .collection(name)
      .orderBy(orderField, "desc")
      .limit(limitCount)
      .get();
    return snap.docs;
  } catch (err) {
    console.warn(`Ordered query failed on ${name}, falling back to unordered fetch:`, err);
    try {
      const fallbackSnap = await db.collection(name).limit(limitCount).get();
      return [...fallbackSnap.docs].sort(
        (a, b) => toMs(b.data()[orderField]) - toMs(a.data()[orderField]),
      );
    } catch (fallbackErr) {
      console.warn(`Fallback query failed on ${name}:`, fallbackErr);
      return [];
    }
  }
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
    const [visitsDoc, summaryDoc, visitDocs, surveyDocs, chatDocs] = await Promise.all([
      db
        .collection("site_stats")
        .doc("visits")
        .get()
        .catch(() => null),
      db
        .collection("site_stats")
        .doc("analytics_summary")
        .get()
        .catch(() => null),
      safeGetCollection(db, "site_visits", "createdAt", 35),
      safeGetCollection(db, "visitor_surveys", "createdAt", 30),
      safeGetCollection(db, "twin_conversations", "updatedAt", 20),
    ]);

    const summary = summaryDoc?.data() ?? {};

    const recentVisits = visitDocs.map((doc) => {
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

    const recentSurveys = surveyDocs.map((doc) => {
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

    const recentChats = chatDocs.map((doc) => {
      const d = doc.data();
      const turns = extractTurnsFromMessages(d.messages);
      return {
        id: doc.id,
        turnCount: Number(d.turnCount ?? turns.length),
        updatedAt: serializeTimestamp(d.updatedAt ?? d.createdAt),
        turns: turns.slice(0, 6),
      };
    });

    return NextResponse.json({
      authenticated: true,
      totalVisits: (visitsDoc?.data()?.count as number | undefined) ?? 0,
      surveyResponses: (summary.surveyResponses as number | undefined) ?? recentSurveys.length,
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

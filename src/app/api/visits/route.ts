import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { sendVisitMilestoneAlert } from "@/lib/discord-alerts";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { extractReferrerHost, resolveVisitorGeo, sanitizeFieldKey } from "@/lib/visitor-geo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATS_COLLECTION = "site_stats";
const VISITS_DOC = "visits";

export async function GET() {
  const noStoreHeaders = { "Cache-Control": "no-store, max-age=0" };
  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ count: null, persisted: false }, { headers: noStoreHeaders });
  }

  try {
    const snap = await db.collection(STATS_COLLECTION).doc(VISITS_DOC).get();
    const count = (snap.data()?.count as number | undefined) ?? 0;
    return NextResponse.json({ count, persisted: true }, { headers: noStoreHeaders });
  } catch (err) {
    console.warn("GET /api/visits failed:", err);
    return NextResponse.json({ count: null, persisted: false }, { headers: noStoreHeaders });
  }
}

export async function POST(request: NextRequest) {
  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ count: null, persisted: false });
  }

  let body: {
    path?: unknown;
    referrer?: unknown;
    utmSource?: unknown;
    deviceType?: unknown;
  } = {};

  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw) as typeof body;
    }
  } catch {
    // allow empty POST bodies cleanly
  }

  const path =
    typeof body.path === "string" && body.path.startsWith("/")
      ? body.path.slice(0, 120)
      : "/";
  const referrerHost = extractReferrerHost(body.referrer);
  const utmSource =
    typeof body.utmSource === "string" && body.utmSource.trim()
      ? body.utmSource.trim().slice(0, 60)
      : null;
  const deviceType =
    body.deviceType === "mobile" || body.deviceType === "tablet" || body.deviceType === "desktop"
      ? body.deviceType
      : "unknown";

  try {
    const geo = await resolveVisitorGeo(request);
    const visitsRef = db.collection(STATS_COLLECTION).doc(VISITS_DOC);
    const summaryRef = db.collection(STATS_COLLECTION).doc("analytics_summary");

    await Promise.all([
      visitsRef.set(
        {
          count: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      ),
      summaryRef.set(
        {
          totalVisits: FieldValue.increment(1),
          byCountry: {
            [sanitizeFieldKey(geo.country)]: FieldValue.increment(1),
          },
          byReferrer: {
            [sanitizeFieldKey(utmSource || referrerHost)]: FieldValue.increment(1),
          },
          byDevice: {
            [deviceType]: FieldValue.increment(1),
          },
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      ),
      db.collection("site_visits").add({
        path,
        referrerHost,
        utmSource,
        deviceType,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        geoSource: geo.geoSource,
        createdAt: FieldValue.serverTimestamp(),
      }),
    ]);

    const snap = await visitsRef.get();
    const count = (snap.data()?.count as number | undefined) ?? 1;
    if (count === 25 || (count > 0 && count % 50 === 0)) {
      await sendVisitMilestoneAlert(count);
    }
    return NextResponse.json({ count, persisted: true });
  } catch (err) {
    console.warn("POST /api/visits failed:", err);
    return NextResponse.json({ count: null, persisted: false });
  }
}

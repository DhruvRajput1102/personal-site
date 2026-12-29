import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { sendHighSignalRoleAlert } from "@/lib/discord-alerts";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { extractReferrerHost, resolveVisitorGeo, sanitizeFieldKey } from "@/lib/visitor-geo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ROLES = new Set([
  "Recruiter",
  "Hiring Manager",
  "Engineer / Analyst",
  "Engineer / Data",
  "Just Exploring",
]);

const ALLOWED_SOURCES = new Set([
  "LinkedIn",
  "Resume / Job App",
  "GitHub",
  "Search / Friend",
]);

export async function POST(request: NextRequest) {
  let body: {
    role?: unknown;
    source?: unknown;
    path?: unknown;
    referrer?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const role = typeof body.role === "string" ? body.role.trim() : "";
  const source = typeof body.source === "string" ? body.source.trim() : "";

  if (!ALLOWED_ROLES.has(role) || !ALLOWED_SOURCES.has(source)) {
    return NextResponse.json({ error: "Invalid survey selection." }, { status: 400 });
  }

  const path =
    typeof body.path === "string" && body.path.startsWith("/")
      ? body.path.slice(0, 120)
      : "/";
  const referrerHost = extractReferrerHost(body.referrer);

  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ saved: false });
  }

  try {
    const geo = await resolveVisitorGeo(request);

    await Promise.all([
      db.collection("visitor_surveys").add({
        role,
        source,
        path,
        referrerHost,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        geoSource: geo.geoSource,
        createdAt: FieldValue.serverTimestamp(),
      }),
      db
        .collection("site_stats")
        .doc("analytics_summary")
        .set(
          {
            surveyResponses: FieldValue.increment(1),
            byRole: {
              [sanitizeFieldKey(role)]: FieldValue.increment(1),
            },
            byHeardFrom: {
              [sanitizeFieldKey(source)]: FieldValue.increment(1),
            },
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        ),
    ]);

    if (role === "Recruiter" || role === "Hiring Manager") {
      const locationLabel = [geo.city, geo.region, geo.country]
        .filter((v) => v && v !== "Unknown")
        .join(", ");
      await sendHighSignalRoleAlert({
        role,
        source,
        location: locationLabel || "Unknown",
        path,
      });
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    console.warn("POST /api/survey failed:", err);
    return NextResponse.json({ saved: false });
  }
}

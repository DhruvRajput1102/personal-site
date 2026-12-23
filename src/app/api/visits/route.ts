import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getFirestoreDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATS_COLLECTION = "site_stats";
const VISITS_DOC = "visits";

export async function GET() {
  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ count: null, persisted: false });
  }

  try {
    const snap = await db.collection(STATS_COLLECTION).doc(VISITS_DOC).get();
    const count = (snap.data()?.count as number | undefined) ?? 0;
    return NextResponse.json({ count, persisted: true });
  } catch (err) {
    console.warn("GET /api/visits failed:", err);
    return NextResponse.json({ count: null, persisted: false });
  }
}

export async function POST() {
  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ count: null, persisted: false });
  }

  try {
    const ref = db.collection(STATS_COLLECTION).doc(VISITS_DOC);
    await ref.set(
      {
        count: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    const snap = await ref.get();
    const count = (snap.data()?.count as number | undefined) ?? 1;
    return NextResponse.json({ count, persisted: true });
  } catch (err) {
    console.warn("POST /api/visits failed:", err);
    return NextResponse.json({ count: null, persisted: false });
  }
}
